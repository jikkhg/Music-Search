(() => {
  const body = document.body, results = document.querySelector('#results');
  body.classList.add('ui2');
  const store = { get: () => { try { return localStorage.getItem('music-name'); } catch { return null; } }, set: v => { try { localStorage.setItem('music-name', v); } catch {} } };
  const make = (tag, cls, html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });
  const press = selector => document.querySelector(selector)?.click();
  const go = name => press(`.tabs [data-view="${name}"]`);

  // รูปไอคอนแทนตัวอักษรสัญลักษณ์
  const art = {
    '☺': '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',
    '☰': '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 18h4"/>',
    '♫': '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    '⛶': '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
    '▥': '<path d="M5 20V11M12 20V4M19 20v-6"/>',
    '☻': '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c1-4 3-6 7-6s6 2 7 6M16 5a3 3 0 0 1 0 6M18 14c2 1 3 3 4 6"/>',
    '▶': '<path d="M8 5v14l11-7z"/>',
    '↺': '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    '♡': '<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/>',
    '◉': '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="12" cy="12" r="3"/>',
    '≡': '<path d="M4 6h12M4 12h12M4 18h8M20 8v10"/>',
    '♪': '<circle cx="9" cy="17" r="3"/><path d="M12 17V4l6 3"/>',
    '▦': '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>',
    '◎': '<circle cx="12" cy="12" r="2"/><path d="M8 8a6 6 0 0 0 0 8M16 8a6 6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>'
  };
  const picture = icon => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art[icon]}</svg>`;

  function page(title, cls, rows) {
    const heading = Object.assign(make('h1', 'page-title'), { textContent: title });
    const list = make('ul', cls);
    for (const [icon, label, run, note, color] of rows) {
      const button = make('button', '', `<span ${color ? `class="ui2-icon" style="background:${color}"` : ''}>${picture(icon)}</span><span>${label}${note ? `<small>${note}</small>` : ''}</span>`);
      button.type = 'button';
      button.onclick = run;
      list.append(make('li', ''));
      list.lastChild.append(button);
    }
    results.replaceChildren(heading, list);
  }
  const pages = {
    library: () => page(store.get() ? `คลังของ ${store.get()}` : 'คลังเพลง', 'ui2-list', [
      ['▶', 'กำลังเล่น', () => queue[current] ? openExpanded() : toast('ยังไม่ได้เล่นเพลง')],
      ['↺', 'เล่นล่าสุด', () => go('recent')], ['♡', 'เพลงโปรด', () => go('favs')],
      ['◉', 'อัลบั้ม', () => go('albums')], ['≡', 'เพลย์ลิสต์', () => go('lists')],
      ['☺', 'ศิลปิน', () => go('artists')], ['♪', 'เพลง', () => go('songs')],
      ['▦', 'มาแรง', () => go('new')], ['◎', 'วิทยุ', () => go('radio')]]),
    settings: () => page('ตั้งค่า', 'ui2-cards', [
      ['☺', 'บัญชี', () => press('#account'), 'เข้าสู่ระบบและจัดการบัญชี', '#0a84ff'],
      ['☰', 'หน้าตาแอป', () => press('#customize'), 'ปรับแต่งแถบข้าง', '#ff9f0a'],
      ['♫', 'นำเข้าเพลย์ลิสต์', () => importPlaylist(), 'เพิ่มเพลย์ลิสต์เข้าคลัง', '#ff375f'],
      ['⛶', 'โหมดเต็มจอ', () => toggleFullscreen(), fullscreenOn() ? 'เปิดอยู่ แตะเพื่อปิด' : 'ปิดอยู่ แตะเพื่อเปิด', '#5856d6'],
      ['▥', 'สรุปการฟัง', () => go('replay'), 'ดูเพลงที่ฟังบ่อย', '#30b95a'],
      ['☻', 'ปาร์ตี้', () => press('#partyLauncher'), 'ฟังเพลงพร้อมเพื่อน', '#af52de']])
  };
  window.addEventListener('click', e => {
    const name = e.target.closest?.('.mobile-nav [data-view]')?.dataset.view;
    if (e.target.closest?.('.mobile-nav')) morph(false);
    if (!pages[name]) return;
    e.stopPropagation();
    setActiveView(name);
    view++;
    results.dataset.view = name;
    pages[name]();
    scrollTo(0, 0);
  }, true);

  // เมนูโปรไฟล์
  const avatar = make('button', 'ui2-avatar', '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7z"/></svg>');
  avatar.type = 'button';
  avatar.ariaLabel = 'เมนูโปรไฟล์';
  const menu = make('div', 'ui2-menu');
  menu.hidden = true;
  for (const [label, run] of [['☺ เข้าสู่ระบบ', () => press('#account')], ['↻ รีเฟรช', () => location.reload()], ['♫ นำเข้าเพลย์ลิสต์', () => importPlaylist()]]) {
    const button = Object.assign(make('button', ''), { type: 'button', textContent: label, onclick: () => { menu.hidden = true; run(); } });
    menu.append(button);
  }
  avatar.onclick = () => { menu.hidden = false; };
  document.addEventListener('pointerdown', e => { if (!menu.contains(e.target)) menu.hidden = true; });

  const idle = Object.assign(make('button', 'ui2-idle'), { type: 'button', textContent: 'ยังไม่ได้เล่นเพลง', onclick: () => press('.mobile-nav [data-view="browse"]') });
  body.append(avatar, menu, idle);

  // แถบล่างยุบและกางแบบลื่น: ปุ่มไถลไปตำแหน่งใหม่แทนการกระโดด
  let last = 0, timer;
  function morph(compact) {
    if (body.classList.contains('compact') === compact) return;
    const buttons = [...document.querySelectorAll('.mobile-nav button')];
    const before = buttons.map(b => b.getBoundingClientRect().left);
    body.classList.add('morphing');
    body.classList.toggle('compact', compact);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) buttons.forEach((b, i) => {
      const dx = before[i] - b.getBoundingClientRect().left;
      if (dx) b.animate([{ translate: `${dx}px 0` }, { translate: '0px 0' }], { duration: 480, easing: 'cubic-bezier(.3,1.35,.5,1)' });
    });
    clearTimeout(timer);
    timer = setTimeout(() => body.classList.remove('morphing'), 550);
  }
  addEventListener('scroll', () => {
    const y = scrollY;
    // ต้องเลื่อนเกินระยะหนึ่งก่อน แถบจะได้ไม่สลับไปมาถี่ ๆ
    if (Math.abs(y - last) < 24) return;
    morph(y > last && y > 80);
    last = y;
  }, { passive: true });

  // หน้าต้อนรับครั้งแรก
  if (store.get() === null) {
    const welcome = make('form', 'ui2-welcome', '<button type="button" class="skip">ข้าม</button><h1>Music<br>Search</h1><input placeholder="ใส่ชื่อของคุณ" aria-label="ชื่อของคุณ" maxlength="30"><p>ชื่อนี้เก็บไว้ในเครื่องของคุณเท่านั้น</p><button class="start">เริ่มใช้งาน</button>');
    const done = name => { store.set(name); welcome.remove(); };
    welcome.onsubmit = e => { e.preventDefault(); done(welcome.querySelector('input').value.trim()); };
    welcome.querySelector('.skip').onclick = () => done('');
    body.append(welcome);
  }
})();

// แอนิเมชันหลักของแอป: ปุ่มพองเด้ง แล้วยืดเป็นหยดน้ำกลายเป็นเมนู ตอนปิดไหลกลับเข้าปุ่ม
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const pressable = 'button, [role="button"], .chip, .btn';
  const popups = '.ui2-menu, #menu, dialog, #suggest, #toast, #queuePanel, #lyrics';
  const opened = new WeakMap();
  let origin = null;

  function bounce(el) {
    if (still.matches || el.disabled) return;
    const big = el.offsetWidth > 120;
    const s = (n, offset) => ({ scale: String(n), filter: n > 1 ? 'brightness(1.12)' : 'brightness(1)', offset });
    el.animate(big ? [s(1, 0), s(1.07, .35), s(.98, .65), s(1, 1)] : [s(1, 0), s(1.35, .35), s(.9, .65), s(1.06, .82), s(1, 1)],
      { duration: 560, easing: 'ease-out' });
  }

  window.addEventListener('click', e => {
    const el = e.target.closest?.(pressable);
    // รูปปกไม่เด้ง
    if (!el || el.matches('#miniCover, .music-card, .station-card, .card')) return;
    origin = { rect: el.getBoundingClientRect(), time: Date.now() };
    bounce(el);
  }, true);

  // รูปทรงของปุ่ม เมื่อเทียบกับแผงเมนู
  function shapes(from, to) {
    const dx = from.left + from.width / 2 - to.left - to.width / 2;
    const dy = from.top + from.height / 2 - to.top - to.height / 2;
    const sx = from.width / to.width, sy = from.height / to.height;
    const step = (t, x, y, blur, radius, offset, opacity = 1) => ({ translate: `${dx * t}px ${dy * t}px`, scale: `${x} ${y}`, filter: `blur(${blur}px)`, borderRadius: radius, opacity, offset });
    return [step(1, sx, sy, 6, '50%', 0, .6), step(.7, Math.max(sx, .3), Math.max(sy, .45), 9, '45%', .3),
      step(0, 1.05, 1.04, 2, '30px', .75), step(0, 1, 1, 0, '26px', 1)];
  }

  // หยดน้ำแบบหลอมติดกันจริง (metaball): เบลอสองก้อนแล้วเพิ่มคอนทราสต์ช่องโปร่งใส
  function droplet(from, to, closing) {
    const pad = 40, left = Math.min(from.left, to.left) - pad, top = Math.min(from.top, to.top) - pad;
    const layer = document.createElement('div');
    layer.style.cssText = `position:fixed;z-index:39;pointer-events:none;left:${left}px;top:${top}px;width:${Math.max(from.right, to.right) - left + pad}px;height:${Math.max(from.bottom, to.bottom) - top + pad}px;filter:url(#lg-goo);opacity:.85`;
    const blob = r => {
      const el = layer.appendChild(document.createElement('span'));
      el.style.cssText = `position:absolute;border-radius:999px;background:Canvas;left:${r.left - left}px;top:${r.top - top}px;width:${r.width}px;height:${r.height}px`;
      return el;
    };
    blob(from);
    const moving = blob(from);
    document.body.append(layer);
    const end = { left: `${to.left - left + to.width * .2}px`, top: `${to.top - top + to.height * .2}px`, width: `${to.width * .6}px`, height: `${to.height * .6}px` };
    const start = { left: moving.style.left, top: moving.style.top, width: moving.style.width, height: moving.style.height };
    const options = { duration: 320, easing: 'ease-in-out', direction: closing ? 'reverse' : 'normal', fill: 'both' };
    moving.animate([start, end], options);
    layer.animate([{ opacity: .85 }, { opacity: .85, offset: .6 }, { opacity: 0 }], { duration: 340, fill: 'both' }).onfinish = () => layer.remove();
  }

  function emerge(el) {
    const to = el.getBoundingClientRect();
    const recent = origin && Date.now() - origin.time < 1500;
    const from = recent ? origin.rect : new DOMRect(to.left + to.width / 2 - 22, to.top + to.height / 2 - 22, 44, 44);
    opened.set(el, { from, to });
    if (still.matches || !to.width) return;
    el.animate(shapes(from, to), { duration: 520, easing: 'cubic-bezier(.3,.9,.4,1)' });
    if (recent && from.width < 90) droplet(from, to);
  }

  function retract(el) {
    const saved = opened.get(el);
    if (still.matches || !saved?.to.width || !el.matches('.ui2-menu, #menu')) return;
    const ghost = el.cloneNode(true);
    ghost.removeAttribute('id');
    ghost.hidden = false;
    ghost.style.pointerEvents = 'none';
    document.body.append(ghost);
    ghost.animate(shapes(saved.from, saved.to), { duration: 380, direction: 'reverse', easing: 'ease-in', fill: 'both' }).onfinish = () => ghost.remove();
    if (saved.from.width < 90) droplet(saved.from, saved.to, true);
  }

  new MutationObserver(records => {
    for (const { target, attributeName, oldValue } of records) {
      if (!target.matches(popups)) continue;
      const dialog = attributeName === 'open';
      if (dialog ? oldValue === null && target.open : oldValue !== null && !target.hidden) emerge(target);
      else if (!dialog && oldValue === null && target.hidden) retract(target);
    }
  }).observe(document.body, { subtree: true, attributeFilter: ['hidden', 'open'], attributeOldValue: true });
})();

// หน้าเล่นเพลง: สไลด์ขยายจากรูปปกเล็กไปใหญ่ โดยข้างหลังเบลอ (แทน zoom เดิมใน library.js)
(() => {
  const panel = document.querySelector('#expandedPlayer');
  const veil = Object.assign(document.createElement('div'), { className: 'ui2-veil' });
  document.body.append(veil);
  zoom = closing => {
    stopZoom();
    veil.classList.toggle('show', !closing);
    if (still()) return;
    const from = document.querySelector('#miniCover').getBoundingClientRect(), box = panel.getBoundingClientRect();
    if (!from.width || !box.width) return;
    const origin = `${from.left + from.width / 2 - box.left}px ${from.top + from.height / 2 - box.top}px`;
    const small = { transformOrigin: origin, scale: String(Math.max(.08, from.width / box.width)), opacity: 0 };
    const full = { transformOrigin: origin, scale: '1', opacity: 1 };
    zooms.push(panel.animate(closing ? [full, small] : [small, full],
      { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)', fill: closing ? 'forwards' : 'none' }));
  };
  new MutationObserver(() => { if (panel.hidden || panel.classList.contains('closing')) veil.classList.remove('show'); })
    .observe(panel, { attributes: true, attributeFilter: ['hidden', 'class'] });
})();

// Liquid glass: หักเหภาพที่ขอบ ไฮไลต์ตามนิ้ว และแผงยืดตามแรงลาก
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.position = 'fixed';
  svg.innerHTML = '<filter id="lg-goo" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="10"/><feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 22 -10"/></filter>';
  document.body.append(svg);
  // หักเหจริงใช้ได้เฉพาะเบราว์เซอร์ตระกูล Chrome ที่เหลือจะเป็นกระจกเบลอธรรมดา
  const chromium = !!window.chrome;
  let count = 0;

  function map(w, h, r) {
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = canvas.getContext('2d'), img = g.createImageData(w, h), bezel = Math.min(24, h / 2);
    r = Math.min(r, w / 2, h / 2);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = x - Math.max(r, Math.min(w - r, x)), dy = y - Math.max(r, Math.min(h - r, y));
      const len = Math.hypot(dx, dy);
      let nx = 0, ny = 0, d;
      if (len) { d = r - len; nx = dx / len; ny = dy / len; }
      else {
        d = Math.min(x, w - x, y, h - y);
        if (d === x) nx = -1; else if (d === w - x) nx = 1; else if (d === y) ny = -1; else ny = 1;
      }
      const k = Math.max(0, 1 - Math.max(0, d) / bezel) ** 2 * 127, i = (y * w + x) * 4;
      img.data.set([128 - nx * k, 128 - ny * k, 128, 255], i);
    }
    g.putImageData(img, 0, 0);
    return canvas.toDataURL();
  }

  // host = ปุ่มหรือแผง, variable ส่งค่าให้ CSS ใช้
  function glass(host, size) {
    if (!chromium) return;
    const id = 'lg' + count++;
    const filter = document.createElementNS(NS, 'filter');
    filter.id = id;
    filter.setAttribute('color-interpolation-filters', 'sRGB');
    filter.setAttribute('filterUnits', 'userSpaceOnUse');
    svg.append(filter);
    let last = '';
    const update = () => {
      const [w, h, r] = size();
      if (w < 10 || h < 10 || last === `${w}x${h}`) return;
      last = `${w}x${h}`;
      for (const [k, v] of Object.entries({ x: 0, y: 0, width: w, height: h })) filter.setAttribute(k, v);
      filter.innerHTML = `<feImage href="${map(w, h, r)}" x="0" y="0" width="${w}" height="${h}" result="m"/><feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="b"/><feDisplacementMap in="b" in2="m" scale="44" xChannelSelector="R" yChannelSelector="G"/><feColorMatrix type="saturate" values="1.6"/>`;
      host.style.setProperty('--lg', `url(#${id})`);
    };
    let wait;
    new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(update, 200); }).observe(host);
    update();
  }
  const own = el => () => [el.offsetWidth, el.offsetHeight, parseFloat(getComputedStyle(el).borderRadius) > 100 ? el.offsetHeight / 2 : parseFloat(getComputedStyle(el).borderRadius) || 0];
  for (const selector of ['.ui2-avatar', '.ui2-menu', '#menu', '#player', '.ui2-idle', '.mobile-nav [data-view="browse"]']) {
    const el = document.querySelector(selector);
    if (el) glass(el, own(el));
  }
  const nav = document.querySelector('.mobile-nav');
  glass(nav, () => [nav.offsetWidth - (document.body.classList.contains('compact') ? nav.offsetWidth - 62 : 72), nav.offsetHeight, nav.offsetHeight / 2]);

  for (const menu of document.querySelectorAll('.ui2-menu, #menu')) {
    let start = null, hot = null;
    const pick = e => {
      const found = document.elementFromPoint(e.clientX, e.clientY)?.closest('button');
      hot?.classList.remove('lg-hot');
      hot = menu.contains(found) ? found : null;
      hot?.classList.add('lg-hot');
    };
    menu.addEventListener('pointerdown', e => { start = { y: e.clientY, x: e.clientX }; pick(e); start.item = hot; menu.setPointerCapture?.(e.pointerId); });
    menu.addEventListener('pointermove', e => {
      if (!start) return;
      pick(e);
      const dx = (e.clientX - start.x) / 12, dy = (e.clientY - start.y) / 12;
      menu.style.translate = `${dx}px ${dy}px`;
      menu.style.scale = `${1 - Math.min(Math.abs(dy), 16) / 400} ${1 + Math.min(Math.abs(dy), 16) / 200}`;
    });
    const end = e => {
      if (!start) return;
      const item = e.type === 'pointerup' ? hot : null;
      start = null;
      menu.animate([{ translate: menu.style.translate || '0px', scale: menu.style.scale || '1' }, { translate: '0px', scale: '1' }], { duration: 420, easing: 'cubic-bezier(.3,2,.5,1)' });
      menu.style.translate = menu.style.scale = '';
      hot?.classList.remove('lg-hot');
      // จับพอยน์เตอร์ไว้ที่แผง จึงต้องสั่งกดรายการเอง
      item?.click();
    };
    menu.addEventListener('pointerup', end);
    menu.addEventListener('pointercancel', end);
  }
})();

// ปุ่มกลมลากได้แบบเยลลี่: พอง ตามนิ้ว ยืดตามทิศ แล้วเด้งกลับที่เดิม
(() => {
  // ปุ่มในหน้าเล่นเพลงมีเอฟเฟกต์นี้อยู่แล้ว จึงไม่ใส่ซ้ำ
  const targets = '.ui2-avatar, .mobile-nav button[data-view="browse"], #player .ic, .lyrics header button, #queueClose';
  const css = document.createElement('style');
  css.textContent = `:is(${targets}) { touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }`;
  document.head.append(css);
  let el = null, x = 0, y = 0, clicked = false, blocked = null;
  const set = (name, value) => el.style.setProperty(name, value, 'important');
  addEventListener('pointerdown', e => {
    const found = e.target.closest?.(targets);
    if (!found || e.button) return;
    el = found; x = e.clientX; y = e.clientY; clicked = false;
    el.setPointerCapture?.(e.pointerId);
    set('scale', '1.25');
    set('filter', 'brightness(1.12)');
  }, true);
  addEventListener('click', e => {
    // ลากออกไปไกลแล้วปล่อย ไม่นับเป็นการกด
    if (blocked?.contains(e.target)) { e.stopImmediatePropagation(); e.preventDefault(); return; }
    if (el && el.contains(e.target)) clicked = true;
  }, true);
  addEventListener('pointermove', e => {
    if (!el) return;
    const dx = e.clientX - x, dy = e.clientY - y;
    // ยิ่งลากไกลยิ่งหน่วง ปุ่มจะไม่หลุดจากที่
    set('translate', `${Math.tanh(dx / 90) * 34}px ${Math.tanh(dy / 90) * 34}px`);
    const sx = Math.min(Math.abs(dx) / 500, .2), sy = Math.min(Math.abs(dy) / 500, .2);
    set('scale', `${1.25 + sx - sy / 2} ${1.25 + sy - sx / 2}`);
  });
  const release = e => {
    if (!el) return;
    const target = el, from = { translate: el.style.translate || '0px', scale: el.style.scale || '1' };
    for (const name of ['translate', 'scale', 'filter']) el.style.removeProperty(name);
    target.animate([from, { translate: '0px', scale: '1' }], { duration: 520, easing: 'cubic-bezier(.3,2,.5,1)' });
    const near = e.type === 'pointerup' && Math.hypot(e.clientX - x, e.clientY - y) < 70;
    blocked = near ? null : target;
    // ลากนิดเดียวแล้วปล่อยยังนับว่ากด
    setTimeout(() => { blocked = null; if (near && !clicked) target.click(); if (el === target) el = null; }, 40);
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
})();

// โหมดเต็มจอแบบค้างไว้ ใช้ได้ทั้งมือถือและคอม
function fullscreenOn() { try { return localStorage.getItem('music-fullscreen') === '1'; } catch { return false; } }
function enterFullscreen() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
}
function toggleFullscreen() {
  if (!document.documentElement.requestFullscreen) return toast('เครื่องนี้เปิดเต็มจอจากเว็บไม่ได้ ให้กดแชร์ แล้วเลือก “เพิ่มไปยังหน้าจอโฮม”');
  const on = !fullscreenOn();
  try { localStorage.setItem('music-fullscreen', on ? '1' : '0'); } catch {}
  if (on) enterFullscreen();
  else if (document.fullscreenElement) document.exitFullscreen();
  toast(on ? 'เปิดโหมดเต็มจอแล้ว' : 'ปิดโหมดเต็มจอแล้ว');
  labelFullscreen();
  const note = [...document.querySelectorAll('.ui2-cards button')].find(b => b.textContent.includes('โหมดเต็มจอ'))?.querySelector('small');
  if (note) note.textContent = on ? 'เปิดอยู่ แตะเพื่อปิด' : 'ปิดอยู่ แตะเพื่อเปิด';
}
function labelFullscreen() {
  const button = document.querySelector('#ui2Full');
  if (button) button.textContent = fullscreenOn() ? 'ออกจากเต็มจอ' : 'โหมดเต็มจอ';
}
(() => {
  // ปุ่มในแถบข้างสำหรับคอมและแท็บเล็ต
  const button = Object.assign(document.createElement('button'), { type: 'button', id: 'ui2Full', onclick: toggleFullscreen });
  document.querySelector('#account')?.before(button);
  labelFullscreen();
  // เบราว์เซอร์ให้เข้าเต็มจอได้หลังผู้ใช้แตะเท่านั้น เปิดเว็บใหม่จึงกลับเข้าตอนแตะครั้งแรก
  addEventListener('click', e => {
    if (fullscreenOn() && !e.target.closest?.('.ui2-cards button, #ui2Full')) enterFullscreen();
  }, true);
})();
