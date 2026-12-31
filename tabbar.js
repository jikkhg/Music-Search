(() => {
  const nav = document.querySelector('.mobile-nav');
  const search = nav.querySelector('[data-view="browse"]');
  const tabs = [...nav.querySelectorAll('button')].filter(tab => tab !== search);
  // ปุ่มค้นหา: เปิดหน้าค้นหาแล้วพร้อมพิมพ์ทันที
  window.addEventListener('click', e => { if (search.contains(e.target)) document.querySelector('#query').focus(); });
  const lens = document.createElement('span');
  lens.className = 'tab-lens';
  nav.append(lens);
  // สำเนาแท็บในเลนส์ ใช้ขยายภาพใต้กระจกตอนลาก (ได้ทุกเบราว์เซอร์)
  const copy = document.createElement('span');
  copy.className = 'lens-copy';
  copy.setAttribute('aria-hidden', 'true');
  const ghosts = tabs.map(tab => {
    const ghost = document.createElement('span');
    ghost.innerHTML = tab.innerHTML;
    copy.append(ghost);
    return ghost;
  });
  lens.append(copy);
  function magnify(x, w) {
    ghosts.forEach((ghost, i) => Object.assign(ghost.style, { left: tabs[i].offsetLeft + 'px', top: tabs[i].offsetTop - 4 + 'px', width: tabs[i].offsetWidth + 'px', height: tabs[i].offsetHeight + 'px' }));
    copy.style.translate = -x + 'px';
    copy.style.transformOrigin = `${x + w / 2}px 50%`;
  }
  let startX = null, dragging = false, skipClick = false;

  function place() {
    const on = tabs.find(tab => tab.classList.contains('on'));
    lens.style.opacity = on ? 1 : 0;
    if (!on || dragging) return;
    lens.style.width = on.offsetWidth + 'px';
    lens.style.translate = on.offsetLeft + 'px';
  }
  new MutationObserver(place).observe(nav, { subtree: true, attributeFilter: ['class'] });
  new ResizeObserver(place).observe(nav);

  // กดค้างแล้วลากเลนส์ไปยังแท็บที่ต้องการ
  nav.addEventListener('pointerdown', e => { startX = search.contains(e.target) ? null : e.clientX; });
  nav.addEventListener('pointermove', e => {
    if (startX === null || (!dragging && Math.abs(e.clientX - startX) < 8)) return;
    if (!dragging) { dragging = true; nav.setPointerCapture(e.pointerId); nav.classList.add('dragging'); }
    const box = nav.getBoundingClientRect();
    const w = tabs[0].offsetWidth;
    lens.style.opacity = 1;
    lens.style.width = w + 'px';
    const x = Math.min(tabs.at(-1).offsetLeft, Math.max(4, e.clientX - box.left - w / 2));
    lens.style.translate = x + 'px';
    magnify(x, w);
  });
  function end(e) {
    startX = null;
    if (!dragging) return;
    dragging = false;
    nav.classList.remove('dragging');
    if (e.type === 'pointerup') {
      const middle = tab => { const r = tab.getBoundingClientRect(); return Math.abs(e.clientX - (r.left + r.right) / 2); };
      tabs.reduce((a, b) => middle(a) < middle(b) ? a : b).click();
      skipClick = true;
      setTimeout(() => { skipClick = false; }, 50);
    }
    place();
  }
  nav.addEventListener('pointerup', end);
  nav.addEventListener('pointercancel', end);
  // กันคลิกซ้ำที่เบราว์เซอร์ส่งตามหลังการลาก
  window.addEventListener('click', e => { if (skipClick && e.isTrusted && nav.contains(e.target)) e.stopPropagation(); }, true);
  place();
})();
