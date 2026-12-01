/* ==========================================================================
   CPS Design System — cps-ds.js  (optional, load with `defer`)
   Everything is driven by data attributes, so pages need no extra code for
   the basics. Without this file every component is still visible and usable.

   data-ds-ind[="hover"]   sliding indicator (.ds-ind child) under .is-active / [aria-selected=true]
   data-ds-tabs            tab list; [role=tab][aria-controls] switches [role=tabpanel] (hidden attr)
   data-ds-reveal[="load"] section whose .ds-reveal children slide in (on first view / on load)
   data-ds-header          fixed header; anchor links scroll below it and replay the section reveal
   data-ds-copy="text"     click to copy (+ data-ds-copy-label for the toast)
   data-ds-theme-toggle    dark/light switch with a circular reveal
   data-ds-count="27"      count up when visible
   data-ds-magnetic        element leans toward the pointer
   data-ds-tilt            3D tilt with the pointer
   JS API: DS.toast(msg), DS.odometer(el, text), DS.palette(items), DS.play(section), DS.copy(text)
   ========================================================================== */
(function(){
  'use strict';
  const $  = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine   = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const raf = fn => { let p = null; return e => { if(p === null) requestAnimationFrame(()=>{ fn(p); p = null; }); p = e; }; };
  const ICON = {
    check:'<path d="M20 6 9 17l-5-5"/>',
    search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'
  };
  const svg = (name) => `<svg class="ds-i" viewBox="0 0 24 24" aria-hidden="true">${ICON[name]||''}</svg>`;

  /* ---------- Sliding indicator ---------- */
  function indicator(box){
    const ind = $('.ds-ind', box);
    if(!ind) return { move(){} };
    const active = () => $('.is-active, [aria-selected="true"]', box);
    function move(el){
      if(!el){ ind.classList.remove('is-on'); return; }
      ind.style.setProperty('--x', el.offsetLeft + 'px');
      ind.style.setProperty('--w', el.offsetWidth + 'px');
      ind.style.setProperty('--y', el.offsetTop + 'px');
      ind.style.setProperty('--h', el.offsetHeight + 'px');
      ind.classList.add('is-on');
    }
    if(box.dataset.dsInd === 'hover'){
      $$('a,button', box).forEach(el => el.addEventListener('mouseenter', () => move(el)));
      box.addEventListener('mouseleave', () => move(active()));
    }
    const api = { move, sync: () => move(active()) };
    addEventListener('resize', api.sync);
    document.fonts && document.fonts.ready.then(api.sync);
    api.sync();
    box.classList.add('is-ready');
    box._ds = api;
    return api;
  }

  /* ---------- Tabs ---------- */
  function tabs(list){
    const ts = $$('[role="tab"]', list);
    const select = (t, focus) => {
      ts.forEach(x => {
        const on = x === t;
        x.setAttribute('aria-selected', on);
        x.tabIndex = on ? 0 : -1;
        const p = document.getElementById(x.getAttribute('aria-controls'));
        if(p) p.hidden = !on;
      });
      if(focus) t.focus();
      list._ds && list._ds.sync();
      list.dispatchEvent(new CustomEvent('ds:tab', { detail:{ tab:t } }));
    };
    ts.forEach((t,i) => {
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', e => {
        const d = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? -1 : 0;
        if(d){ e.preventDefault(); select(ts[(i + d + ts.length) % ts.length], true); }
      });
    });
    list._select = select;
    select(ts.find(t => t.getAttribute('aria-selected') === 'true') || ts[0]);
  }

  /* ---------- Reveal (slide in from the left) ---------- */
  function play(section){
    if(!section) return;
    $$('.ds-reveal', section).forEach((el, i) => {
      if(!el.style.getPropertyValue('--d')) el.style.setProperty('--d', Math.min(i * .07, .6) + 's');
      el.classList.remove('is-in'); void el.offsetWidth; el.classList.add('is-in');
    });
  }
  function initReveal(){
    const groups = $$('[data-ds-reveal]');
    const seen = new WeakSet();
    const io = new IntersectionObserver(es => es.forEach(e => {
      if(e.isIntersecting && !seen.has(e.target)){ seen.add(e.target); play(e.target); io.unobserve(e.target); }
    }), { threshold:.08 });
    groups.forEach(g => {
      if(g.dataset.dsReveal === 'load'){
        seen.add(g);
        let done = false; const go = () => { if(!done){ done = true; play(g); } };
        (document.fonts ? document.fonts.ready : Promise.resolve()).then(go); setTimeout(go, 900);
      } else io.observe(g);
    });
    // Anchor links: scroll under the fixed header, then replay that section's reveal
    const header = $('[data-ds-header]');
    $$('a[href^="#"]').forEach(a => {
      const id = a.getAttribute('href').slice(1);
      const target = id && document.getElementById(id);
      if(!target) return;
      a.addEventListener('click', e => {
        e.preventDefault();
        DS.goTo(target);
        history.replaceState(null, '', '#' + id);
      });
    });
    DS.goTo = (target) => {
      const off = header ? header.getBoundingClientRect().bottom + 12 : 0;
      const top = target.id === 'top' ? 0 : target.getBoundingClientRect().top + scrollY - off;
      scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
      const g = target.closest('[data-ds-reveal]') || (target.matches('[data-ds-reveal]') ? target : null) || $('[data-ds-reveal]', target);
      if(g){ seen.add(g); io.unobserve(g); setTimeout(() => play(g), reduce ? 0 : 260); }
    };
  }

  /* ---------- Pointer effects ---------- */
  function initPointer(){
    if(reduce || !fine) return;
    // specular highlight on glass
    document.addEventListener('pointermove', raf(e => {
      if(e.buttons) return;
      const el = e.target.closest && e.target.closest('.ds-glass, .ds-btn--primary, .ds-btn--glass, .ds-card--feature');
      if(!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    }), { passive:true });
    // magnetic
    $$('[data-ds-magnetic]').forEach(el => {
      el.addEventListener('pointermove', raf(e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--tx', ((e.clientX - r.left - r.width/2) * .22).toFixed(1) + 'px');
        el.style.setProperty('--ty', ((e.clientY - r.top - r.height/2) * .3).toFixed(1) + 'px');
      }));
      el.addEventListener('pointerleave', () => { el.style.setProperty('--tx','0px'); el.style.setProperty('--ty','0px'); });
    });
    // tilt
    $$('[data-ds-tilt]').forEach(el => {
      const max = +el.dataset.dsTilt || 7;
      el.addEventListener('pointermove', raf(e => {
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.classList.add('is-tilting');
        el.style.setProperty('--ry', ((x - .5) * max * 2).toFixed(2) + 'deg');
        el.style.setProperty('--rx', ((.5 - y) * max * 1.6).toFixed(2) + 'deg');
      }));
      el.addEventListener('pointerleave', () => { el.classList.remove('is-tilting'); el.style.setProperty('--rx','0deg'); el.style.setProperty('--ry','0deg'); });
    });
  }

  /* ---------- Toast ---------- */
  let toastEl, toastT;
  function toast(msg){
    if(!toastEl){
      toastEl = document.createElement('div');
      toastEl.className = 'ds-toast ds-glass'; toastEl.setAttribute('role','status'); toastEl.setAttribute('aria-live','polite');
      document.body.appendChild(toastEl);
    }
    toastEl.innerHTML = svg('check'); toastEl.append(msg);
    requestAnimationFrame(() => toastEl.classList.add('is-on'));
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('is-on'), 2200);
  }

  /* ---------- Copy ---------- */
  async function copy(text){
    try{ if(navigator.clipboard && isSecureContext){ await navigator.clipboard.writeText(text); return true; } }catch(e){}
    const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta); ta.select(); let ok = false; try{ ok = document.execCommand('copy'); }catch(e){}
    ta.remove(); return ok;
  }
  function initCopy(){
    document.addEventListener('click', async e => {
      const el = e.target.closest('[data-ds-copy]'); if(!el) return;
      const ok = await copy(el.dataset.dsCopy);
      toast(ok ? (el.dataset.dsCopyLabel || 'Αντιγράφηκε') : 'Η αντιγραφή απέτυχε: ' + el.dataset.dsCopy);
    });
  }

  /* ---------- Theme ---------- */
  function setTheme(t){
    document.documentElement.dataset.theme = t;
    try{ localStorage.setItem('ds-theme', t); }catch(e){}
    const meta = $('meta[name="theme-color"]'); if(meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue('--ds-bg').trim();
    document.dispatchEvent(new CustomEvent('ds:theme', { detail:t }));
  }
  function toggleTheme(x, y){
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    if(!document.startViewTransition || reduce){ setTheme(next); return; }
    const vt = document.startViewTransition(() => setTheme(next));
    x = x ?? innerWidth/2; y = y ?? innerHeight/2;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    vt.ready.then(() => document.documentElement.animate(
      { clipPath:[`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration:650, easing:'cubic-bezier(.65,0,.35,1)', pseudoElement:'::view-transition-new(root)' }
    )).catch(()=>{});
  }
  function initTheme(){
    $$('[data-ds-theme-toggle]').forEach(b => b.addEventListener('click', e => {
      const r = b.getBoundingClientRect();
      toggleTheme(e.clientX || r.left + r.width/2, e.clientY || r.top + r.height/2);
    }));
  }

  /* ---------- Count up ---------- */
  function initCount(){
    const io = new IntersectionObserver(es => es.forEach(e => {
      if(!e.isIntersecting) return; io.unobserve(e.target);
      const el = e.target, to = +el.dataset.dsCount, t0 = performance.now(), d = 1400;
      if(reduce){ el.textContent = to; return; }
      (function step(t){
        const k = Math.min(1, (t - t0) / d), v = Math.round(to * (1 - Math.pow(1 - k, 4)));
        el.textContent = v; if(k < 1) requestAnimationFrame(step);
      })(t0);
    }), { threshold:.6 });
    $$('[data-ds-count]').forEach(el => io.observe(el));
  }

  /* ---------- Odometer ---------- */
  function odometer(el, text){
    el.classList.add('ds-odo'); el.setAttribute('aria-label', text);
    const shape = text.replace(/\d/g, '0');
    if(el._shape !== shape){
      el._shape = shape;
      el.innerHTML = [...text].map(c => /\d/.test(c)
        ? `<span class="ds-odo__col" aria-hidden="true"><span class="ds-odo__strip">${'0123456789'.split('').map(n=>`<span>${n}</span>`).join('')}</span></span>`
        : `<span aria-hidden="true">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
      void el.offsetWidth;
    }
    const cols = $$('.ds-odo__strip', el); let i = 0;
    [...text].forEach(c => { if(/\d/.test(c)){ cols[i].style.transform = `translateY(-${+c}em)`; i++; } });
  }

  /* ---------- Command palette ---------- */
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
  function palette(items, { placeholder = 'Αναζήτηση ενότητας ή ενέργειας…' } = {}){
    const wrap = document.createElement('div');
    wrap.className = 'ds-palette'; wrap.setAttribute('role','dialog'); wrap.setAttribute('aria-modal','true'); wrap.setAttribute('aria-label','Γρήγορη αναζήτηση');
    wrap.innerHTML = `<div class="ds-palette__box ds-glass ds-glass--stroke">
      <div class="ds-palette__search">${svg('search')}<input type="text" placeholder="${placeholder}" aria-label="${placeholder}" role="combobox" aria-expanded="true" aria-controls="dsPalList" autocomplete="off"><span class="ds-kbd">Esc</span></div>
      <ul class="ds-palette__list" id="dsPalList" role="listbox"></ul></div>`;
    document.body.appendChild(wrap);
    const input = $('input', wrap), list = $('ul', wrap);
    let shown = [], sel = 0, lastFocus = null;
    function render(){
      const q = norm(input.value.trim());
      shown = items.filter(it => !q || norm(it.label + ' ' + (it.keywords||'') + ' ' + (it.hint||'')).includes(q));
      sel = Math.min(sel, Math.max(0, shown.length - 1));
      list.innerHTML = shown.length ? shown.map((it, i) =>
        `<li role="option" id="dsPal${i}" aria-selected="${i===sel}">${it.icon||''}<span>${it.label}</span>${it.hint?`<small>${it.hint}</small>`:''}</li>`).join('')
        : `<div class="ds-palette__empty">Δεν βρέθηκε κάτι για «${input.value}». Δοκιμάστε «τιμές» ή «τηλέφωνο».</div>`;
      input.setAttribute('aria-activedescendant', shown.length ? 'dsPal' + sel : '');
    }
    function open(){ lastFocus = document.activeElement; input.value = ''; sel = 0; render(); wrap.classList.add('is-open'); input.focus(); }
    function close(){ wrap.classList.remove('is-open'); lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll:true }); }
    function run(i){ const it = shown[i]; if(!it) return; close(); setTimeout(() => it.run(), 30); }
    input.addEventListener('input', () => { sel = 0; render(); });
    wrap.addEventListener('keydown', e => {
      if(e.key === 'Escape'){ e.preventDefault(); close(); }
      else if(e.key === 'ArrowDown' || e.key === 'ArrowUp'){
        e.preventDefault(); if(!shown.length) return;
        sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length; render();
        const li = $('#dsPal' + sel, wrap); li && li.scrollIntoView({ block:'nearest' });
      }
      else if(e.key === 'Enter'){ e.preventDefault(); run(sel); }
      else if(e.key === 'Tab'){ e.preventDefault(); input.focus(); }
    });
    list.addEventListener('click', e => { const li = e.target.closest('li'); if(li) run(+li.id.slice(5)); });
    list.addEventListener('mousemove', e => { const li = e.target.closest('li'); if(li && +li.id.slice(5) !== sel){ sel = +li.id.slice(5); render(); } });
    wrap.addEventListener('click', e => { if(e.target === wrap) close(); });
    addEventListener('keydown', e => {
      if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'){ e.preventDefault(); wrap.classList.contains('is-open') ? close() : open(); }
    });
    return { open, close };
  }

  const DS = window.DS = { reduce, fine, indicator, tabs, play, toast, copy, odometer, palette, setTheme, toggleTheme, goTo(){} };

  function init(){
    $$('[data-ds-ind]').forEach(indicator);
    $$('[data-ds-tabs]').forEach(tabs);
    initReveal(); initPointer(); initCopy(); initTheme(); initCount();
    if(reduce) $$('svg.ds-blob').forEach(s => s.pauseAnimations && s.pauseAnimations());
    document.dispatchEvent(new CustomEvent('ds:ready'));
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
