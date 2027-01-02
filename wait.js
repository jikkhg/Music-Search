// จุด ● ● ● รอคนร้อง: ช่วงอินโทรและช่วงดนตรีคั่น
(() => {
  const MIN_GAP = 4000; // เงียบนานกว่านี้ (มิลลิวินาที) ถึงจะแสดงจุด
  const box = document.querySelector('#lyrics');
  const lines = document.querySelector('#lines');
  const blank = text => /^[\s♪♫♬.…·-]*$/.test(text || '');
  let gaps = [], current = null, frame;

  function makeDots(tag) {
    const el = document.createElement(tag);
    el.className = 'wait-dots';
    el.setAttribute('aria-label', 'รอเนื้อร้อง');
    el.innerHTML = '<span><i></i><i></i><i></i></span>';
    return el;
  }

  const baseDraw = drawLyrics;
  drawLyrics = (payload, song) => {
    baseDraw(payload, song);
    cancelAnimationFrame(frame);
    lines.classList.remove('waiting');
    gaps = []; current = null;
    const timed = (payload?.data || payload || {}).timed_lyrics;
    if (!Array.isArray(timed) || !timed.length) return;
    const buttons = [...lines.querySelectorAll('button[data-start]')];
    const startOf = line => Number(line?.start_time ?? line?.start ?? 0);
    let sungUntil = 0; // null = ไม่รู้ว่าประโยคก่อนหน้าร้องจบตอนไหน
    timed.forEach((line, i) => {
      const text = line.text || line.content || '';
      if (blank(text)) {
        // บรรทัดว่างในไฟล์เนื้อเพลง = ช่วงดนตรี
        const from = i ? startOf(line) : 0, to = startOf(timed[i + 1]);
        if (to - from >= MIN_GAP) {
          const el = makeDots('span');
          buttons[i].replaceChildren(el);
          gaps.push({ from, to, el });
        } else buttons[i].hidden = true;
        sungUntil = null;
        return;
      }
      const from = sungUntil, to = startOf(line);
      if (from !== null && to - from >= MIN_GAP) {
        const el = makeDots('div');
        buttons[i].before(el);
        gaps.push({ from, to, el, own: true });
      }
      const end = Number(line.end_time ?? line.end ?? 0);
      sungUntil = end || null;
    });
    // คำที่ถูกลบออกจากบรรทัดว่างไม่ต้องซิงก์ต่อ
    lyricWords = lyricWords.filter(word => word.isConnected);
    if (gaps.length) tick();
  };

  function tick() {
    if (box.hidden || !lines.querySelector('.wait-dots')) return;
    const now = (ytPlayer?.getCurrentTime?.() || 0) * 1000;
    const gap = gaps.find(g => now >= g.from && now < g.to) || null;
    if (gap !== current) {
      current?.el.classList.remove('show', 'leaving');
      current = gap;
      lines.classList.toggle('waiting', Boolean(gap?.own));
      gap?.el.classList.add('show');
      if (gap?.own) {
        const view = lines.getBoundingClientRect(), rect = gap.el.getBoundingClientRect();
        lines.scrollBy({ top: rect.top + rect.height / 2 - view.top - view.height * .4, behavior: 'smooth' });
      }
    }
    if (gap) {
      const p = (now - gap.from) / (gap.to - gap.from);
      gap.el.querySelectorAll('i').forEach((dot, i) => {
        dot.style.opacity = .22 + .78 * Math.min(1, Math.max(0, p * 3 - i));
      });
      gap.el.classList.toggle('leaving', gap.to - now < 600);
    }
    frame = requestAnimationFrame(tick);
  }

  const css = document.createElement('style');
  css.textContent = `
    #lines .wait-dots { display: block; height: 0; overflow: hidden; opacity: 0; transition: opacity .4s; }
    #lines .wait-dots.show { height: 56px; overflow: visible; opacity: 1; }
    #lines button > .wait-dots { height: 40px; }
    .wait-dots > span { display: inline-flex; gap: 12px; padding: 14px 12px; transform-origin: center; transition: transform .55s cubic-bezier(.5,-.6,.7,1), opacity .55s; }
    .wait-dots i { width: 13px; height: 13px; border-radius: 50%; background: #fff; opacity: .22; transition: opacity .25s linear; }
    .wait-dots.leaving > span { transform: scale(0); opacity: 0; }
    #lyrics[data-fx="qq"] .wait-dots { text-align: center; }
    #lyrics[data-fx="qq"] .wait-dots i { background: #31e08a; }
    html body #lyrics.lyrics-open #lines.waiting > button.on { opacity: .35; }
    @media (prefers-reduced-motion: no-preference) {
      .wait-dots.show:not(.leaving) > span { animation: waitBreathe 2.4s ease-in-out infinite; }
      @keyframes waitBreathe { 50% { transform: scale(1.22); } }
    }`;
  document.head.append(css);
})();
