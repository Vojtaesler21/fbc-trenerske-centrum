/* =============================================================
   ANIMACE — vlna po klepnutí, odhalení při rolování, počítání čísel,
   směr přechodu stránek. Vše vypnuto při „Omezit pohyb".
   ============================================================= */
(function () {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.documentElement;

  /* ---------- vlna po klepnutí (ripple) ---------- */
  const RIP = '.btn, .chip, .bnav-i, .nav-i, .start-i, .srow, .list-i, .tday-b, .dcard, .own-cta, .own-new, .tpl-c, .fb-t, .fb-new, .pa-tile, .menu-i, .soc-b, .dstrip-d, .exp-i, .gym-eq-i, .lf-chk, .att-o, .rpe-b, .schip, .ftr-r';
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest(RIP);
    if (!el || el.disabled || e.button > 0 || e.target.closest('input, textarea, select, [contenteditable]')) return;
    const r = el.getBoundingClientRect();
    const d = Math.max(r.width, r.height) * 2.2;
    const s = document.createElement('span');
    s.className = 'rpl';
    s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    const w = document.createElement('span'); w.className = 'rpl-w'; w.appendChild(s); el.appendChild(w);
    setTimeout(() => w.remove(), 650);
  }, { passive: true });

  /* ---------- odhalení při rolování ---------- */
  const REVEAL = '.content .card, .content .stat, .content .wday, .content .slist > *, .content .list > *, .p-main .card, .p-main .pa-tile, .fb-t, .clink, .wb-c, .phist-r, .ptest';
  const io = new IntersectionObserver((ents) => {
    for (const en of ents) if (en.isIntersecting) { en.target.classList.add('rv-in'); io.unobserve(en.target); }
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
  const prime = (el) => {
    if (el.__rv) return; el.__rv = true;
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight * 0.95) return; // co je hned vidět, nech na animaci stránky
    el.classList.add('rv'); io.observe(el);
  };

  /* ---------- počítání čísel ve statistikách ---------- */
  const countUp = (el) => {
    if (el.__cu) return; el.__cu = true;
    const txt = el.textContent.trim();
    const m = txt.match(/^(-?\d+(?:[.,]\d+)?)(.*)$/);
    if (!m) return;
    const target = parseFloat(m[1].replace(',', '.')); const rest = m[2];
    const dec = (m[1].split(/[.,]/)[1] || '').length;
    if (!isFinite(target) || Math.abs(target) > 100000) return;
    const t0 = performance.now(), dur = 700;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * e).toFixed(dec).replace('.', ',') + rest;
      if (p < 1) requestAnimationFrame(step); else el.textContent = txt;
    };
    requestAnimationFrame(step);
  };

  const scan = (node) => {
    if (!node || !node.querySelectorAll) return;
    node.querySelectorAll(REVEAL).forEach(prime);
    // čísla se nepřepisují (text spravuje aplikace) – naskočí jen animací v CSS
  };
  let raf = 0;
  new MutationObserver((ms) => {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; for (const m of ms) m.addedNodes.forEach((n) => n.nodeType === 1 && scan(n)); });
  }).observe(document.body, { childList: true, subtree: true });
  addEventListener('load', () => scan(document.body));

  /* ---------- směr přechodu stránek (dopředu / zpět) ---------- */
  const NAV_ORDER = ['prehled', 'kalendar', 'kondice', 'soupiska', 'muj-trenink', 'taktika', 'knihovna', 'fyzio', 'odkazy', 'napady', 'chat', 'nastaveni'];
  const rank = (h) => { h = (h || '').replace('#', ''); if (/^[th]-/.test(h)) return 100; const i = NAV_ORDER.findIndex((k) => h.startsWith(k)); return i < 0 ? 50 : i; };
  let last = location.hash;
  addEventListener('hashchange', () => {
    const dir = rank(location.hash) >= rank(last) ? 'fwd' : 'back';
    root.dataset.nav = dir; last = location.hash;
    clearTimeout(root.__navT); root.__navT = setTimeout(() => { delete root.dataset.nav; }, 600);
  });

  /* ---------- posuvník pod vybranou záložkou a „palec“ přepínače ----------
     Jen CSS proměnné na rodiči – do obsahu, který kreslí aplikace, nic nevkládá. */
  const placeInk = (box, sel, vars, first) => {
    const on = box.querySelector(sel);
    if (!on) { box.classList.remove('ink'); return; }
    if (box.classList.contains('seg') && /(av-|gs-)/.test(on.className)) { box.classList.remove('ink'); return; } // barevné přepínače nechat
    const x = on.offsetLeft, y = on.offsetTop, w = on.offsetWidth, h = on.offsetHeight;
    const key = x + ',' + y + ',' + w + ',' + h; if (box.__ink === key) return;
    const firstTime = !box.__ink; box.__ink = key;
    if (firstTime || first) box.classList.add('ink-now');
    box.style.setProperty(vars[0], x + 'px'); box.style.setProperty(vars[1], w + 'px');
    if (vars[2]) { box.style.setProperty(vars[2], y + 'px'); box.style.setProperty(vars[3], h + 'px'); }
    box.classList.add('ink');
    if (firstTime || first) setTimeout(() => box.classList.remove('ink-now'), 60);
  };
  const inkAll = (first) => {
    document.querySelectorAll('.tabs').forEach((t) => placeInk(t, '.tab.on', ['--ink-x', '--ink-w'], first));
    document.querySelectorAll('.seg').forEach((t) => placeInk(t, '.seg-b.on', ['--sk-x', '--sk-w', '--sk-y', '--sk-h'], first));
  };
  let inkT = 0;
  const inkSoon = () => { if (inkT) return; inkT = setTimeout(() => { inkT = 0; inkAll(false); }, 20); };
  new MutationObserver(inkSoon).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  addEventListener('resize', () => { document.querySelectorAll('.tabs, .seg').forEach((b) => { b.__ink = ''; }); inkAll(true); });
  addEventListener('load', () => inkAll(true));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { document.querySelectorAll('.tabs, .seg').forEach((b) => { b.__ink = ''; }); inkAll(true); });

  /* ---------- zvoneček: zatřese při novém oznámení ---------- */
  let lastBell = '';
  setInterval(() => {
    const b = document.querySelector('.bell-b'); const v = b ? b.textContent : '';
    if (v && v !== lastBell && lastBell !== '') { const w = document.querySelector('.bell-w'); if (w) { w.classList.remove('ring'); void w.offsetWidth; w.classList.add('ring'); } }
    lastBell = v;
  }, 2000);
})();
