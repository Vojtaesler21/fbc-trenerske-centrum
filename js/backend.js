/* ============================================================
   BACKEND — náhrada za window.claude nad Supabase
   ------------------------------------------------------------
   Aplikace byla napsaná pro Claude artefakt a volá:
     window.claude.use('db' | 'user' | 'assets' | 'downloads')
   Tento soubor poskytuje stejné rozhraní, ale data ukládá do Supabase:
     db        → tabulka public.docs (dokumenty ve stylu Firestore: kolekce/id)
     user      → Supabase Auth (přihlášení e-mailovým odkazem) + public.profiles
     assets    → Supabase Storage, bucket "assets" (odkazy /_blob/<id>)
     downloads → stažení souboru přímo v prohlížeči
   Když v js/config.js není vyplněné Supabase, window.claude se nevytvoří
   a aplikace běží v ukázkovém lokálním režimu (data jen v prohlížeči).
   ============================================================ */
(function () {
  'use strict';
  const CFG = window.FBC_CONFIG || {};
  if (!CFG.supabaseUrl || !CFG.supabaseAnonKey || !window.supabase) {
    console.info('[backend] Supabase není nastavené → lokální režim.');
    return;
  }

  const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  window.fbcSupabase = sb;
  const BUCKET = CFG.assetsBucket || 'assets';

  const clone = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));
  /* kopie dokumentu se dělá jen jednou: nezměněné dokumenty (stejný objekt ze serveru) se při další změně kolekce znovu nekopírují */
  const cloned = new WeakMap();
  const cloneOnce = (d) => { if (d == null || typeof d !== 'object') return d; let c = cloned.get(d); if (!c) { c = clone(d); cloned.set(d, c); } return c; };
  const splitPath = (path) => {
    const i = path.lastIndexOf('/');
    return { parent: path.slice(0, i), id: path.slice(i + 1) };
  };
  const err = (code, message, cause) => Object.assign(new Error(message || code), { code, cause });
  function mapError(e) {
    if (!e) return err('unknown');
    if (['permission_denied', 'invalid_argument', 'unavailable', 'internal', 'not_found'].includes(e.code)) return e;
    const c = String(e.code || '');
    if (c === '42501' || /row-level security|permission/i.test(e.message || '')) return err('permission_denied', e.message, e);
    if (c === '54000' || /too large|payload/i.test(e.message || '')) return err('invalid_argument', e.message, e);
    if (/fetch|network|Failed to fetch|timeout/i.test(e.message || '')) return err('unavailable', e.message, e);
    return err('internal', e.message, e);
  }

  /* ---------- přihlášení ---------- */
  let session = null;
  let booted = false; // true až po úspěšném startu – předtím odhlášení neobnovuje stránku
  const authReady = (async () => {
    const recovery = /type=recovery/.test(location.hash);
    let data = { session: null };
    try { data = (await sb.auth.getSession()).data || data; } catch { data = { session: null }; }
    session = data.session;
    // prošlé / neplatné uložené přihlášení → uklidit a ukázat přihlášení (žádné obnovování dokola)
    if (session && session.expires_at && session.expires_at * 1000 < Date.now() - 60000) {
      const { data: r } = await sb.auth.refreshSession().catch(() => ({ data: {} }));
      session = (r && r.session) || null;
      if (!session) { try { await sb.auth.signOut({ scope: 'local' }); } catch {} }
    }
    if (session && recovery) await showLogin('newpass');
    if (!session) session = await showLogin();
    await accessGate(session);
    // URL po přihlášení odkazem obsahuje token → uklidit
    if (location.hash.includes('access_token')) history.replaceState(null, '', location.pathname + location.search);
    booted = true;
    return session;
  })();
  sb.auth.onAuthStateChange((ev, s) => {
    if (s) session = s;
    // odhlášení během běhu (např. v jiné záložce) → jednou obnovit; pojistka proti smyčce
    if (ev === 'SIGNED_OUT' && booted) {
      const last = Number(sessionStorage.getItem('fbc-reload-at') || 0);
      if (Date.now() - last > 15000) { sessionStorage.setItem('fbc-reload-at', String(Date.now())); location.reload(); }
    }
  });
  window.fbcSignOut = async () => { await sb.auth.signOut(); location.reload(); };
  window.fbcSetPassword = async (password) => {
    const { error } = await sb.auth.updateUser({ password });
    if (error) throw error;
  };

  /* ---------- registrace: žádost o přístup a schválení v aplikaci ---------- */
  const myEmail = () => ((session && session.user.email) || '').toLowerCase();
  async function accessGate(s) {
    const email = (s.user.email || '').toLowerCase();
    const read = async () => {
      const { data, error } = await sb.from('app_members').select('status,role').eq('email', email).maybeSingle();
      if (error) throw error;
      return data;
    };
    let row = await read();
    if (!row) {
      const name = (s.user.user_metadata && (s.user.user_metadata.full_name || s.user.user_metadata.name)) || email.split('@')[0];
      // registrace bez čekání: rovnou dovnitř jako hráč (bez klubových dat), trenér může povýšit nebo odebrat
      await sb.from('app_members').insert({ email, name, status: 'pending', role: null });
      row = (await read()) || { status: 'pending' };
    }
    if (row.status === 'approved') return;
    await new Promise(() => showGate(email, row.status, read)); // čeká, dokud nepřijde schválení (pak reload)
  }
  function showGate(email, status, read) {
    const el = document.createElement('div');
    el.className = 'fbc-login';
    const render = (st) => {
      el.innerHTML = loginCss() + `<div class="fbc-login-c">
        <span class="eb">FBC Strakonice</span>
        <h1>${st === 'rejected' ? 'Přístup zamítnut' : 'Čeká na schválení'}</h1>
        <p>${st === 'rejected'
          ? 'Trenér tvou žádost o přístup zamítl. Pokud jde o omyl, ozvi se mu.'
          : 'Tvoje žádost o přístup byla odeslána. Jakmile ji trenér v aplikaci schválí, otevře se ti automaticky.'}</p>
        <div class="msg">Účet: <b>${email.replace(/[<>&"]/g, '')}</b></div>
        <button type="button" data-a="check">Zkontrolovat znovu</button>
        <button type="button" data-a="out" class="ghost">Odhlásit se</button>
      </div>`;
    };
    render(status);
    document.body.appendChild(el);
    const check = async () => { try { const r = await read(); if (r && r.status === 'approved') location.reload(); else render(r ? r.status : 'pending'); } catch {} };
    el.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'check') check(); else window.fbcSignOut();
    });
    setInterval(check, 20000);
  }
  window.fbcAccess = {
    async list() {
      const { data, error } = await sb.from('app_members').select('*').order('requested_at', { ascending: false });
      if (error) throw mapError(error);
      return data || [];
    },
    async decide(email, status, role) {
      const { error } = await sb.from('app_members').update({ status, role: status === 'approved' ? role : null, decided_by: myEmail(), decided_at: new Date().toISOString() }).eq('email', email);
      if (error) throw mapError(error);
    },
    async remove(email) {
      const { error } = await sb.from('app_members').delete().eq('email', email);
      if (error) throw mapError(error);
    },
    myEmail,
    async uidOf(email) { const { data, error } = await sb.rpc('member_uid', { p_email: email }); if (error) throw mapError(error); return data; },
  };

  const loginCss = () => `<style>
          .fbc-login{position:fixed;inset:0;z-index:200;display:grid;place-items:center;padding:20px;background:var(--bg,#eff1f4);font-family:var(--f-body,system-ui)}
          .fbc-login-c{width:min(400px,100%);background:var(--surface,#fff);border:1px solid var(--line,#dfe3e9);border-radius:14px;padding:26px;display:flex;flex-direction:column;gap:14px;box-shadow:0 10px 40px rgba(0,0,0,.08)}
          .fbc-login h1{font-family:var(--f-display,system-ui);font-size:30px;margin:0;line-height:1.05}
          .fbc-login p{margin:0;color:var(--muted,#6a7180)}
          .fbc-login .eb{font-size:11.5px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--accent,#c8102e)}
          .fbc-login input{width:100%;min-height:44px;padding:8px 12px;border:1px solid var(--line,#dfe3e9);border-radius:8px;font:inherit;font-size:16px;background:var(--surface,#fff);color:var(--ink,#14161b)}
          .fbc-login button{min-height:46px;border:0;border-radius:8px;background:var(--accent,#c8102e);color:#fff;font:inherit;font-weight:700;font-size:16px;cursor:pointer}
          .fbc-login button:disabled{opacity:.5}
          .fbc-login .msg{font-size:14px;padding:10px 12px;border-radius:8px;background:var(--info-soft,#e5edf8);color:var(--info,#23599a)}
          .fbc-login button.ghost{background:transparent;color:var(--ink,#14161b);border:1px solid var(--line,#dfe3e9)}
          .fbc-login .msg.bad{background:var(--bad-soft,#fde7e7);color:var(--bad,#c62828)}
        </style>`;
  /* Přihlašovací obrazovka: heslo, registrace, zapomenuté heslo, odkaz e-mailem.
     mode 'newpass' = po kliknutí na odkaz pro obnovu hesla (uživatel už je přihlášený). */
  function showLogin(startMode) {
    return new Promise((resolve) => {
      const el = document.createElement('div');
      el.className = 'fbc-login';
      document.body.appendChild(el);
      const redirect = location.origin + location.pathname;
      const esc = (t) => String(t).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
      let mode = startMode || 'login', note = null, lastEmail = '';
      const T = {
        login: { h: 'Přihlášení', p: 'Přihlas se e-mailem a heslem.', btn: 'Přihlásit se' },
        register: { h: 'Registrace', p: 'Vytvoř si účet. Trenér ti pak schválí přístup a zařadí tě do týmu.', btn: 'Zaregistrovat se' },
        forgot: { h: 'Zapomenuté heslo', p: 'Pošleme ti e-mail s odkazem na nastavení nového hesla.', btn: 'Poslat odkaz' },
        magic: { h: 'Přihlášení odkazem', p: 'Pošleme ti e-mail s odkazem, kterým se přihlásíš bez hesla.', btn: 'Poslat odkaz' },
        newpass: { h: 'Nové heslo', p: 'Zadej nové heslo ke svému účtu.', btn: 'Uložit heslo' },
      };
      const field = (name, type, label, ac, extra = '') => `<label style="display:flex;flex-direction:column;gap:5px;font-size:13px;font-weight:600">${label}<input name="${name}" type="${type}" autocomplete="${ac}" required ${extra} /></label>`;
      const link = (m, t) => `<a href="#" data-m="${m}" style="color:var(--accent,#c8102e);font-weight:600;text-decoration:none">${t}</a>`;
      const render = () => {
        const t = T[mode];
        const fields = mode === 'newpass'
          ? field('pass', 'password', 'Nové heslo (min. 8 znaků)', 'new-password', 'minlength="8"') + field('pass2', 'password', 'Heslo znovu', 'new-password', 'minlength="8"')
          : field('email', 'email', 'E-mail', 'email', `value="${esc(lastEmail)}" placeholder="tvuj@email.cz"`)
            + (mode === 'register' ? field('name', 'text', 'Jméno a příjmení', 'name') : '')
            + (mode === 'login' ? field('pass', 'password', 'Heslo', 'current-password') : '')
            + (mode === 'register' ? field('pass', 'password', 'Heslo (min. 8 znaků)', 'new-password', 'minlength="8"') + field('pass2', 'password', 'Heslo znovu', 'new-password', 'minlength="8"') : '');
        const links = mode === 'login' ? `${link('register', 'Nemám účet – registrovat')} · ${link('forgot', 'Zapomenuté heslo')}`
          : mode === 'newpass' ? '' : link('login', '← Zpět na přihlášení');
        el.innerHTML = loginCss() + `<form class="fbc-login-c" novalidate>
          <span class="eb">FBC Strakonice · Trenérské centrum</span>
          <h1>${t.h}</h1><p>${t.p}</p>
          ${fields}
          <button type="submit">${t.btn}</button>
          ${note ? `<div class="msg${note.bad ? ' bad' : ''}">${esc(note.text)}</div>` : ''}
          ${links ? `<div style="font-size:13.5px;display:flex;flex-wrap:wrap;gap:6px">${links}</div>` : ''}
        </form>`;
        const first = el.querySelector('input'); if (first && !first.value) first.focus();
      };
      const say = (text, bad) => { note = { text, bad }; render(); };
      const CZ = (m) => /Invalid login credentials/i.test(m) ? 'Špatný e-mail nebo heslo.'
        : /Email not confirmed/i.test(m) ? 'E-mail ještě není potvrzený. Klikni na odkaz v e-mailu od nás (zkontroluj i spam).'
        : /already registered|already been registered/i.test(m) ? 'Tenhle e-mail už má účet. Přihlas se, nebo použij Zapomenuté heslo.'
        : /Password should be at least/i.test(m) ? 'Heslo je příliš krátké (min. 8 znaků).'
        : /email rate limit/i.test(m) ? 'Vyčerpal se limit e-mailů (Supabase zdarma posílá jen 2 e-maily za hodinu pro celou aplikaci). Přihlas se heslem, nebo to zkus asi za hodinu.'
        : /security purposes.*?(\d+)\s*seconds/i.test(m) ? 'Další e-mail jde poslat až za ' + m.match(/(\d+)\s*seconds/i)[1] + ' s.'
        : /rate limit|too many/i.test(m) ? 'Moc pokusů o přihlášení z tohoto zařízení. Počkej 5 minut a zkus to znovu.'
        : m;
      el.addEventListener('click', (e) => {
        const a = e.target.closest('[data-m]'); if (!a) return;
        e.preventDefault(); const em = el.querySelector('input[name=email]'); if (em) lastEmail = em.value;
        mode = a.dataset.m; note = null; render();
      });
      el.addEventListener('submit', async (e) => {
        e.preventDefault();
        const f = e.target, btn = f.querySelector('button[type=submit]');
        const email = f.email ? f.email.value.trim().toLowerCase() : '';
        if (f.email) lastEmail = email;
        if (f.email && !/^\S+@\S+\.\S+$/.test(email)) return say('Zadej platný e-mail.', true);
        if (f.pass2 && f.pass.value !== f.pass2.value) return say('Hesla se neshodují.', true);
        if ((mode === 'register' || mode === 'newpass') && f.pass.value.length < 8) return say('Heslo musí mít aspoň 8 znaků.', true);
        btn.disabled = true;
        try {
          if (mode === 'login') {
            const { error } = await sb.auth.signInWithPassword({ email, password: f.pass.value });
            if (error) throw error;
          } else if (mode === 'register') {
            const name = f.name.value.trim();
            const { data, error } = await sb.auth.signUp({ email, password: f.pass.value, options: { data: { full_name: name }, emailRedirectTo: redirect } });
            if (error) throw error;
            if (data && data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) throw new Error('already registered');
            if (!data.session) { mode = 'login'; return say(`Účet vytvořen. Potvrď ho kliknutím na odkaz, který jsme poslali na ${email}, a pak se přihlas.`); }
          } else if (mode === 'forgot') {
            const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: redirect });
            if (error) throw error;
            return say(`Pokud účet existuje, poslali jsme na ${email} odkaz pro nastavení nového hesla.`);
          } else if (mode === 'magic') {
            const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect, shouldCreateUser: false } });
            if (error) throw error;
            return say(`Hotovo. Otevři e-mail na ${email} a klikni na odkaz.`);
          } else if (mode === 'newpass') {
            const { error } = await sb.auth.updateUser({ password: f.pass.value });
            if (error) throw error;
            history.replaceState(null, '', location.pathname + location.search);
            el.remove(); resolve(session); return;
          }
        } catch (err2) { say(CZ((err2 && err2.message) || 'Něco se nepovedlo.'), true); }
        finally { if (btn.isConnected) btn.disabled = false; }
      });
      if (mode !== 'newpass') {
        const { data: sub } = sb.auth.onAuthStateChange((ev, s) => {
          if (s && ev !== 'PASSWORD_RECOVERY') { sub.subscription.unsubscribe(); el.remove(); resolve(s); }
        });
      }
      render();
    });
  }

  /* ---------- realtime: jeden kanál pro celou tabulku docs ---------- */
  const collListeners = new Map(); // parent -> Set(listener)
  const docListeners = new Map();  // path -> Set(listener)
  let channel = null, wasSubscribed = false;
  function ensureChannel() {
    if (channel) return;
    channel = sb.channel('docs-all')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'docs' }, (p) => {
        const row = p.eventType === 'DELETE' ? p.old : p.new;
        if (!row || !row.path) return;
        const { parent, id } = splitPath(row.path);
        const deleted = p.eventType === 'DELETE';
        (collListeners.get(parent) || []).forEach((l) => l.apply(id, deleted ? undefined : row.data));
        (docListeners.get(row.path) || []).forEach((l) => l.apply(deleted ? undefined : row.data));
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          // po výpadku spojení dočti vše znovu (mohli jsme přijít o změny)
          if (wasSubscribed) { collListeners.forEach((s) => s.forEach((l) => l.refetch())); docListeners.forEach((s) => s.forEach((l) => l.refetch())); }
          wasSubscribed = true;
        }
      });
  }
  const addL = (map, key, l) => { if (!map.has(key)) map.set(key, new Set()); map.get(key).add(l); };
  const delL = (map, key, l) => { const s = map.get(key); if (s) { s.delete(l); if (!s.size) map.delete(key); } };

  async function fetchCollection(parent) {
    const out = [];
    const PAGE = 1000;
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await sb.from('docs').select('id,data').eq('parent', parent).order('id').range(from, from + PAGE - 1);
      if (error) throw mapError(error);
      out.push(...data);
      if (data.length < PAGE) break;
    }
    return out;
  }

  /* ---------- db ---------- */
  class Query {
    constructor(parent, order, lim) { this.parent = parent; this._order = order || null; this._limit = lim || null; }
    orderBy(field, dir = 'asc') { return new Query(this.parent, { field, dir }, this._limit); }
    limit(n) { return new Query(this.parent, this._order, n); }
    _shape(map) {
      let rows = [...map.entries()];
      if (this._order) {
        const { field, dir } = this._order; const m = dir === 'desc' ? -1 : 1;
        rows.sort((a, b) => { const x = a[1] && a[1][field], y = b[1] && b[1][field]; return (x > y ? 1 : x < y ? -1 : 0) * m; });
      }
      if (this._limit) rows = rows.slice(0, this._limit);
      return { docs: rows.map(([id, d]) => ({ id, exists: true, data: () => cloneOnce(d) })), size: rows.length, empty: !rows.length, metadata: { fromCache: false } };
    }
    async get() { await authReady; const m = new Map((await fetchCollection(this.parent)).map((r) => [r.id, r.data])); return this._shape(m); }
    onSnapshot(cb, onErr) {
      const map = new Map(); let timer = null, alive = true, loaded = false;
      const emit = () => { clearTimeout(timer); timer = setTimeout(() => alive && loaded && cb(this._shape(map)), 30); };
      const l = {
        apply: (id, data) => { if (data === undefined) map.delete(id); else map.set(id, data); emit(); },
        refetch: async () => {
          try { const rows = await fetchCollection(this.parent); map.clear(); rows.forEach((r) => map.set(r.id, r.data)); loaded = true; emit(); }
          catch (e) { onErr && onErr(mapError(e)); }
        },
      };
      authReady.then(() => { if (!alive) return; ensureChannel(); addL(collListeners, this.parent, l); l.refetch(); });
      return () => { alive = false; delL(collListeners, this.parent, l); };
    }
  }

  class DocRef {
    constructor(path) { Object.assign(this, splitPath(path)); this.path = path; }
    async get() {
      await authReady;
      const { data, error } = await sb.from('docs').select('data').eq('path', this.path).maybeSingle();
      if (error) throw mapError(error);
      return { id: this.id, exists: !!data, data: () => (data ? clone(data.data) : undefined) };
    }
    async set(obj) {
      await authReady;
      const { error } = await sb.from('docs').upsert({ path: this.path, parent: this.parent, id: this.id, data: obj, updated_by: session && session.user.id });
      if (error) throw mapError(error);
    }
    async update(partial) {
      await authReady;
      const { data, error } = await sb.rpc('doc_patch', { p_path: this.path, p_patch: partial });
      if (error) throw mapError(error);
      if (!data) throw err('invalid_argument', 'Dokument neexistuje nebo k němu nemáte přístup.');
    }
    async delete() {
      await authReady;
      const { error } = await sb.from('docs').delete().eq('path', this.path);
      if (error) throw mapError(error);
    }
    onSnapshot(cb, onErr) {
      let alive = true;
      const snap = (d) => ({ id: this.id, exists: d !== undefined, data: () => clone(d), metadata: { fromCache: false } });
      const l = {
        apply: (d) => alive && cb(snap(d)),
        refetch: async () => { try { const s = await this.get(); alive && cb(snap(s.exists ? s.data() : undefined)); } catch (e) { onErr && onErr(e); } },
      };
      authReady.then(() => { if (!alive) return; ensureChannel(); addL(docListeners, this.path, l); l.refetch(); });
      return () => { alive = false; delL(docListeners, this.path, l); };
    }
  }

  const db = {
    doc: (path) => new DocRef(path),
    collection: (path) => new Query(path),
  };

  /* ---------- user ---------- */
  const PALETTE = ['#c8102e', '#2b59c3', '#0d8587', '#d07a1f', '#5d8f2f', '#7c4dde', '#b0457a', '#3d7ea6'];
  const colorFor = (id) => PALETTE[[...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % PALETTE.length];
  const user = {
    async me() {
      const s = await authReady;
      const u = s.user;
      const name = (u.user_metadata && (u.user_metadata.full_name || u.user_metadata.name)) || (u.email || '').split('@')[0];
      const { data: role } = await sb.rpc('my_role');
      const me = { id: u.id, name, email: u.email, isOwner: role === 'owner', canEdit: role === 'owner' || role === 'editor', avatarUrl: (u.user_metadata && u.user_metadata.avatar_url) || '', color: colorFor(u.id) };
      sb.from('profiles').upsert({ id: u.id, name: me.name, avatar_url: me.avatarUrl, color: me.color }).then(() => {}, () => {});
      return me;
    },
    async profiles(ids) {
      await authReady;
      const { data, error } = await sb.from('profiles').select('id,name,avatar_url,color').in('id', ids);
      if (error) throw mapError(error);
      return Object.fromEntries((data || []).map((p) => [p.id, { name: p.name, avatarUrl: p.avatar_url || '', color: p.color }]));
    },
  };

  /* ---------- assets (Supabase Storage) ---------- */
  const extOf = (f) => { const m = /\.([a-z0-9]{1,8})$/i.exec((f && f.name) || ''); if (m) return '.' + m[1].toLowerCase(); const t = (f && f.type) || ''; return t === 'application/json' ? '.json' : t === 'application/pdf' ? '.pdf' : ''; };
  const assets = {
    async upload(file) {
      await authReady;
      if (file.size > 50 * 1024 * 1024) throw err('invalid_argument', 'Soubor je větší než 50 MB.');
      const id = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)) + extOf(file);
      const { error } = await sb.storage.from(BUCKET).upload(id, file, { contentType: file.type || 'application/octet-stream', upsert: false });
      if (error) throw mapError(error);
      return { id, url: '/_blob/' + id, sizeBytes: file.size, name: file.name || id, mimeType: file.type };
    },
    async delete(id) {
      await authReady;
      const { error } = await sb.storage.from(BUCKET).remove([id]);
      if (error) throw mapError(error);
    },
    url: (id) => '/_blob/' + id,
    /* soukromá videa (bucket "videa", supabase/25): nahraje trenér, odkaz na hodinu dostane jen schválený přihlášený */
    async putPrivate(path, file) {
      await authReady;
      if (file.size > 50 * 1024 * 1024) throw err('invalid_argument', 'Soubor je větší než 50 MB.');
      const { error } = await sb.storage.from('videa').upload(path, file, { contentType: 'video/mp4', upsert: true });
      if (error) throw mapError(error);
    },
    async signed(path) {
      await authReady;
      const { data, error } = await sb.storage.from('videa').createSignedUrl(path, 3600);
      if (error) throw mapError(error);
      return data.signedUrl;
    },
  };

  /* ---------- downloads ---------- */
  const downloads = {
    async save({ filename, data }) {
      const blob = data instanceof Blob ? data : new Blob([data]);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = filename || 'soubor';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    },
  };

  const services = { db, user, assets, downloads };
  window.claude = {
    async use(name) {
      if (!(name in services)) throw err('not_found', 'Neznámá služba ' + name);
      if (name === 'db' || name === 'user') await authReady;
      return services[name];
    },
  };
})();
