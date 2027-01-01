// กดค้างที่เนื้อเพลง → เลือกท่อน (ไม่เกิน 60 วิ) → สร้างคลิปแนวตั้ง 1920x1080 หน้าตาแบบหน้าเนื้อเพลงบนคอม
(() => {
  const lines = document.querySelector('#lines');
  const css = document.createElement('style');
  css.textContent = `
    #lines [data-start]{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
    #clip{width:min(420px,92vw);max-height:88dvh;overflow:auto;padding:18px;border:0;border-radius:24px;background:#1c1c1e;color:#fff;font:inherit}
    #clip ol{list-style:none;padding:0;max-height:34dvh;overflow:auto}
    #clip li button{display:flex;gap:10px;width:100%;padding:9px 10px;border:0;border-radius:10px;background:none;color:#fff8;font:inherit;text-align:left}
    #clip li button.in{background:#ffffff1f;color:#fff}
    #clip li span{flex:1}
    #clip li small{color:#ff7a93;white-space:nowrap}
    #clip .go{width:100%;margin-top:12px;padding:13px;border:0;border-radius:999px;background:#ff2d55;color:#fff;font:inherit;font-weight:600}
    #clip:has(canvas,video){width:min(900px,94vw)}
    #clip canvas,#clip video{display:block;width:100%;margin:10px 0;border-radius:14px}`;
  document.head.append(css);
  const box = document.createElement('dialog');
  box.id = 'clip';
  document.body.append(box);
  let stop = () => {};
  box.addEventListener('close', () => stop());

  // อ่านเนื้อเพลงจากหน้าจอเก็บไว้ เผื่อหน้าเนื้อเพลงถูกปิด
  const read = () => {
    const all = [...lines.querySelectorAll('[data-start]')].map(el => ({
      start: +el.dataset.start / 1000,
      text: el.textContent,
      words: [...el.childNodes].map(n => ({ t: n.textContent, a: +(n.dataset?.wordStart || 0) / 1000, b: +(n.dataset?.wordEnd || 0) / 1000 }))
    }));
    all.forEach((l, i) => {
      const last = Math.max(0, ...l.words.map(w => w.b));
      l.end = all[i + 1]?.start ?? (last || l.start + 4);
    });
    return all;
  };

  function open(first) {
    const all = read(), song = queue[current];
    if (!song || !all[first]) return;
    const from = all[first].start;
    let last = first;
    while (all[last + 1] && all[last + 1].end - from <= 60) last++;
    box.innerHTML = `<b>คลิปจะได้ถึงตรงที่ไฮไลต์</b><ol></ol>
      <button class="go" type="button"></button>
      <p><label>ใส่เสียงจากไฟล์ของคุณ (ไม่บังคับ) <input type="file" accept="audio/*"></label></p>
      <form method="dialog"><button class="go" style="background:#444">ปิด</button></form>`;
    const go = box.querySelector('.go');
    const list = box.querySelector('ol');
    const rows = [];
    for (let i = first; i < all.length && (i === first || all[i].end - from <= 60); i++) {
      const b = document.createElement('button');
      b.type = 'button';
      const t = document.createElement('span');
      t.textContent = all[i].text;
      b.append(t, document.createElement('small'));
      b.onclick = () => { last = i; mark(); };
      const li = document.createElement('li');
      li.append(b);
      list.append(li);
      rows.push(b);
    }
    const length = () => Math.min(60, all[last].end - from);
    const mark = () => {
      rows.forEach((b, i) => {
        b.classList.toggle('in', first + i <= last);
        b.lastChild.textContent = first + i === last ? `ถึงตรงนี้ ${Math.ceil(length())} วิ` : '';
      });
      go.textContent = `สร้างคลิป ${Math.ceil(length())} วินาที`;
    };
    mark();
    go.onclick = () => record(all, song, from, length(), box.querySelector('input').files[0]).catch(() => {
      box.querySelector('b').textContent = 'สร้างคลิปไม่สำเร็จ ลองเปลี่ยนไฟล์เสียงหรือใช้ Chrome รุ่นล่าสุด';
    });
    box.showModal();
    list.scrollTop = 0;
  }

  const loadImage = src => new Promise(done => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.src = src;
  });

  async function record(all, song, from, seconds, file) {
    const audio = new AudioContext();
    const sound = file && await audio.decodeAudioData(await file.arrayBuffer());
    const src = document.querySelector('#miniCoverImage').src;
    const art = await loadImage('/api/cover?' + new URLSearchParams({ url: src })) || await loadImage(src);
    if (queue[current] === song && ytPlayer?.pauseVideo) ytPlayer.pauseVideo();
    const canvas = Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 });
    const g = canvas.getContext('2d');
    // ย่อรูปให้เล็กแล้วขยาย = เบลอได้ทุกเบราว์เซอร์
    const small = Object.assign(document.createElement('canvas'), { width: 16, height: 9 });
    if (art) small.getContext('2d').drawImage(art, 0, 0, 16, 9);
    const font = '"IBM Plex Sans Thai Looped", sans-serif';
    await document.fonts.load(`600 60px ${font}`, 'ก');
    const wrap = line => {
      const out = [[]];
      let width = 0;
      for (const w of line.words) {
        const size = g.measureText(w.t).width;
        if (width + size > 940 && w.t.trim()) { out.push([]); width = 0; }
        out.at(-1).push({ ...w, size });
        width += size;
      }
      return out;
    };
    let scroll;
    function draw(t) {
      g.fillStyle = '#555'; g.fillRect(0, 0, 1920, 1080);
      g.drawImage(small, -120, -120, 2160, 1320);
      g.fillStyle = '#55555566'; g.fillRect(0, 0, 1920, 1080);
      if (art) {
        const side = Math.min(art.width, art.height);
        g.save(); g.shadowColor = '#0008'; g.shadowBlur = 70; g.shadowOffsetY = 30;
        g.fillStyle = '#000'; g.beginPath(); g.roundRect(195, 115, 456, 456, 24); g.fill(); g.restore();
        g.save(); g.beginPath(); g.roundRect(195, 115, 456, 456, 24); g.clip();
        g.drawImage(art, (art.width - side) / 2, (art.height - side) / 2, side, side, 195, 115, 456, 456); g.restore();
      }
      const fit = text => {
        if (g.measureText(text).width <= 690) return text;
        const chars = [...text];
        while (chars.length && g.measureText(chars.join('') + '…').width > 690) chars.pop();
        return chars.join('') + '…';
      };
      g.textAlign = 'left'; g.fillStyle = '#fff';
      g.font = `600 36px ${font}`; g.fillText(fit(song.title || ''), 78, 625);
      g.font = `400 30px ${font}`; g.fillStyle = '#fff9'; g.fillText(fit(song.artist || ''), 78, 673);
      g.font = `600 62px ${font}`;
      let on = 0;
      all.forEach((l, i) => { if (l.start <= t + .05) on = i; });
      let y = 0, target = 0;
      const blocks = all.map((l, i) => {
        const rows = wrap(l), block = { l, i, rows, y };
        if (i === on) target = y;
        y += rows.length * 96 + 36;
        return block;
      });
      scroll = scroll === undefined ? target : scroll + (target - scroll) * .1;
      g.save();
      for (const { l, i, rows, y: top } of blocks) {
        rows.forEach((row, r) => {
          const py = 405 + top - scroll + r * 96;
          if (py < -40 || py > 1140) return;
          g.filter = i === on ? 'none' : `blur(${Math.min(Math.abs(i - on), 4) * 1.3}px)`;
          let x = 885;
          for (const w of row) {
            g.fillStyle = i === on ? '#ffffff55' : '#ffffff50';
            g.fillText(w.t, x, py);
            if (i === on) {
              const p = w.b > w.a ? Math.min(1, Math.max(0, (t - w.a) / (w.b - w.a))) : 1;
              g.save(); g.beginPath(); g.rect(x, py - 80, w.size * p, 110); g.clip();
              g.fillStyle = '#fff'; g.fillText(w.t, x, py); g.restore();
            }
            x += w.size;
          }
        });
      }
      g.restore();
    }

    const stream = canvas.captureStream(30);
    let source;
    if (sound) {
      const out = audio.createMediaStreamDestination();
      source = audio.createBufferSource();
      source.buffer = sound;
      source.connect(out);
      stream.addTrack(out.stream.getAudioTracks()[0]);
    }
    const type = ['video/mp4', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
    const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 6e6 });
    const chunks = [];
    let cancelled = false, frame;
    recorder.ondataavailable = e => chunks.push(e.data);
    stop = () => { cancelled = true; cancelAnimationFrame(frame); if (recorder.state !== 'inactive') recorder.stop(); };
    const status = document.createElement('p');
    const close = document.createElement('form');
    close.method = 'dialog';
    close.innerHTML = '<button class="go" style="background:#444">ปิด</button>';
    box.replaceChildren(status, canvas, close);
    recorder.onstop = () => {
      stream.getTracks().forEach(t => t.stop());
      audio.close();
      if (cancelled) return;
      const ext = type.includes('mp4') ? 'mp4' : 'webm';
      const result = new File(chunks, `tiktok-clip.${ext}`, { type });
      const video = Object.assign(document.createElement('video'), { src: URL.createObjectURL(result), controls: true, playsInline: true });
      const save = Object.assign(document.createElement('button'), { type: 'button', className: 'go', textContent: 'บันทึกคลิป' });
      save.onclick = () => {
        if (navigator.canShare?.({ files: [result] })) return navigator.share({ files: [result] }).catch(() => {});
        Object.assign(document.createElement('a'), { href: video.src, download: result.name }).click();
      };
      status.textContent = sound ? 'คลิปพร้อมแล้ว' : `คลิปพร้อมแล้ว ตอนลง TikTok ให้เพิ่มเสียงเพลงนี้ เริ่มที่ ${Math.floor(from / 60)}:${String(Math.floor(from % 60)).padStart(2, '0')}`;
      canvas.replaceWith(video);
      video.after(save);
    };
    draw(from);
    await audio.resume();
    recorder.start(500);
    const began = audio.currentTime;
    source?.start(0, from, seconds);
    (function tick() {
      const t = audio.currentTime - began;
      draw(from + Math.min(t, seconds));
      status.textContent = `กำลังสร้าง ${Math.min(Math.floor(t), Math.ceil(seconds))}/${Math.ceil(seconds)} วินาที อย่าสลับแท็บหรือล็อกจอ`;
      if (t < seconds) frame = requestAnimationFrame(tick); else recorder.stop();
    })();
  }

  let timer, x, y, held = false;
  const cancel = () => clearTimeout(timer);
  lines.addEventListener('pointerdown', e => {
    held = false;
    const line = e.target.closest('[data-start]');
    if (!line || e.button) return;
    x = e.clientX; y = e.clientY;
    cancel();
    timer = setTimeout(() => { held = true; open([...lines.querySelectorAll('[data-start]')].indexOf(line)); }, 550);
  });
  lines.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 10) cancel(); });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) lines.addEventListener(type, cancel);
  // คอม: คลิกขวาที่บรรทัดก็เปิดได้
  lines.addEventListener('contextmenu', e => {
    const line = e.target.closest('[data-start]');
    if (!line) return;
    e.preventDefault();
    cancel();
    if (!box.open) open([...lines.querySelectorAll('[data-start]')].indexOf(line));
  });
  // กันไม่ให้การกดค้างกลายเป็นคลิกกระโดดไปท่อนนั้น
  window.addEventListener('click', e => { if (held && lines.contains(e.target)) { e.stopPropagation(); held = false; } }, true);
})();
// บรรทัดที่กำลังร้องต้องสว่างทุกแบบ + ย้ายตัวเลือกแอนิเมชันกับปุ่มปิดไปไว้ในปุ่มสามจุด
(() => {
  const select = document.querySelector('#lyrics header select');
  const close = document.querySelector('#lyricsClose');
  if (!select || !close) return;
  const wrap = document.createElement('div');
  wrap.className = 'more';
  const dots = Object.assign(document.createElement('button'), { type: 'button', textContent: '⋮', ariaLabel: 'ตัวเลือกเพิ่มเติม' });
  const menu = document.createElement('div');
  menu.hidden = true;
  select.before(wrap);
  menu.append(select);
  wrap.append(dots, menu);
  wrap.after(close); // ปุ่มปิดอยู่ข้างนอก กดครั้งเดียวกลับหน้าปกติ
  dots.onclick = () => { menu.hidden = !menu.hidden; };
  select.addEventListener('change', () => { menu.hidden = true; });
  close.addEventListener('click', () => { menu.hidden = true; });
  document.addEventListener('pointerdown', e => { if (!wrap.contains(e.target)) menu.hidden = true; });
  const css = document.createElement('style');
  css.textContent = `
    #lyrics .more{position:relative;flex:none}
    #lyrics .more>div{position:absolute;z-index:5;right:0;top:44px;display:flex;align-items:center;gap:8px;padding:8px;border-radius:999px;background:#000b}
    #lyrics .more>div[hidden]{display:none}
    #lyrics.lyrics-open #lines>button.on{opacity:1;filter:none}
    #lyrics.lyrics-open:not([data-fx="karaoke"]) #lines>button.on .lyric-word{opacity:1;filter:none;translate:0;background-image:linear-gradient(90deg,#fff var(--word-progress,0%),#ffffffb3 var(--word-progress,0%))}
    #lyrics.lyrics-open:not([data-fx="karaoke"]) #lines>button.on .lyric-word.active{filter:drop-shadow(0 0 10px #fff9)}`;
  document.head.append(css);
})();
// แอนิเมชันเปลี่ยนเพลงสไตล์ Apple Music
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const spring = 'cubic-bezier(.22,1.25,.36,1)';
  let index = 0, dir = 1;
  new MutationObserver(() => {
    dir = current < index ? -1 : 1; // ย้อนเพลง = เลื่อนกลับทิศ
    index = current;
    if (still.matches) return;
    document.querySelectorAll('#lyrics header h2, #lines, #expandedTitle, #expandedArtist, #nowTitle, #nowMeta').forEach((el, i) => {
      el.animate([{ opacity: 0, translate: `${dir * 40}px 0`, filter: 'blur(8px)' }, { opacity: 1, translate: '0 0', filter: 'blur(0)' }],
        { duration: 600, delay: Math.min(i, 3) * 60, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
    });
  }).observe(document.querySelector('#nowTitle'), { childList: true, characterData: true, subtree: true });

  // จุดไฟสุ่มหลายจุด ค่า field น้อย = ไหม้ก่อน (ขอบหยักด้วย noise)
  const N = 180;
  const makeField = () => {
    const seeds = Array.from({ length: 7 }, () => [Math.random() * N, Math.random() * N, Math.random() * .3]);
    const grid = size => {
      const v = Array.from({ length: (size + 2) ** 2 }, Math.random);
      return (x, y) => {
        const gx = x / N * size, gy = y / N * size, i = gx | 0, j = gy | 0, fx = gx - i, fy = gy - j, w = size + 2;
        const top = v[j * w + i] * (1 - fx) + v[j * w + i + 1] * fx, low = v[(j + 1) * w + i] * (1 - fx) + v[(j + 1) * w + i + 1] * fx;
        return top * (1 - fy) + low * fy;
      };
    };
    const big = grid(9), fine = grid(36), field = new Float32Array(N * N);
    let max = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const near = Math.min(...seeds.map(([sx, sy, late]) => Math.hypot(x - sx, y - sy) / N + late));
      max = Math.max(max, field[y * N + x] = near + big(x, y) * .22 + fine(x, y) * .08);
    }
    return field.map(v => v / max);
  };

  function burn(canvas, field, paint, light) {
    const g = canvas.getContext('2d');
    const make = () => Object.assign(document.createElement('canvas'), { width: N, height: N });
    const hole = make(), fire = make();
    const h = hole.getContext('2d').createImageData(N, N), f = fire.getContext('2d').createImageData(N, N);
    const began = performance.now();
    (function tick(now) {
      const t = Math.max(0, now - began) / 2200 * 1.4 - .05;
      for (let i = 0; i < N * N; i++) {
        const d = field[i] - t; // บวก = ยังไม่ไหม้, ลบ = ไหม้ผ่านไปแล้ว
        h.data[i * 4 + 3] = d < 0 ? 255 : 0;
        let c = [0, 0, 0, 0];
        if (d >= 0 && d < .025) c = [35, 15, 5, 245];
        else if (d >= .025 && d < .09) c = [95, 50, 15, (.09 - d) / .065 * 220];
        else if (d < 0 && d > -.018) c = light ? [205, 170, 125, 245] : [45, 22, 8, 240];
        else if (d <= -.018 && d > -.045) c = [80, 45, 20, 215];
        else if (d <= -.045 && d > -.3) c = [70, 30, 8, (d + .3) / .255 * 200]; // รอยเกรียมบนรูปใหม่ค่อย ๆ หาย
        f.data.set(c, i * 4);
      }
      hole.getContext('2d').putImageData(h, 0, 0);
      fire.getContext('2d').putImageData(f, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.clearRect(0, 0, canvas.width, canvas.height);
      paint(g, canvas.width, canvas.height);
      g.globalCompositeOperation = 'destination-out';
      g.drawImage(hole, 0, 0, canvas.width, canvas.height);
      g.globalCompositeOperation = 'source-over';
      g.drawImage(fire, 0, 0, canvas.width, canvas.height);
      if (t < 1.32) requestAnimationFrame(tick); else canvas.remove();
    })(began);
  }

  const loaded = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const cover = (g, pic, w, h) => {
    const k = Math.max(w / pic.width, h / pic.height);
    g.drawImage(pic, (w - pic.width * k) / 2, (h - pic.height * k) / 2, pic.width * k, pic.height * k);
  };

  const watch = img => {
    let old = img.src;
    img.addEventListener('load', async () => {
      const before = old;
      old = img.src;
      if (still.matches || !before || before === img.src || !img.getBoundingClientRect().width) return;
      img.getAnimations().forEach(a => a.cancel());
      const mini = img.id === 'miniCoverImage';
      const host = img.closest('#lyrics, #expandedPlayer, #miniCover');
      host.querySelectorAll('.burn').forEach(el => el.remove());
      // ปกใหม่ยังถูกซ่อนใต้ปกเก่า จนกว่าไฟจะกินทะลุ
      const top = Object.assign(document.createElement('canvas'), { className: 'burn', width: 600, height: 600 });
      const r = img.getBoundingClientRect();
      top.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(img).borderRadius};pointer-events:none;z-index:4`;
      let back;
      if (mini) { // แถบเล่นเพลง: วางทับในปุ่มปกเลย จะได้ไม่เลื่อนตามแถบ
        host.style.position = 'relative';
        top.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;pointer-events:none';
      } else {
        host.style.isolation = 'isolate';
        back = Object.assign(document.createElement('canvas'), { className: 'burn', width: 640, height: 360 });
        back.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none';
      }
      let pic;
      try { pic = await loaded(before); } catch { return; }
      const field = makeField();
      host.append(top);
      burn(top, field, (g, w, h) => cover(g, pic, w, h));
      if (!back) return;
      const small = Object.assign(document.createElement('canvas'), { width: 12, height: 12 });
      cover(small.getContext('2d'), pic, 12, 12);
      host.append(back);
      burn(back, makeField(), (g, w, h) => {
        g.drawImage(small, 0, 0, w, h);
        g.fillStyle = '#0006';
        g.fillRect(0, 0, w, h);
      }, true);
    });
  };
  document.querySelectorAll('#lyrics header img, #expandedArt, #miniCoverImage').forEach(watch);
})();
// แอนิเมชันบอกสถานะ: เพลงที่กำลังเล่น, เล่น/หยุด, กดเพลงโปรด, เมนูเด้งออก
(() => {
  const css = document.createElement('style');
  css.textContent = `
    .track.now-row,.song.now-row{position:relative}
    .now-row b,.now-row .title{color:#ff2d55}
    .np-eq{position:absolute;display:flex;align-items:flex-end;justify-content:center;gap:3px;padding-bottom:12px;box-sizing:border-box;border-radius:8px;background:#0007;pointer-events:none}
    .np-eq eq-bar{display:block;width:3px;height:45%;background:#fff;border-radius:2px;transform-origin:bottom;animation:eq .7s ease-in-out infinite alternate}
    .np-eq eq-bar:nth-child(2){animation-delay:-.45s}.np-eq eq-bar:nth-child(3){animation-delay:-.2s}
    .np-eq.paused eq-bar{animation-play-state:paused}
    @keyframes eq{from{transform:scaleY(.25)}to{transform:scaleY(1)}}
    #menu:not([hidden]),#lyrics .more>div:not([hidden]){animation:menuIn .25s cubic-bezier(.34,1.4,.64,1);transform-origin:top left}
    @keyframes menuIn{from{opacity:0;scale:.85}}
    @media (prefers-reduced-motion:reduce){.np-eq eq-bar,#menu,#lyrics .more>div{animation:none!important}}`;
  document.head.append(css);

  // แท่งเสียงบนปกของเพลงที่กำลังเล่น
  setInterval(() => {
    const id = queue[current]?.videoId;
    const paused = ytPlayer?.getPlayerState?.() !== 1;
    document.querySelectorAll('.track, .song').forEach(row => {
      const on = Boolean(id) && (row.dataset.id || row.querySelector('[data-id]')?.dataset.id) === id;
      row.classList.toggle('now-row', on);
      let eq = row.querySelector(':scope > eq-bars');
      const img = row.querySelector('img');
      if (!on || !img) return eq?.remove();
      if (!eq) {
        eq = document.createElement('eq-bars'); // ชื่อแท็กเฉพาะ จะได้ไม่โดน CSS ของ span ในแถวเพลง
        eq.className = 'np-eq';
        eq.innerHTML = '<eq-bar></eq-bar><eq-bar></eq-bar><eq-bar></eq-bar>';
        row.append(eq);
      }
      Object.assign(eq.style, { left: img.offsetLeft + 'px', top: img.offsetTop + 'px', width: img.offsetWidth + 'px', height: img.offsetHeight + 'px' });
      eq.classList.toggle('paused', paused);
    });
  }, 500);

  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // ไอคอนเล่น/หยุดหมุนเข้าตอนเปลี่ยน
  document.querySelectorAll('#playIcon, #expandedPlayIcon').forEach(path => {
    new MutationObserver(() => {
      if (!still()) path.closest('svg').animate([{ opacity: 0, rotate: '-60deg', scale: .5 }, { opacity: 1, rotate: '0deg', scale: 1 }], { duration: 300, easing: 'ease-out' });
    }).observe(path, { attributes: true, attributeFilter: ['d'] });
  });
  // กดเพลงโปรดแล้วหัวใจพองพร้อมวงกระจาย
  const fav = document.querySelector('[data-expanded="fav"]');
  fav?.addEventListener('click', () => setTimeout(() => {
    if (still() || fav.getAttribute('aria-pressed') !== 'true') return;
    fav.animate([{ boxShadow: '0 0 0 0 #ff2d55cc' }, { boxShadow: '0 0 0 18px #ff2d5500' }], { duration: 600, easing: 'ease-out' });
  }));
})();
// ปุ่ม MV และคาราโอเกะในหน้าเล่นเพลง: รวมไว้ในปุ่มสามจุด
(() => {
  const box = document.querySelector('.mode-buttons');
  if (!box) return;
  const dots = Object.assign(document.createElement('button'), { type: 'button', textContent: '⋮', className: 'mode-dots', ariaLabel: 'ตัวเลือกเพิ่มเติม' });
  const close = () => box.classList.remove('open');
  dots.onclick = () => box.classList.toggle('open');
  box.addEventListener('click', e => { if (e.target !== dots) close(); });
  document.addEventListener('pointerdown', e => { if (!box.contains(e.target)) close(); });
  box.prepend(dots);
  const css = document.createElement('style');
  css.textContent = `
    html body .mode-buttons{flex-direction:column;align-items:flex-end}
    html body .mode-buttons button:not(.mode-dots){display:none}
    html body .mode-buttons.open button:not(.mode-dots){display:block;background:#000b}
    html body .mode-buttons .mode-dots{width:44px;height:44px;padding:0;font-size:1.3rem}`;
  document.head.append(css);
})();
// เด้งแบบกระจกเหลว iOS 27: กดแล้วพองออก ยืดตามนิ้ว ปล่อยแล้วเด้งดึ๋ง เมนูงอกจากปุ่ม (แถวเพลงอยู่นิ่ง)
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const spring = CSS.supports('animation-timing-function', 'linear(0, 1)')
    ? 'linear(0,.3 7%,.85 15%,1.18 23%,1.23 29%,1.1 37%,.94 47%,.93 53%,1.03 67%,1.01 80%,1)'
    : 'cubic-bezier(.34,1.8,.64,1)';
  let held = null, x = 0, y = 0;
  const clamp = v => Math.max(-10, Math.min(10, v));
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest('button');
    if (still.matches || !el || el.matches('.track, .song *, #lines *, .sheet-grab, .mobile-nav button, #clip li button') || el.offsetWidth > 260) return;
    held = el; x = e.clientX; y = e.clientY;
    clearTimeout(el.settle);
    el.style.transition = 'scale .22s cubic-bezier(.3,1.6,.6,1), translate .2s, filter .2s';
    el.style.scale = el.offsetWidth < 70 ? '1.22' : '1.08';
    el.style.filter = 'brightness(1.25) saturate(1.4)';
  }, true);
  document.addEventListener('pointermove', e => {
    if (!held) return;
    const dx = clamp((e.clientX - x) * .2), dy = clamp((e.clientY - y) * .2);
    const base = held.offsetWidth < 70 ? 1.22 : 1.08;
    held.style.translate = `${dx}px ${dy}px`;
    held.style.scale = `${base + (Math.abs(dx) - Math.abs(dy)) * .012} ${base + (Math.abs(dy) - Math.abs(dx)) * .012}`;
  });
  const release = () => {
    const el = held;
    if (!el) return;
    held = null;
    el.style.transition = `scale .7s ${spring}, translate .7s ${spring}, filter .3s`;
    el.style.scale = el.style.translate = el.style.filter = '';
    el.settle = setTimeout(() => { el.style.transition = ''; }, 750);
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);

  const css = document.createElement('style');
  css.textContent = `
    @media (prefers-reduced-motion:no-preference){
      #menu:not([hidden]),dialog[open],#suggest:not([hidden]),#toast:not([hidden]),#lyrics .more>div:not([hidden]),.mode-buttons.open button:not(.mode-dots){animation:glassMorph .7s ${spring} backwards}
      #lyrics .more>div,.mode-buttons button{transform-origin:top right}
      #queuePanel:not([hidden]){animation:glassSide .75s ${spring}}
      #player:not([hidden]),#expandedPlayer:not([hidden]):not(.closing){animation:glassUp .75s ${spring}}
      @keyframes glassMorph{from{opacity:0;scale:.3 .18;filter:blur(12px);border-radius:999px}}
      @keyframes glassSide{from{translate:100% 0;scale:.85 1}}
      @keyframes glassUp{from{opacity:0;translate:0 55%;scale:.9}}
    }`;
  document.head.append(css);
})();

// เลนส์กระจกเหลว: พองขึ้นตรงนิ้ว วิ่งตาม ยืดตามความเร็ว แล้วเด้งยุบหาย
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const lens = document.createElement('div');
  lens.setAttribute('aria-hidden', 'true');
  lens.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;border-radius:999px;visibility:hidden;' +
    'background:linear-gradient(160deg,#ffffff40,#ffffff08 45%,#ffffff26);backdrop-filter:blur(1px) saturate(1.9) brightness(1.08);-webkit-backdrop-filter:blur(1px) saturate(1.9) brightness(1.08);' +
    'box-shadow:inset 0 2px 2px #fff,inset 0 -2px 3px #fffc,inset 8px 0 14px -8px #8df,inset -8px 0 14px -8px #f9c,0 0 0 .5px #0003,0 10px 28px #0003';
  // ปิดเลนส์กระจกที่โผล่ตรงนิ้ว (ไม่ใส่เข้าหน้าเว็บ ส่วนเอฟเฟกต์อื่นยังอยู่)
  // ค่าแบบสปริง: ตำแหน่ง x, y และขนาด s
  const now = { x: 0, y: 0, s: 0 }, speed = { x: 0, y: 0, s: 0 }, aim = { x: 0, y: 0, s: 0 };
  let w = 0, h = 0, host = null, startX = 0, startY = 0, running = false;
  function tick() {
    for (const k of ['x', 'y', 's']) {
      speed[k] = (speed[k] + (aim[k] - now[k]) * (k === 's' ? .2 : .25)) * (k === 's' ? .72 : .66);
      now[k] += speed[k];
    }
    const sx = Math.min(.45, Math.abs(speed.x) / 45), sy = Math.min(.45, Math.abs(speed.y) / 45);
    lens.style.width = w + 'px';
    lens.style.height = h + 'px';
    lens.style.transform = `translate(${now.x - w / 2}px,${now.y - h / 2}px) scale(${Math.max(0, now.s) * (1 + sx - sy * .5)},${Math.max(0, now.s) * (1 + sy - sx * .5)})`;
    lens.style.opacity = Math.max(0, Math.min(1, now.s * 1.6));
    running = host || Math.abs(now.s) > .02 || Math.abs(speed.s) > .02;
    if (running) requestAnimationFrame(tick); else lens.style.visibility = 'hidden';
  }
  const areas = '#player .bar, .searchbox .search, .mobile-nav, .tabs button, .mode-buttons button, .expanded-controls button, .btn, .chip, input[type=range]';
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest(areas);
    if (!el) return;
    host = el; startX = e.clientX; startY = e.clientY;
    const r = el.getBoundingClientRect();
    h = Math.max(44, Math.min(72, r.height * 1.25));
    w = el.matches('input') ? h * 1.4 : Math.min(110, Math.max(h, r.width * 1.15));
    now.x = aim.x = e.clientX; now.y = aim.y = e.clientY;
    now.s = .4; aim.s = 1; speed.x = speed.y = speed.s = 0;
    lens.style.visibility = 'visible';
    if (!running) { running = true; requestAnimationFrame(tick); }
  }, true);
  const wide = () => host?.matches('#player .bar, .searchbox .search');
  document.addEventListener('pointermove', e => {
    if (!host) return;
    aim.x = e.clientX; aim.y = e.clientY;
    if (!wide()) return;
    // แถบยาวยืดตามนิ้วแบบยาง
    const dx = Math.tanh((e.clientX - startX) / 200), dy = Math.tanh((e.clientY - startY) / 80);
    host.style.transition = 'scale .15s, translate .15s';
    host.style.translate = `${dx * 14}px ${dy * 10}px`;
    host.style.scale = `${1 + Math.abs(dx) * .05} ${1 - Math.abs(dx) * .05 + Math.abs(dy) * .08}`;
  });
  const release = () => {
    if (!host) return;
    if (wide()) {
      const el = host;
      el.style.transition = 'scale .6s cubic-bezier(.34,2,.5,1), translate .6s cubic-bezier(.34,2,.5,1)';
      el.style.scale = el.style.translate = '';
      setTimeout(() => { el.style.transition = ''; }, 650);
    }
    host = null; aim.s = 0;
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
})();
