/* =============================================================
   MOBILNÍ CHOVÁNÍ — haptika, stažení panelu dolů, skrývání navigace
   při posouvání, klávesnice, barva systémové lišty, návrat nahoru.
   ============================================================= */
(function () {
  'use strict';
  const touch = matchMedia('(hover: none)').matches || 'ontouchstart' in window;
  const ANDROID = /Android/i.test(navigator.userAgent);
  let kbLock = 0; // čas poslední změny klávesnice / fokusu – během ní neschovávat lištu
  document.addEventListener('focusin', (e) => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) kbLock = Date.now(); });
  document.addEventListener('focusout', () => { kbLock = Date.now(); });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* jemná haptická odezva (Android; iOS vibrace z webu nepodporuje) */
  const buzz = (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };
  if (touch) {
    document.addEventListener('pointerdown', (e) => {
      const t = e.target.closest('.btn-primary, .fab, .bnav-i, .k-done, .att-o, .rpe-b, .chk');
      if (t && !t.disabled) buzz(t.classList.contains('k-done') ? 12 : 6);
    }, { passive: true });
  }

  /* ---------- pole pro zápis: správná klávesnice, Enter = další pole, nic pod klávesnicí ---------- */
  const NUM_RE = /\b(kg|váh|váha|opak|op\.|reps?|rpe|rir|min(ut)?|cm|výšk|ročník|číslo|dres|%|sek|sekund|m\/s|tep|bpm|vzdálen|metr|počet|sérií|skóre|hodin|1rm|max|násobek|bw|body|hodnot|výsledek|čas)\b/i;
  const TEXT_RE = /název|jméno|příjmení|poznámk|popis|zpráv|text|e-?mail|odkaz|url|hledat|kód|tempo|rychlé nastavení|role|cvik/i;
  const DEC_RE = /kg|váh|%|m\/s|násobek|bw|cm|výšk|1rm|max|hodnot|výsledek/i;
  const labelOf = (el) => {
    const l = el.closest('label, .field');
    return [el.getAttribute('aria-label'), el.placeholder, l && l.querySelector('.field-l') && l.querySelector('.field-l').textContent, el.closest('.sets-r') && 'série'].filter(Boolean).join(' ');
  };
  const enhance = (el) => {
    if (el.__mob || !(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) return;
    el.__mob = true;
    if (el instanceof HTMLInputElement && ['checkbox', 'radio', 'file', 'range', 'date', 'time', 'color'].includes(el.type)) return;
    const lab = labelOf(el);
    const inSets = !!el.closest('.sets-r, .k-sets, .k-set, .lf-r');
    if (el instanceof HTMLInputElement && !el.getAttribute('inputmode') && el.type === 'text' && !TEXT_RE.test(lab) && (NUM_RE.test(lab) || inSets)) {
      el.setAttribute('inputmode', DEC_RE.test(lab) || inSets ? 'decimal' : 'numeric');
    }
    if (el.getAttribute('inputmode') === 'decimal' || el.getAttribute('inputmode') === 'numeric' || el.type === 'number') { el.setAttribute('autocomplete', 'off'); el.setAttribute('autocorrect', 'off'); el.setAttribute('spellcheck', 'false'); }
    if (/jméno|příjmení/i.test(lab)) el.setAttribute('autocapitalize', 'words');
    if (el instanceof HTMLInputElement && !el.getAttribute('enterkeyhint')) el.setAttribute('enterkeyhint', el.closest('.compose') ? 'send' : 'next');
  };
  const enhanceAll = (root) => { if (!root || !root.querySelectorAll) return; if (root.matches && root.matches('input, textarea')) enhance(root); root.querySelectorAll('input, textarea').forEach(enhance); };
  new MutationObserver((ms) => { for (const m of ms) m.addedNodes.forEach(enhanceAll); }).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener('load', () => enhanceAll(document.body));

  /* číslo po klepnutí označit (rovnou přepsat), pole posunout nad klávesnici */
  document.addEventListener('focusin', (e) => {
    const el = e.target;
    if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) return;
    const im = el.getAttribute('inputmode');
    if ((im === 'decimal' || im === 'numeric' || el.type === 'number') && el.value) setTimeout(() => { if (document.activeElement === el) { try { el.select(); } catch {} } }, 60);
    if (!touch || ANDROID) return; // Android pole posune sám (interactive-widget=resizes-content) – vlastní posun dělal skoky
    kbLock = Date.now();
    setTimeout(() => {
      const vv = window.visualViewport; const r = el.getBoundingClientRect();
      const visTop = vv ? vv.offsetTop : 0, visBot = vv ? vv.offsetTop + vv.height : innerHeight;
      if (document.activeElement === el && (r.bottom > visBot - 90 || r.top < visTop + 70)) el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    }, 320);
  });

  /* Enter v poli = přeskočit na další pole ve stejné části (textarea a chat ne) */
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
    const el = e.target;
    if (!(el instanceof HTMLInputElement) || el.closest('.compose') || ['checkbox', 'radio', 'file', 'submit'].includes(el.type)) return;
    const scope = el.closest('form, .modal, .sets, .k-sets, .k-ex, .card, .page') || document.body;
    const fields = [...scope.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=file]):not([disabled]), select:not([disabled]), textarea:not([disabled])')].filter((x) => x.offsetParent !== null);
    const i = fields.indexOf(el);
    if (el.closest('form') && i === fields.length - 1) return; // poslední pole formuláře = odeslat
    if (i >= 0 && i < fields.length - 1) { e.preventDefault(); fields[i + 1].focus(); }
    else if (i === fields.length - 1) { el.blur(); }
  });

  /* ---------- Android: systémové „Zpět" zavře okno / menu / boční panel, ne celou aplikaci ---------- */
  const openLayer = () => document.querySelector('.modal-bg') || document.querySelector('.menu') || document.querySelector('.side.open');
  const closeLayer = () => {
    const m = document.querySelector('.modal-bg');
    if (m) { const x = m.querySelector('.modal-h button[title="Zavřít"], .modal-h button'); if (x) x.click(); else m.click(); return true; }
    if (document.querySelector('.menu')) { document.body.click(); document.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); return true; }
    const sc = document.querySelector('.scrim'); if (sc) { sc.click(); return true; }
    return false;
  };
  /* Jedna položka v historii na otevřenou vrstvu. Zavření se potvrzuje se zpožděním, aby krátké
     překreslení (klávesnice, psaní) nespustilo history.back() – to dřív zavíralo okno nebo celou aplikaci. */
  let layerPushed = false, layerRaf = 0, backTimer = 0, selfBack = 0;
  const syncLayer = () => {
    layerRaf = 0;
    const has = !!openLayer();
    if (has) { clearTimeout(backTimer); backTimer = 0; if (!layerPushed) { history.pushState({ fbcLayer: 1 }, '', location.href); layerPushed = true; } }
    else if (layerPushed && !backTimer) {
      backTimer = setTimeout(() => {
        backTimer = 0;
        if (openLayer() || !layerPushed) return;
        layerPushed = false;
        if (history.state && history.state.fbcLayer) { selfBack = Date.now(); history.back(); }
      }, 450);
    }
  };
  new MutationObserver(() => { if (!layerRaf) layerRaf = setTimeout(syncLayer, 30); })
    .observe(document.body || document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  addEventListener('popstate', (e) => {
    if (Date.now() - selfBack < 1500) { selfBack = 0; return; } // náš vlastní krok zpět
    if (!layerPushed) {
      /* prázdný záznam po zavřeném okně/menu (např. přechod z menu „Více“) přeskočit, aby Zpět nešlo mačkat dvakrát */
      if (e.state && e.state.fbcLayer && !openLayer()) history.back();
      return;
    }
    layerPushed = false; clearTimeout(backTimer); backTimer = 0;
    // Zpět při otevřené klávesnici: jen schovat klávesnici, okno nechat otevřené
    const a = document.activeElement;
    if (a && /INPUT|TEXTAREA/.test(a.tagName) && document.body.classList.contains('kb')) { a.blur(); history.pushState({ fbcLayer: 1 }, '', location.href); layerPushed = true; return; }
    if (openLayer()) closeLayer();
  });

  /* ---------- iOS: skutečná výška obrazovky (lišta Safari) ---------- */
  let vhRaf = 0;
  const setVh = () => { if (vhRaf) return; vhRaf = requestAnimationFrame(() => { vhRaf = 0; document.documentElement.style.setProperty('--app-h', Math.round(window.visualViewport ? visualViewport.height : innerHeight) + 'px'); }); };
  setVh(); addEventListener('resize', () => { kbLock = Date.now(); setVh(); }); if (window.visualViewport) visualViewport.addEventListener('resize', setVh);
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) document.documentElement.classList.add('ios');
  if (ANDROID) document.documentElement.classList.add('android');
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) document.documentElement.classList.add('standalone');

  /* ---------- přetažení řádku série doleva = smazat (jako iOS / Android) ---------- */
  let sw = null;
  document.addEventListener('pointerdown', (e) => {
    const row = e.target.closest('.lf-row:not(.lf-head)');
    if (!row || e.target.closest('input, button, select, textarea')) return;
    sw = { row, x0: e.clientX, y0: e.clientY, dx: 0, lock: null };
  }, { passive: true });
  document.addEventListener('pointermove', (e) => {
    if (!sw) return;
    const dx = e.clientX - sw.x0, dy = e.clientY - sw.y0;
    if (!sw.lock) { if (Math.abs(dx) > 8 || Math.abs(dy) > 8) sw.lock = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; else return; }
    if (sw.lock !== 'x') return;
    sw.dx = Math.min(0, dx);
    sw.row.classList.add('swiping');
    sw.row.style.transform = `translateX(${Math.max(-140, sw.dx)}px)`;
    sw.row.classList.toggle('del-armed', sw.dx < -90);
  }, { passive: true });
  const swEnd = () => {
    if (!sw) return;
    const { row, dx } = sw; sw = null;
    row.classList.remove('swiping', 'del-armed');
    if (dx < -90) {
      buzz(14); row.classList.add('removing');
      setTimeout(() => { const b = row.querySelector('.lf-del'); row.style.transform = ''; row.classList.remove('removing'); if (b) b.click(); }, 220);
    } else { row.style.transform = ''; }
  };
  document.addEventListener('pointerup', swEnd);
  document.addEventListener('pointercancel', swEnd);

  /* barva systémové lišty podle motivu aplikace */
  const metaTheme = () => {
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#0d0f13';
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => { m.setAttribute('content', bg); m.removeAttribute('media'); });
  };
  new MutationObserver(metaTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', metaTheme);
  addEventListener('load', metaTheme);

  /* navigace se schová při posouvání dolů a vrátí při posouvání nahoru */
  let lastY = scrollY, ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const y = scrollY, d = y - lastY;
      const typing = Date.now() - kbLock < 700 || document.body.classList.contains('kb');
      if (typing) { lastY = y; ticking = false; return; }
      if (Math.abs(d) > 6) lastY = y; // lišta zůstává stále viditelná (dřív se schovávala a nešlo přepínat)
      if (y < 40) document.body.classList.remove('nav-hide');
      ticking = false;
    });
  }, { passive: true });

  /* při otevřené klávesnici schovat spodní lištu (víc místa na psaní) */
  if (window.visualViewport) {
    const base = { h: innerHeight };
    const onVV = () => {
      const kb = visualViewport.height < base.h * 0.78 && document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
      kbLock = Date.now();
      if (document.body.classList.contains('kb') !== !!kb) document.body.classList.toggle('kb', !!kb);
      if (!kb) base.h = Math.max(base.h, visualViewport.height);
    };
    visualViewport.addEventListener('resize', onVV);
    addEventListener('orientationchange', () => { base.h = innerHeight; });
  }

  /* vybraná záložka se vždy posune do zorného pole (vodorovně posuvné záložky) */
  const showActiveTab = () => setTimeout(() => document.querySelectorAll('.tabs').forEach((t) => {
    const on = t.querySelector('.tab.on'); if (!on) return;
    const x = on.offsetLeft - (t.clientWidth - on.offsetWidth) / 2;
    t.scrollTo({ left: Math.max(0, x), behavior: reduce ? 'auto' : 'smooth' });
  }), 80);
  addEventListener('hashchange', showActiveTab);
  addEventListener('load', showActiveTab);
  document.addEventListener('click', (e) => { if (e.target.closest('.tab')) showActiveTab(); });

  /* po přepnutí stránky plynule nahoru */
  addEventListener('hashchange', () => {
    document.body.classList.remove('nav-hide');
    if (!/^#t-|^#h-/.test(location.hash)) scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });

  /* panel (okno) zavřít stažením dolů za úchyt nebo hlavičku */
  let drag = null;
  document.addEventListener('pointerdown', (e) => {
    if (innerWidth > 600) return;
    const h = e.target.closest('.modal-h');
    const m = h && h.closest('.modal');
    if (!m || e.target.closest('button, input, select, textarea, a')) return;
    drag = { m, y0: e.clientY, dy: 0, t0: performance.now() };
    m.classList.add('dragging');
    try { h.setPointerCapture(e.pointerId); } catch {}
  });
  document.addEventListener('pointermove', (e) => {
    if (!drag) return;
    drag.dy = Math.max(0, e.clientY - drag.y0);
    const eased = drag.dy < 0 ? 0 : drag.dy;
    drag.m.style.transform = `translateY(${eased}px)`;
    const bg = drag.m.parentElement; if (bg) bg.style.opacity = String(Math.max(0.35, 1 - eased / 600));
  }, { passive: true });
  const end = () => {
    if (!drag) return;
    const { m, dy, t0 } = drag; drag = null;
    const v = dy / Math.max(1, performance.now() - t0);
    m.classList.remove('dragging');
    const bg = m.parentElement;
    if (dy > 120 || v > 0.6) {
      m.classList.add('closing'); m.style.transform = '';
      if (bg) { bg.style.transition = 'opacity .28s'; bg.style.opacity = '0'; }
      buzz(8);
      setTimeout(() => { const x = m.querySelector('.modal-h button[title="Zavřít"], .modal-h button'); if (x) x.click(); }, 240);
    } else {
      m.style.transition = 'transform .35s cubic-bezier(.32,1.25,.45,1)'; m.style.transform = '';
      if (bg) { bg.style.transition = 'opacity .3s'; bg.style.opacity = ''; }
      setTimeout(() => { m.style.transition = ''; }, 360);
    }
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
})();

/* =============================================================
   NOVÁ VERZE — aplikace na ploše telefonu se při návratu nenačte znovu,
   takže by zůstala stará. Při návratu do aplikace (a každých 10 min)
   porovná index.html na serveru; když se liší, nabídne „Aktualizovat“.
   Pokud uživatel nic nepíše a aplikace byla schovaná, obnoví se sama.
   ============================================================= */
(function () {
  'use strict';
  if (!/^https?:$/.test(location.protocol)) return;
  const sig = (t) => (String(t).match(/<script[^>]+src="[^"]+"/g) || []).join('|') + '#' + String(t).length;
  let base = null, shown = false, hiddenAt = 0;
  const typing = () => { const a = document.activeElement; return a && /INPUT|TEXTAREA|SELECT/.test(a.tagName); };
  const busy = () => typing() || document.querySelector('.modal-bg') || (typeof S !== 'undefined' && (S.saving > 0 || S.outbox > 0));
  const reload = () => { try { sessionStorage.setItem('fbc-upd', String(Date.now())); } catch {} location.reload(); };
  const banner = () => {
    if (shown) return; shown = true;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'upd-bar';
    b.innerHTML = '<b>Je tu nová verze aplikace</b><span>Klepni pro aktualizaci</span>';
    b.onclick = () => { if (typeof S !== 'undefined' && (S.saving > 0 || S.outbox > 0)) { b.querySelector('span').textContent = 'Dokončuji ukládání…'; setTimeout(reload, 1500); } else reload(); };
    document.body.appendChild(b);
  };
  const check = async (fromHidden) => {
    try {
      const r = await fetch('/index.html?v=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return;
      const s = sig(await r.text());
      if (base == null) { base = s; return; }
      if (s === base) return;
      if (fromHidden && !busy()) reload(); else banner();
    } catch {}
  };
  addEventListener('load', () => setTimeout(() => check(false), 3000));
  setInterval(() => { if (document.visibilityState === 'visible') check(false); }, 10 * 60 * 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return; }
    check(hiddenAt && Date.now() - hiddenAt > 60 * 1000);
  });
  addEventListener('pageshow', (e) => { if (e.persisted) check(true); });
})();
