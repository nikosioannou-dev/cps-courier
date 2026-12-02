/* CPS Courier page script. Runs after design-system/cps-ds.js (both `defer`). */
(function(){
  'use strict';
  const $  = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => [...r.querySelectorAll(s)];
  const DS = window.DS;
  const reduce = () => DS.reduce;   // live: OS setting or the on-page motion switch

  /* Ambient motion (cube spin, blob morph/spin) starts on the visitor's first move
     (pointer, touch, scroll, key), so the page loads light even on slow phones. */
  const WAKE = ['pointermove','pointerdown','touchstart','scroll','wheel','keydown'];
  let awake = false; const wakeFns = [];
  const onWake = fn => awake ? fn() : wakeFns.push(fn);
  function wake(){
    if(awake) return; awake = true;
    WAKE.forEach(t => removeEventListener(t, wake, true));
    document.documentElement.classList.remove('is-asleep');
    wakeFns.forEach(f => f());
  }
  document.documentElement.classList.add('is-asleep');
  WAKE.forEach(t => addEventListener(t, wake, { capture:true, passive:true }));
  const fmt2 = n => n.toLocaleString('el-GR', { minimumFractionDigits:2, maximumFractionDigits:2 });
  const eur  = n => fmt2(n) + ' €';

  /* ---------- Years ---------- */
  const now = new Date();
  $('#y').textContent = now.getFullYear();
  const years = $('#years'); years.dataset.dsCount = years.textContent = now.getFullYear() - 1998;

  /* ---------- Header: mobile menu, active section, scroll state ---------- */
  const hdr = $('#hdr'), nav = $('#mainNav'), menuBtn = $('#menuBtn'), menu = $('#menu');
  const links = $$('#menu a');
  function setMenu(open){
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', open);
    menuBtn.querySelector('use').setAttribute('href', open ? '#i-x' : '#i-menu');
  }
  menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  links.forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if(e.key === 'Escape') setMenu(false); });
  document.addEventListener('click', e => { if(nav.classList.contains('is-open') && !hdr.contains(e.target)) setMenu(false); });
  // Phone button: phones/tablets dial (tel: link); a desktop with a mouse copies the number instead
  $('.hdr__call').addEventListener('click', async e => {
    if(!DS.fine) return;
    e.preventDefault();
    DS.toast(await DS.copy('210 2388618') ? 'Το τηλέφωνο αντιγράφηκε' : 'Τηλέφωνο: 210 2388618');
  });

  const sections = links.map(a => document.querySelector(a.getAttribute('href')));
  const io = new IntersectionObserver(es => es.forEach(e => {
    if(!e.isIntersecting) return;
    const i = sections.indexOf(e.target);
    links.forEach((l, j) => l.classList.toggle('is-active', j === i));
    menu._ds && menu._ds.sync();
  }), { rootMargin:'-45% 0px -50% 0px' });
  [...sections, $('#hero'), $('#fleet')].forEach(s => io.observe(s));

  /* ---------- Scroll: progress bar, route rail, back-to-top ---------- */
  const prog = $('#progBar'), toTop = $('#toTop');
  const rail = $('#rail'), railSvg = $('svg', rail), railPath = $('#railPath'), railDraw = $('#railDraw'), railStops = $('#railStops'), railVan = $('#railVan');
  let railL = 0, railStopsP = [];
  const BASE_D = 'M20 0 C 36 60, 4 120, 20 180 S 36 300, 20 360 S 4 480, 20 540 S 30 590, 20 600';
  function buildRail(){
    if(getComputedStyle(rail).display === 'none'){ railL = 0; return; }
    const H = rail.clientHeight, k = H / 600;
    const d = BASE_D.replace(/(-?\d+(?:\.\d+)?)\s*,?\s*(-?\d+(?:\.\d+)?)/g, (m, x, y) => `${x} ${(+y * k).toFixed(1)}`);
    railSvg.setAttribute('viewBox', `0 0 40 ${H}`);
    railPath.setAttribute('d', d); railDraw.setAttribute('d', d);
    railL = railPath.getTotalLength();
    railDraw.style.strokeDasharray = railL;
    const max = document.documentElement.scrollHeight - innerHeight;
    railStopsP = sections.map(s => Math.min(1, Math.max(0, (s.offsetTop - innerHeight * .45) / max)));
    railStops.innerHTML = railStopsP.map(p => { const pt = railPath.getPointAtLength(p * railL); return `<circle cx="${pt.x}" cy="${pt.y}" r="5"/>`; }).join('');
  }
  function onScroll(){
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight, p = max > 0 ? Math.min(1, y / max) : 0;
    prog.style.transform = `scaleX(${p})`;
    hdr.classList.toggle('is-scrolled', y > 30);
    toTop.classList.toggle('is-on', y > 900);
    if(railL){
      railDraw.style.strokeDashoffset = railL * (1 - p);
      const pt = railPath.getPointAtLength(p * railL);
      railVan.style.transform = `translate(${pt.x}px, ${pt.y}px)`;
      $$('circle', railStops).forEach((c, i) => c.classList.toggle('is-on', p >= railStopsP[i] - .002));
    }
  }
  let rT; addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => { buildRail(); onScroll(); }, 150); });
  addEventListener('scroll', onScroll, { passive:true });
  addEventListener('load', () => { buildRail(); onScroll(); });
  buildRail(); onScroll();
  toTop.addEventListener('click', () => DS.goTo(document.getElementById('top')));

  /* ---------- Hero headline: letters get heavier near the pointer (variable font) ---------- */
  (function(){
    const title = $('.hero__title');
    title.setAttribute('aria-label', title.textContent.trim().replace(/\s+/g, ' '));
    $$('.hero__title > span', title).forEach(w => {
      w.setAttribute('aria-hidden', 'true');
      w.innerHTML = [...w.textContent].map(c => c === ' ' ? ' ' : `<span class="ch">${c}</span>`).join('');
    });
    if(reduce() || !DS.fine) return;
    const chars = $$('.ch', title), hero = $('#hero');
    let pos = [], pending = null, lastE = null;
    const measure = () => { pos = chars.map(c => { const r = c.getBoundingClientRect(); return [r.left + r.width / 2 + scrollX, r.top + r.height / 2 + scrollY]; }); };
    addEventListener('resize', () => { pos = []; });
    hero.addEventListener('pointermove', e => {
      if(reduce()) return;
      lastE = e;
      if(pending) return;
      pending = requestAnimationFrame(() => {
        pending = null;
        if(!pos.length) measure();
        const x = lastE.pageX, y = lastE.pageY;
        chars.forEach((c, i) => {
          const d = Math.hypot(pos[i][0] - x, pos[i][1] - y), k = Math.max(0, 1 - d / 280);
          c.style.setProperty('--w', Math.round(800 - 420 * k));   // thinner under the cursor, like a lens
        });
      });
    });
    hero.addEventListener('pointerleave', () => chars.forEach(c => c.style.removeProperty('--w')));
    // positions shift while the slide-in plays; re-measure once it is done
    setTimeout(() => { pos = []; }, 1600);
  })();

  /* ---------- 3D parcel ---------- */
  (function parcel(){
    const box = $('#parcel'), cube = $('#cube'), stage = box.parentElement;
    let rx = -18, ry = -32, tx = rx, ty = ry, vx = 0, vy = 0, hx = 0, hy = 0;
    let drag = false, hovering = false, last = null, moved = 0, visible = true, running = false;
    // Lighting: every frame each face gets a brightness from a fixed light (top-left-front),
    // so the shading stays physically right while the box turns.
    const faces = ['front','back','right','left','top','bottom'].map(n => [cube.querySelector('.pf--' + n), {
      front:[0,0,1], back:[0,0,-1], right:[1,0,0], left:[-1,0,0], top:[0,-1,0], bottom:[0,1,0] }[n]]);
    const L = (() => { const v = [-.45, -.78, .5], m = Math.hypot(...v); return v.map(x => x / m); })();
    // Shading = a black/white overlay layer per face whose opacity changes (compositor only).
    // (A CSS filter:brightness() here would repaint all six faces on every frame.)
    const shade = el => { const s = document.createElement('i'); s.className = 'pf__shade'; s.setAttribute('aria-hidden', 'true'); el.appendChild(s); return { s, dark:null, o:-1 }; };
    faces.forEach(f => { f.push(f[0].classList.contains('pf--top') ? $$('.flap', f[0]).map(shade) : [shade(f[0])]); });
    function setShade(sh, b){
      const dark = b < 1, o = dark ? 1 - b : (b - 1) * .8;
      if(sh.dark !== dark){ sh.dark = dark; sh.s.style.background = dark ? '#000' : '#fff'; }
      if(Math.abs(sh.o - o) > .004){ sh.o = o; sh.s.style.opacity = o.toFixed(3); }
    }
    function light(){
      const a = rx * Math.PI / 180, b = ry * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      faces.forEach(([el, [x, y, z], shades]) => {
        const x1 = x * cb + z * sb, z1 = -x * sb + z * cb;          // rotateY
        const y2 = y * ca - z1 * sa, z2 = y * sa + z1 * ca;          // rotateX
        const d = Math.max(0, x1 * L[0] + y2 * L[1] + z2 * L[2]);
        shades.forEach(sh => setShade(sh, .42 + .78 * d));
      });
    }
    const apply = () => { cube.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`; light(); };
    function frame(){
      if(!drag){
        if(!hovering) ty += .18;                     // slow idle spin
        tx += vx; ty += vy; vx *= .93; vy *= .93;   // inertia after a throw
      }
      tx = Math.max(-65, Math.min(35, tx));
      rx += (tx + hy - rx) * .12; ry += (ty + hx - ry) * .12;
      apply();
      if(visible && !reduce()){ requestAnimationFrame(frame); } else running = false;
    }
    const start = () => { if(awake && !running && !reduce()){ running = true; requestAnimationFrame(frame); } };
    onWake(() => start());
    new IntersectionObserver(es => { visible = es[0].isIntersecting; if(visible) start(); }).observe(box);
    document.addEventListener("ds:motion", () => { rx = tx; ry = ty; apply(); start(); });
    apply();

    stage.addEventListener('pointermove', e => {
      if(drag || e.pointerType !== 'mouse') return;
      const r = stage.getBoundingClientRect();
      hx = ((e.clientX - r.left) / r.width - .5) * 40;
      hy = -((e.clientY - r.top) / r.height - .5) * 24;
      hovering = true;
    });
    stage.addEventListener('pointerleave', () => { hx = hy = 0; hovering = false; });
    // preventDefault: a mouse drag must not start a text selection or a native image drag
    box.addEventListener('pointerdown', e => { if(e.pointerType === 'mouse') e.preventDefault(); drag = true; moved = 0; last = [e.clientX, e.clientY]; box.setPointerCapture(e.pointerId); vx = vy = 0; });
    box.addEventListener('pointermove', e => {
      if(!drag) return;
      const dx = e.clientX - last[0], dy = e.clientY - last[1]; last = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy);
      ty += dx * .55; tx -= dy * .45; vy = dx * .5; vx = -dy * .4;
      if(reduce()){ rx = tx; ry = ty; apply(); }
    });
    const end = () => { drag = false; };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
    function toggleOpen(){
      const open = box.classList.toggle('is-open');
      if(open) tx = -42;   // tilt so the open top is visible
    }
    box.addEventListener('dblclick', toggleOpen);
    box.addEventListener('keydown', e => {
      if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); toggleOpen(); }
      const step = { ArrowLeft:[0,-20], ArrowRight:[0,20], ArrowUp:[12,0], ArrowDown:[-12,0] }[e.key];
      if(step){ e.preventDefault(); tx += step[0]; ty += step[1]; if(reduce()){ rx = tx; ry = ty; apply(); } }
    });
    // Phones: tilt the device
    if(!DS.fine && !reduce()) addEventListener('deviceorientation', e => {
      if(e.gamma == null) return;
      hx = Math.max(-30, Math.min(30, e.gamma)) * .8;
      hy = Math.max(-20, Math.min(20, (e.beta || 45) - 45)) * -.6;
    });
    start();
  })();

  /* ---------- Cost calculator (prices from the price list) ---------- */
  const ZONES = {
    city:  {name:'Αθήνα–Πειραιάς & προάστια', panel:'t1', speeds:[['next','Επόμενη ημέρα',5],['same','Αυθημερόν',9],['3h','Εντός 3 ωρών',12],['90m','Εντός 90 λεπτών',15]], incl:2, per:1.8, note:'* Ενδέχεται εκτός των ορίων να υπάρχει χιλιομετρική επιβάρυνση.'},
    attica:{name:'Υπόλοιπο Αττικής', panel:'t1', speeds:[['next','Επόμενη ημέρα',8.8],['same','Αυθημερόν',18],['3h','Εντός 3 ωρών',22],['90m','Εντός 90 λεπτών',26]], incl:2, per:1.8, note:'* Ενδέχεται εκτός των ορίων να υπάρχει χιλιομετρική επιβάρυνση.'},
    car:   {name:'Με αυτοκίνητο', panel:'t2', speeds:[['next','Επόμενη ημέρα',24],['same','Αυθημερόν',27],['3h','Εντός 3 ωρών',30]], incl:50, per:1.2},
    gr:    {name:'Επαρχία', panel:'t3', speeds:[['next','Επόμενη ημέρα',8.4]], incl:2, per:2.1, note:'* Ενδέχεται σε μερικές απομακρυσμένες περιοχές της Ελλάδας η επίδοση να γίνει από 1–4 ημέρες.'}
  };
  const ADDONS = [['Δέσμευση ώρας',4.5,'Ώρα'],['Παράδοση έως 10 το πρωί',4.5,'10 π.μ.'],['Αντικαταβολή',5.5,'Αντικ.'],['Αγορές – εισπράξεις',5.5,'Αγορές'],['Παραλαβή διακήρυξης',7,'Διακήρυξη'],['Παράδοση Σαββάτου',4.5,'Σάββατο']];
  const st = { zone:'city', speed:'next', type:'parcel', addons:new Set(), w:1 };
  const TYPE = { parcel:'Δέμα', doc:'Έγγραφο' };
  const chip = (name, val, label, checked, type='radio') =>
    `<label class="ds-chip"><input type="${type}" name="${name}" value="${val}" ${checked ? 'checked' : ''}><span>${label}</span></label>`;
  $('#zoneChips').innerHTML = Object.entries(ZONES).map(([k, z]) => chip('zone', k, z.name, k === st.zone)).join('');
  $('#addonChips').innerHTML = ADDONS.map((a, i) => chip('addon', i, `${a[0]} <em>+${a[1].toLocaleString('el-GR')}€</em>`, false, 'checkbox')).join('');
  /* Parcel / document: by car only parcels are carried, so "document" is disabled there. */
  const docChip = $('input[name="type"][value="doc"]');
  function syncType(){
    const carOnly = st.zone === 'car';
    docChip.disabled = carOnly;
    if(carOnly && st.type === 'doc'){ st.type = 'parcel'; $('input[name="type"][value="parcel"]').checked = true; setMini(); }
  }
  function renderSpeeds(){
    const z = ZONES[st.zone];
    syncType();
    if(!z.speeds.some(s => s[0] === st.speed)) st.speed = z.speeds[0][0];
    $('#speedChips').innerHTML = z.speeds.map(s => chip('speed', s[0], s[1], s[0] === st.speed)).join('');
  }
  // the little box in the result turns into an envelope for documents
  function setMini(){
    const doc = st.type === 'doc';
    if(miniBox.classList.contains('is-doc') === doc) return;
    miniBox.classList.remove('is-flip'); void miniBox.offsetWidth; miniBox.classList.add('is-flip');
    setTimeout(() => miniBox.classList.toggle('is-doc', doc), reduce() ? 0 : 200);
  }

  // Weight: slider + typed value (up to 2 decimals). st.w is the single source of truth.
  const wIn = $('#weight'), wNum = $('#weightNum');
  const W_MIN = 0.01, W_MAX = 999.99;
  const kgLabel = w => fmt2(w) + (w === 1 ? ' κιλό' : ' κιλά');
  function setSlider(w){
    const v = Math.min(+wIn.max, Math.max(+wIn.min, w));
    wIn.value = v; wIn.style.setProperty('--p', ((v - wIn.min) / (wIn.max - wIn.min) * 100) + '%');
  }
  wIn.addEventListener('input', () => { st.w = +wIn.value; wNum.value = lastGood = fmt2(st.w); setSlider(st.w); calc(); });
  let lastGood = '1,00';
  wNum.addEventListener('input', () => {
    const raw = wNum.value.replace(/\s/g, '');
    if(!/^\d{0,3}([.,]\d{0,2})?$/.test(raw)){ wNum.value = lastGood; return; }
    lastGood = raw;
    const w = parseFloat(raw.replace(',', '.'));
    if(!isFinite(w) || w < W_MIN) return;
    st.w = Math.min(W_MAX, Math.round(w * 100) / 100); setSlider(st.w); calc();
  });
  wNum.addEventListener('focus', () => wNum.select());
  wNum.addEventListener('blur', () => { wNum.value = lastGood = fmt2(st.w); });
  wNum.addEventListener('keydown', e => {
    if(e.key === 'Enter'){ e.preventDefault(); wNum.blur(); }
    if(e.key === 'ArrowUp' || e.key === 'ArrowDown'){
      e.preventDefault();
      const step = e.shiftKey ? 1 : .5;
      st.w = Math.min(W_MAX, Math.max(W_MIN, Math.round((st.w + (e.key === 'ArrowUp' ? step : -step)) * 100) / 100));
      wNum.value = lastGood = fmt2(st.w); setSlider(st.w); calc();
    }
  });

  const miniBox = $('#miniBox'), miniKg = $('#miniKg'), stickers = $('#stickers'), tabsEl = $('#tabs');
  miniBox.addEventListener('animationend', () => miniBox.classList.remove('is-flip'));
  function calc(){
    const z = ZONES[st.zone], sp = z.speeds.find(s => s[0] === st.speed), w = st.w;
    const units = Math.max(0, Math.ceil(w - z.incl - 1e-9));   // started kilos over the included weight
    const extra = units * z.per;
    const lines = [[`${z.name} · ${sp[1]} · ${TYPE[st.type]}`, sp[2]]];
    if(units) lines.push([`${units} επιπλέον κιλά × ${z.per.toLocaleString('el-GR')}€`, extra]);
    let add = 0;
    [...st.addons].sort().forEach(i => { lines.push([ADDONS[i][0], ADDONS[i][1]]); add += ADDONS[i][1]; });
    const total = sp[2] + extra + add;
    $('#breakdown').innerHTML = lines.map(l => `<li><span>${l[0]}</span><b>${eur(l[1])}</b></li>`).join('');
    $('#calcNote').textContent = 'Ενδεικτική τιμή με βάση τον τιμοκατάλογο. Οι πρόσθετες υπηρεσίες είναι χωρίς Φ.Π.Α. ' + (z.note || '');
    DS.odometer($('#amount'), fmt2(total));
    st.total = total; st.lines = lines;
    // the parcel grows with the weight
    miniBox.style.setProperty('--k', (.62 + Math.min(1, Math.log10(w + 1) / Math.log10(81)) * .8).toFixed(3));
    miniKg.textContent = kgLabel(w);
    // light up the matching rows in the price list
    $$('.ds-table tr.is-hl').forEach(r => r.classList.remove('is-hl'));
    const keys = [`${st.zone}-${st.speed}`]; if(units) keys.push(`${st.zone}-kg`);
    st.addons.forEach(i => keys.push('addon-' + i));
    keys.forEach(k => { const r = $(`tr[data-rate="${k}"]`); r && r.classList.add('is-hl'); });
  }
  function renderStickers(){
    const have = new Set($$('i', stickers).map(i => +i.dataset.i));
    have.forEach(i => { if(!st.addons.has(i)) stickers.querySelector(`[data-i="${i}"]`).remove(); });
    st.addons.forEach(i => { if(!have.has(i)){
      const el = document.createElement('i'); el.dataset.i = i; el.textContent = ADDONS[i][2];
      el.style.setProperty('--r', (Math.random() * 16 - 8).toFixed(1) + 'deg'); stickers.appendChild(el);
    }});
  }
  $('#calc').addEventListener('change', e => {
    const t = e.target;
    if(t.name === 'zone'){ st.zone = t.value; renderSpeeds(); tabsEl._select && tabsEl._select($('#' + ZONES[st.zone].panel)); if(!tkPicking) tkHint.textContent = ''; }
    if(t.name === 'speed') st.speed = t.value;
    if(t.name === 'type'){ st.type = t.value; syncType(); setMini(); }
    if(t.name === 'addon'){ t.checked ? st.addons.add(+t.value) : st.addons.delete(+t.value); renderStickers(); }
    if(t.name) calc();
  });
  setSlider(st.w); renderSpeeds(); calc();

  /* Postal code → zone (rule in tk-zone.js). A zone picked by hand clears the hint. */
  const tk = $('#tk'), tkHint = $('#tkHint');
  let tkPicking = false;
  tk.addEventListener('input', () => {
    if(tk.value.replace(/\s/g, '').length < 5){ tkHint.textContent = ''; return; }
    const zone = window.zoneFromTK(tk.value);
    if(!zone){ tkHint.textContent = 'Δεν βρήκαμε αυτόν τον Τ.Κ. Διαλέξτε τον προορισμό παρακάτω.'; return; }
    const r = $(`input[name="zone"][value="${zone}"]`);
    r.checked = true; tkPicking = true; r.dispatchEvent(new Event('change', { bubbles:true })); tkPicking = false;
    tkHint.textContent = `Ζώνη: ${ZONES[zone].name}`;
  });

  /* Equipment tiles: pre-fill zone, type and weight, then jump to the calculator */
  $$('[data-preset]').forEach(b => b.addEventListener('click', () => {
    const [zone, type, w] = b.dataset.preset.split(',');
    const tr = $(`input[name="type"][value="${type}"]`); tr.checked = true; st.type = type; setMini();
    st.w = +w; wNum.value = lastGood = fmt2(st.w); setSlider(st.w);
    const zr = $(`input[name="zone"][value="${zone}"]`); zr.checked = true; zr.dispatchEvent(new Event('change', { bubbles:true }));
    DS.goTo($('#calc'));
    DS.toast(`${b.querySelector('b').textContent}: ${ZONES[zone].name}, ${kgLabel(st.w)}`);
  }));

  /* Plan cards: "Υπολογισμός κόστους" pre-selects that zone in the calculator */
  $$('[data-zone]').forEach(b => b.addEventListener('click', () => {
    const r = $(`input[name="zone"][value="${b.dataset.zone}"]`);
    if(r){ r.checked = true; r.dispatchEvent(new Event('change', { bubbles:true })); }
    DS.goTo($('#calc'));
    setTimeout(() => wNum.focus({ preventScroll:true }), 750);
  }));

  /* Full price list toggle (collapsed by default) */
  const plToggle = $('#plToggle'), priceList = $('#pricelist');
  function setPriceList(open){
    plToggle.checked = open;
    priceList.classList.toggle('is-open', open);
    plToggle.setAttribute('aria-expanded', open);
    priceList.setAttribute('aria-hidden', !open);
    priceList.inert = !open;
    setTimeout(() => { tabsEl._ds && tabsEl._ds.sync(); buildRail(); onScroll(); }, 650);
  }
  plToggle.addEventListener('change', () => setPriceList(plToggle.checked));
  setPriceList(false);

  $('#calcSend').addEventListener('click', () => {
    $('#sxolia').value = 'Θα ήθελα προσφορά για την παρακάτω αποστολή:\n' +
      st.lines.map(l => `- ${l[0]}: ${eur(l[1])}`).join('\n') + `\n- Βάρος: ${kgLabel(st.w)}\nΕνδεικτικό σύνολο: ${eur(st.total)}`;
    goStep(1);
    DS.goTo($('#contact'));
    setTimeout(() => $('#onoma').focus({ preventScroll:true }), 700);
    DS.toast('Τα στοιχεία της αποστολής μπήκαν στη φόρμα');
  });

  /* ---------- Quote form: 3 steps ---------- */
  const form = $('#quote'), statusEl = $('#status'), reason = $('#country');
  const stepEls = $$('.step', form), stepDots = $$('#steps li');
  let cur = 1;
  function goStep(n, back){
    cur = n;
    stepEls.forEach(s => { const on = +s.dataset.step === n; s.classList.toggle('is-active', on); s.classList.toggle('is-back', on && !!back); });
    stepDots.forEach((li, i) => { li.classList.toggle('is-current', i + 1 === n); li.classList.toggle('is-done', i + 1 < n); i + 1 === n ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current'); });
  }
  function updateFields(){
    $('#lblTime').classList.toggle('dim', reason.value !== '0' && reason.value !== '1');
    $('#lblVoucher').classList.toggle('dim', reason.value !== '0' && reason.value !== '3');
  }
  reason.addEventListener('change', updateFields);
  form.addEventListener('input', e => { e.target.classList.remove('is-invalid'); e.target.removeAttribute('aria-invalid'); e.target.removeAttribute('aria-describedby'); });
  const v = id => document.getElementById(id).value.trim();
  function fail(msg, id){
    statusEl.className = 'status err'; statusEl.textContent = msg;
    const f = document.getElementById(id);
    goStep(+f.closest('.step').dataset.step);
    f.classList.add('is-invalid'); f.setAttribute('aria-invalid', 'true'); f.setAttribute('aria-describedby', 'status');   // error is read with the field
    setTimeout(() => f.focus(), 50);
    return false;
  }
  const CHECKS = {
    1: () => {
      if(!v('onoma')) return fail('Παρακαλούμε εισάγετε το πλήρες όνομά σας.', 'onoma');
      const tel = v('tel').replace(/[\s\-+]/g, '');
      if(!tel) return fail('Παρακαλούμε εισάγετε το τηλέφωνο επικοινωνίας σας.', 'tel');
      if(!/^\d{10,}$/.test(tel)) return fail('Το τηλέφωνο πρέπει να έχει τουλάχιστον 10 ψηφία και μόνο αριθμούς.', 'tel');
      if(!/^\S+@\S+\.\S{2,}$/.test(v('email'))) return fail('Παρακαλούμε καταχωρήστε έναν έγκυρο λογαριασμό email.', 'email');
      return true;
    },
    2: () => v('country') === '0' ? fail('Παρακαλούμε διαλέξτε τον λόγο επικοινωνίας.', 'country') : true,
    3: () => !v('sxolia') ? fail('Ξεχάσατε να γράψετε το αίτημά σας.', 'sxolia') : true
  };
  form.addEventListener('click', e => {
    if(e.target.closest('[data-next]') && CHECKS[cur]()){ statusEl.textContent = ''; statusEl.className = 'status'; goStep(cur + 1); stepEls[cur-1].querySelector('input,select,textarea').focus({ preventScroll:true }); }
    if(e.target.closest('[data-prev]')){ goStep(cur - 1, true); }
  });
  form.addEventListener('keydown', e => {
    if(e.key === 'Enter' && e.target.tagName === 'INPUT' && cur < 3){ e.preventDefault(); stepEls[cur-1].querySelector('[data-next]').click(); }
  });
  function flyAway(){ const f = $('#fly'); f.classList.remove('is-flying'); void f.offsetWidth; f.classList.add('is-flying'); }
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if(!CHECKS[1]() || !CHECKS[2]() || !CHECKS[3]()) return;
    statusEl.className = 'status'; statusEl.textContent = 'Αποστολή…';
    try{
      const res = await fetch('submit.php', { method:'POST', body:new FormData(form) });
      if(!res.ok) throw new Error('bad status');
      flyAway();
      statusEl.className = 'status ok';
      statusEl.textContent = 'Το αίτημά σας καταχωρήθηκε. Θα επικοινωνήσουμε μαζί σας το συντομότερο δυνατόν.';
      form.reset(); updateFields(); goStep(1);
    }catch(err){
      const reasonTxt = reason.options[reason.selectedIndex].text, lic = form.licence;
      const body = `Όνομα: ${v('onoma')}\nΤηλέφωνο: ${v('tel')}\nEmail: ${v('email')}\nΛόγος: ${reasonTxt}\nΏρα επικοινωνίας: ${lic.value === '0' ? '-' : lic.options[lic.selectedIndex].text}\nVoucher: ${v('voucher') || '-'}\n\n${v('sxolia')}`;
      flyAway();
      statusEl.className = 'status';
      statusEl.textContent = 'Ανοίγουμε το email σας για να ολοκληρώσετε την αποστολή…';
      setTimeout(() => { location.href = 'mailto:sales@cps-courier.gr?subject=' + encodeURIComponent('Αίτημα – ' + v('onoma')) + '&body=' + encodeURIComponent(body); }, 700);
    }
  });

  /* ---------- Blobs: SVG animation runs only while on screen (saves CPU / battery) ---------- */
  const blobsOn = new Set();
  const syncBlob = svg => svg.pauseAnimations && (blobsOn.has(svg) && awake && !reduce() ? svg.unpauseAnimations() : svg.pauseAnimations());
  const blobIO = new IntersectionObserver(es => es.forEach(e => {
    e.isIntersecting ? blobsOn.add(e.target) : blobsOn.delete(e.target); syncBlob(e.target);
  }));
  $$('svg.ds-blob').forEach(s => { s.pauseAnimations && s.pauseAnimations(); blobIO.observe(s); });
  onWake(() => blobsOn.forEach(syncBlob));
  document.addEventListener('ds:motion', () => $$('svg.ds-blob').forEach(syncBlob));

  /* ---------- Map: load Google only after the visitor asks (no third-party request before that) ---------- */
  $('#mapLoad').addEventListener('click', () => {
    const map = $('#map'), f = document.createElement('iframe');
    f.title = 'Χάρτης: Αρκαδίου Κρήτης 20, Αχαρναί'; f.src = map.dataset.src; f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    map.replaceChildren(f); map.classList.add('is-loaded');
  });

  /* ---------- Open now (Mon–Fri 08:00–19:00, Athens time) ---------- */
  (function(){
    const el = $('#openNow');
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone:'Europe/Athens', weekday:'short', hour:'2-digit', minute:'2-digit', hour12:false }).formatToParts(new Date());
    const get = t => parts.find(p => p.type === t).value;
    const mins = +get('hour') * 60 + +get('minute');
    const open = !['Sat','Sun'].includes(get('weekday')) && mins >= 480 && mins < 1140;
    el.classList.add(open ? 'ds-badge--ok' : 'ds-badge--danger');
    el.textContent = open ? 'Ανοιχτά τώρα' : 'Κλειστά τώρα – στείλτε μας μήνυμα';
  })();

  /* ---------- Command palette (Ctrl/⌘ + K) ---------- */
  const ic = id => `<svg class="ds-i"><use href="#${id}"/></svg>`;
  const go = id => () => DS.goTo(document.getElementById(id));
  const pal = DS.palette([
    { label:'Προφίλ', hint:'Ενότητα', icon:ic('i-user'), keywords:'εταιρεια σχετικα 1998', run:go('profile') },
    { label:'Υπηρεσίες', hint:'Ενότητα', icon:ic('i-box'), keywords:'αυθημερον bulk επαρχια', run:go('services') },
    { label:'Πελάτες', hint:'Ενότητα', icon:ic('i-case'), keywords:'ιδιωτες επιχειρησεις οργανισμοι', run:go('clients') },
    { label:'Κόστος και τιμές', hint:'Ενότητα', icon:ic('i-calc'), keywords:'τιμες τιμοκαταλογος κοστος', run:go('prices') },
    { label:'Υπολογισμός κόστους', hint:'Ενέργεια', icon:ic('i-calc'), keywords:'υπολογιστης κιλα βαρος', run:() => { DS.goTo($('#calc')); setTimeout(() => wNum.focus({ preventScroll:true }), 700); } },
    { label:'Πλήρης τιμοκατάλογος', hint:'Πίνακες τιμών', icon:ic('i-list'), keywords:'τιμοκαταλογος πινακας τιμες', run:() => { setPriceList(true); DS.goTo($('#pricelist')); } },
    { label:'Επικοινωνία', hint:'Ενότητα', icon:ic('i-send'), keywords:'φορμα call me back', run:go('contact') },
    { label:'Χάρτης', hint:'Αρκαδίου Κρήτης 20', icon:ic('i-map'), keywords:'διευθυνση χαρτης αχαρναι', run:() => DS.goTo($('#map')) },
    { label:'Κλήση 210 2388618', hint:'Τηλέφωνο', icon:ic('i-phone'), keywords:'τηλεφωνο καλεσμα', run:() => { location.href = 'tel:+302102388618'; } },
    { label:'Αντιγραφή τηλεφώνου', hint:'210 2388618', icon:ic('i-copy'), keywords:'τηλεφωνο', run:async () => DS.toast(await DS.copy('210 2388618') ? 'Το τηλέφωνο αντιγράφηκε' : 'Η αντιγραφή απέτυχε') },
    { label:'Αντιγραφή email', hint:'sales@cps-courier.gr', icon:ic('i-mail'), keywords:'email mail', run:async () => DS.toast(await DS.copy('sales@cps-courier.gr') ? 'Το email αντιγράφηκε' : 'Η αντιγραφή απέτυχε') },
    { label:'Αντιγραφή διεύθυνσης', hint:'Αχαρναί', icon:ic('i-pin'), keywords:'διευθυνση', run:async () => DS.toast(await DS.copy('Αρκαδίου Κρήτης 20, Αχαρναί, 13671') ? 'Η διεύθυνση αντιγράφηκε' : 'Η αντιγραφή απέτυχε') },
    { label:'Εναλλαγή θέματος', hint:'Φωτεινό / σκούρο', icon:ic('i-moon'), keywords:'theme dark light φωτεινο σκουρο', run:() => DS.toggleTheme() }
  ]);
  $('#openPalette').addEventListener('click', () => pal.open());
})();
