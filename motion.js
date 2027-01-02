(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const results = document.querySelector('#results');
  const items = '.page-title, .hero, .artist-hero, .song, .card, .music-card, .station-card, .section-heading, .state';

  // ของที่เพิ่งวาดใหม่จะไหลเข้ามาทีละชิ้น
  new MutationObserver(records => {
    if (still.matches) return;
    let i = 0;
    for (const { addedNodes } of records) for (const node of addedNodes) {
      if (node.nodeType !== 1) continue;
      for (const el of [node, ...node.querySelectorAll('*')]) {
        if (!el.matches(items)) continue;
        el.style.setProperty('--m', Math.min(i++, 14));
        el.classList.add('m-in');
        el.addEventListener('animationend', function done(e) {
          if (e.target !== el) return;
          el.classList.remove('m-in');
          el.removeEventListener('animationend', done);
        });
      }
    }
  }).observe(results, { childList: true, subtree: true });

  // ปุ่มเด้งเหมือนสปริงตอนกด
  document.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button || still.matches || button.matches('.track, .song *') || !button.querySelector('svg')) return; // เด้งเฉพาะไอคอน แถวเพลงไม่ต้องเด้ง
    button.querySelector('svg').animate(
      { scale: ['1', '.7', '1.22', '.94', '1'] },
      { duration: 500, easing: 'ease-out' });
  }, true);

  // ปกเพลงเปลี่ยนแบบซูมและเบลอเข้า
  for (const img of document.querySelectorAll('#miniCoverImage, #expandedArt')) {
    img.addEventListener('load', () => {
      if (!still.matches) img.animate(
        [{ opacity: 0, scale: '.8', filter: 'blur(14px)' }, { opacity: 1, scale: '1', filter: 'blur(0)' }],
        { duration: 650, easing: 'cubic-bezier(.22,1,.36,1)' });
    });
  }
})();
// ขีดจับ ___ บนสุดของหน้าเล่นเพลง: ลากลงเพื่อปิด (เมาส์และนิ้ว)
(() => {
  const panel = document.querySelector('#expandedPlayer');
  if (!panel) return;
  const grab = document.createElement('button');
  grab.type = 'button';
  grab.className = 'sheet-grab';
  grab.ariaLabel = 'ปิด (กดหรือลากลง)';
  panel.append(grab);
  const css = document.createElement('style');
  css.textContent = `
    html body #expandedPlayer .sheet-grab { position: absolute; z-index: 5; top: calc(8px + env(safe-area-inset-top, 0px)); left: 50%; translate: -50% 0; width: 120px; height: 34px; padding: 0; border: 0; background: none; box-shadow: none; cursor: grab; touch-action: none; }
    .sheet-grab::after { content: ""; display: block; width: 56px; height: 5px; margin: auto; border-radius: 9px; background: #fff9; }
    #expandedPlayer .expanded-art-wrap { touch-action: none; user-select: none; cursor: grab; }
    #expandedPlayer .expanded-art-wrap img { -webkit-user-drag: none; }`;
  document.head.append(css);
  // แตะหรือคลิกขีดด้านบน (ไม่ได้ลาก) ก็ปิดได้
  let downAt = 0;
  grab.addEventListener('pointerdown', e => { downAt = e.clientY; });
  grab.addEventListener('click', e => { if (!e.detail || Math.abs(e.clientY - downAt) < 6) closeExpanded(); });

  for (const handle of [grab, panel.querySelector('.expanded-art-wrap')]) {
    let start = null, moved = 0;
    handle.addEventListener('dragstart', e => e.preventDefault());
    handle.addEventListener('pointerdown', e => {
      if (e.button) return;
      start = e.clientY;
      moved = 0;
      handle.setPointerCapture(e.pointerId);
      panel.style.transition = 'none';
    });
    handle.addEventListener('pointermove', e => {
      if (start === null) return;
      moved = Math.max(0, e.clientY - start);
      panel.style.translate = `0 ${moved}px`;
    });
    const release = e => {
      if (start === null) return;
      start = null;
      panel.style.transition = 'translate .35s cubic-bezier(.22,1,.36,1)';
      if (moved > 120 && e.type === 'pointerup') {
        panel.style.translate = '0 100%';
        closeExpanded();
        setTimeout(() => { panel.style.translate = panel.style.transition = ''; }, 600);
      } else panel.style.translate = '';
    };
    handle.addEventListener('pointerup', release);
    handle.addEventListener('pointercancel', release);
  }
})();
// โหมด MV (วิดีโอจอใหญ่) และปุ่มเข้าคาราโอเกะ
(() => {
  const panel = document.querySelector('#expandedPlayer');
  if (!panel) return;
  const box = document.createElement('div');
  box.className = 'mode-buttons';
  const make = (text, action) => {
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: text });
    button.onclick = action;
    box.append(button);
    return button;
  };
  let swapped = null; // เพลงที่ถูกสลับไปเล่นเป็น MV อยู่
  const load = (videoId, seconds) => ytPlayer[ytPlayer.getPlayerState() === 2 ? 'cueVideoById' : 'loadVideoById']({ videoId, startSeconds: seconds });
  async function showVideo() {
    const song = queue[current];
    if (!song || !ytPlayer?.loadVideoById || swapped === song) return;
    const params = new URLSearchParams({ q: `${song.artist} ${song.title} official mv`, title: song.title.replace(/\s*[([].*$/, '') });
    try {
      const { videoId } = await (await fetch('/api/mv?' + params)).json();
      // ระหว่างค้นอาจปิด MV หรือเปลี่ยนเพลงไปแล้ว
      if (!videoId || queue[current] !== song || !document.body.classList.contains('mv-on')) return;
      swapped = song;
      load(videoId, ytPlayer.getCurrentTime());
    } catch {}
  }
  new MutationObserver(() => {
    if (document.body.classList.contains('mv-on')) setTimeout(showVideo, 800);
  }).observe(document.querySelector('#nowTitle'), { childList: true, characterData: true, subtree: true });
  const setMv = on => {
    document.body.classList.toggle('mv-on', on);
    if (on) showVideo();
    else if (swapped) {
      if (queue[current] === swapped) load(swapped.videoId, ytPlayer.getCurrentTime());
      swapped = null;
    }
    mv.textContent = on ? 'ปิด MV' : 'MV';
  };
  const mv = make('MV', () => setMv(!document.body.classList.contains('mv-on')));
  make('คาราโอเกะ', () => {
    setMv(false);
    document.dispatchEvent(new Event('karaoke'));
    panel.querySelector('[data-expanded="lyrics"]').click();
  });
  panel.append(box);
  new MutationObserver(() => { if (panel.hidden || panel.classList.contains('closing')) setMv(false); })
    .observe(panel, { attributes: true, attributeFilter: ['hidden', 'class'] });

  const css = document.createElement('style');
  css.textContent = `
    .mode-buttons { position: absolute; z-index: 6; top: 20px; right: 20px; display: flex; gap: 8px; }
    .mode-buttons button { padding: 10px 18px; border: 1px solid #fff5; border-radius: 999px; background: #ffffff26; color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
    @media (max-width: 760px) { .mode-buttons { top: 48px; } }
    body.mv-on #expandedPlayer .expanded-inner { visibility: hidden; }
    html body.mv-on #player { display: block !important; z-index: 30; inset: 0 auto auto 0; width: 0; height: 0; margin: 0; padding: 0; transform: none !important; translate: none !important; filter: none !important; backdrop-filter: none !important; animation: none !important; transition: none !important; }
    html body.mv-on #player .bar, html body.mv-on #player::after { display: none !important; }
    html body.mv-on #player .screen { display: block !important; position: fixed; opacity: 1; top: 50%; left: 50%; translate: -50% -50%; margin: 0; width: min(92vw, (100dvh - 220px) * 16 / 9); height: auto; aspect-ratio: 16 / 9; border-radius: 20px; overflow: hidden; background: #000; box-shadow: 0 30px 80px #000a; }
    html body.mv-on #player .screen > * { width: 100%; height: 100%; }`;
  document.head.append(css);
})();
