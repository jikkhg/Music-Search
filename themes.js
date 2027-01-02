// ธีมหน้าเล่นเพลง: กดค้างที่ปกเพื่อเปลี่ยน (6 สไตล์แบบเครื่องเล่นมาตรฐาน + liquid glass)
(() => {
  const panel = document.querySelector('#expandedPlayer');
  const wrap = panel.querySelector('.expanded-art-wrap');
  const art = document.querySelector('#expandedArt');
  const themes = [['full', 'สี่เหลี่ยมนิ่ง'], ['vinyl', 'ไวนิลเข้ม'], ['vinyllight', 'ไวนิลอ่อน'], ['spin', 'วงกลมหมุน'], ['circle', 'วงกลมนิ่ง'], ['photo', 'ภาพเต็มจอ'], ['light', 'แสงไฟ'], ['glass', 'Liquid glass']];
  const p = '#expandedPlayer:is([data-art="vinyl"],[data-art="vinyllight"])', g = '#expandedPlayer[data-art="glass"]';
  const css = document.createElement('style');
  css.textContent = `
    #expandedPlayer .expanded-art-wrap{position:relative;-webkit-touch-callout:none;transition:border-radius .4s,scale .3s}
    #expandedPlayer .expanded-art-wrap.holding{scale:.95}
    ${p} .expanded-art-wrap{border-radius:50%;background:repeating-radial-gradient(circle,#111 0 3px,#222 3px 4px)}
    ${p} .expanded-art{position:absolute;inset:18%;width:64%;height:64%;border-radius:50%;animation:discSpin 14s linear infinite paused}
    ${p}.spinning .expanded-art{animation-play-state:running}
    ${p} .expanded-art-wrap::after{content:"";position:absolute;inset:48.5%;border-radius:50%;background:#eee;box-shadow:0 0 0 5px #111}
    @keyframes discSpin{to{rotate:360deg}}
    #expandedPlayer[data-art="vinyllight"] .expanded-art-wrap{background:repeating-radial-gradient(circle,#f4f1ea 0 3px,#d9d5cc 3px 4px)}
    #expandedPlayer:is([data-art="spin"],[data-art="circle"]) :is(.expanded-art-wrap,.expanded-art){border-radius:50%}
    #expandedPlayer[data-art="spin"] .expanded-art{animation:discSpin 18s linear infinite paused}
    #expandedPlayer[data-art="spin"].spinning .expanded-art{animation-play-state:running}
    #expandedPlayer[data-art="photo"]::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(#0000 35%,#000d),var(--cover) center/cover}
    #expandedPlayer[data-art="photo"] .expanded-art-wrap{box-shadow:none}
    #expandedPlayer[data-art="photo"] .expanded-art{opacity:0}
    #expandedPlayer[data-art="light"]::before{content:"";position:absolute;inset:-30%;z-index:-1;background:radial-gradient(circle at 25% 30%,#ff2d7a,transparent 40%),radial-gradient(circle at 75% 35%,#2de2ff,transparent 40%),radial-gradient(circle at 50% 75%,#8b5cff,transparent 45%),#08060f;animation:lights 6s ease-in-out infinite alternate paused}
    #expandedPlayer[data-art="light"].spinning::before{animation-play-state:running}
    @keyframes lights{50%{filter:hue-rotate(90deg) brightness(1.3);transform:rotate(25deg) scale(1.1)}to{filter:hue-rotate(200deg);transform:rotate(-20deg)}}
    ${g}::before{content:"";position:absolute;inset:-60px;z-index:-1;background:var(--cover) center/cover;filter:blur(45px) saturate(180%) brightness(.75)}
    ${g} .expanded-art-wrap{border-radius:36px;padding:12px;background:linear-gradient(145deg,#ffffff55,#ffffff10 50%,#ffffff30);box-shadow:inset 1px 1.5px 0 #ffffff99,0 30px 60px #0007}
    ${g} .expanded-art{border-radius:26px}
    ${g} .expanded-info{padding:20px;border-radius:32px;background:#ffffff1c;border:1px solid #ffffff40;box-shadow:inset 0 1px #ffffff80,0 20px 45px #0005;backdrop-filter:blur(24px) saturate(180%);-webkit-backdrop-filter:blur(24px) saturate(180%)}
    #themeSheet{width:min(440px,calc(100% - 20px));margin:auto auto 12px;padding:18px;border:1px solid #ffffff30;border-radius:28px;background:#1c1c1ee6;color:#fff;backdrop-filter:blur(30px);font:inherit;text-align:center}
    #themeSheet::backdrop{background:#0006}
    #themeSheet div{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:14px}
    #themeSheet button{padding:10px 4px;border:2px solid transparent;border-radius:18px;background:#ffffff14;color:inherit;font:inherit;font-size:.82rem;cursor:pointer}
    #themeSheet button[aria-pressed="true"]{border-color:#fff}
    #themeSheet i{display:block;width:54px;height:54px;margin:0 auto 8px;border-radius:12px;background:var(--cover) center/cover,#555}
    #themeSheet :is([data-theme="spin"],[data-theme="circle"]) i{border-radius:50%}
    #themeSheet [data-theme="vinyllight"] i{border-radius:50%;box-shadow:inset 0 0 0 10px #e8e4da}
    #themeSheet [data-theme="light"] i{background:conic-gradient(#ff2d7a,#2de2ff,#8b5cff,#ff2d7a)}
    #themeSheet [data-theme="vinyl"] i{border-radius:50%;box-shadow:inset 0 0 0 12px #111}
    #themeSheet [data-theme="glass"] i{border:5px solid #ffffff55;border-radius:20px}
    @media(prefers-reduced-motion:no-preference){#themeSheet[open]{animation:sheetUp .35s cubic-bezier(.22,1,.36,1)}@keyframes sheetUp{from{opacity:0;translate:0 60px}}}
    @media(prefers-reduced-motion:reduce){#expandedPlayer .expanded-art,#expandedPlayer::before{animation:none!important}}`;
  document.head.append(css);

  const sheet = document.createElement('dialog');
  sheet.id = 'themeSheet';
  sheet.innerHTML = '<span class="wheel-label">ธีม</span><div class="wheel">' + themes.map(([id, name]) => `<button type="button" data-theme="${id}">${name}</button>`).join('') + '</div><span class="wheel-arrow" aria-hidden="true">←</span>';
  document.body.append(sheet);
  function apply(id) {
    panel.dataset.art = id;
    const lyricsBox = document.querySelector('#lyrics');
    if (lyricsBox) lyricsBox.dataset.art = id;
    for (const b of sheet.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.theme === id);
    try { localStorage.setItem('artTheme', id); } catch {}
  }
  let saved;
  try { saved = localStorage.getItem('artTheme'); } catch {}
  apply(themes.some(t => t[0] === saved) ? saved : 'full');
  // ล้อเลื่อน: รายการที่อยู่ตรงแถบกลางคือธีมที่ใช้อยู่
  const wheel = sheet.querySelector('.wheel');
  const items = [...wheel.children];
  const step = () => items[0].offsetHeight;
  wheel.addEventListener('scroll', () => {
    const b = items[Math.round(wheel.scrollTop / step())];
    if (sheet.open && b && b.dataset.theme !== panel.dataset.art) { apply(b.dataset.theme); navigator.vibrate?.(5); }
  }, { passive: true });
  sheet.onclick = e => {
    const b = e.target.closest('.wheel button');
    if (b && b.dataset.theme !== panel.dataset.art) return wheel.scrollTo({ top: items.indexOf(b) * step(), behavior: 'smooth' });
    if (!b && e.target !== sheet) return;
    sheet.classList.add('folding'); // หุบเหลือตัวที่เลือกก่อนปิด
    setTimeout(() => { sheet.close(); sheet.classList.remove('folding'); }, 280);
  };
  const open = anchor => {
    if (sheet.open) return;
    sheet.showModal();
    // วางรายการตรงกลางให้ตรงกับปุ่ม ◐ และไม่ให้ล้นจอ
    const r = (anchor?.getBoundingClientRect ? anchor : button).getBoundingClientRect(), w = sheet.offsetWidth, h = sheet.offsetHeight;
    sheet.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.right - w))}px`;
    sheet.style.top = `${Math.max(8, Math.min(innerHeight - h - 8, r.top + r.height / 2 - h / 2))}px`;
    wheel.scrollTop = items.findIndex(b => b.dataset.theme === panel.dataset.art) * step();
  };

  // กดค้าง 0.5 วินาที (ถ้าลากเกิน 10px ถือว่าปัดปิดหน้าตามเดิม)
  let timer, x, y;
  const stop = () => { clearTimeout(timer); wrap.classList.remove('holding'); };
  wrap.addEventListener('pointerdown', e => {
    if (e.button) return;
    x = e.clientX; y = e.clientY;
    wrap.classList.add('holding');
    timer = setTimeout(() => {
      wrap.dispatchEvent(new PointerEvent('pointercancel'));
      navigator.vibrate?.(15);
      open();
    }, 500);
  });
  wrap.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 10) stop(); });
  for (const type of ['pointerup', 'pointercancel']) wrap.addEventListener(type, stop);
  wrap.addEventListener('contextmenu', e => e.preventDefault());

  // ปุ่มเปลี่ยนธีม สำหรับคนที่ไม่รู้ว่าต้องกดค้าง
  const button = Object.assign(document.createElement('button'), { type: 'button', className: 'expanded-star', title: 'เปลี่ยนธีม', ariaLabel: 'เปลี่ยนธีม', textContent: '◐', onclick: open });
  panel.querySelector('.expanded-head').append(button);

  // ปุ่มเลือกธีมในหน้าเนื้อเพลง
  const lyricsTheme = Object.assign(document.createElement('button'), { type: 'button', title: 'เปลี่ยนธีม', ariaLabel: 'เปลี่ยนธีม', textContent: '◐' });
  lyricsTheme.onclick = () => open(lyricsTheme);
  document.querySelector('#lyrics header')?.append(lyricsTheme);

  const cover = () => document.documentElement.style.setProperty('--cover', art.getAttribute('src') ? `url("${art.src}")` : 'none');
  new MutationObserver(cover).observe(art, { attributes: true, attributeFilter: ['src'] });
  cover();
  setInterval(() => { if (!panel.hidden) panel.classList.toggle('spinning', ytPlayer?.getPlayerState?.() === 1); }, 300);
})();
