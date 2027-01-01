// เนื้อเพลงแยกฝั่งคนร้อง: อ่านป้ายในเนื้อเพลง (ชาย:, หญิง:, [ชื่อศิลปิน]) หรือแตะกำหนดเองแล้วจำไว้ในเครื่อง
(() => {
  const box = document.querySelector('#lyrics');
  const lines = document.querySelector('#lines');

  const FIXED = { 'ชาย': 'a', male: 'a', m: 'a', v1: 'a', 'หญิง': 'b', female: 'b', f: 'b', v2: 'b',
    'คู่': 'both', 'ทั้งคู่': 'both', 'รวม': 'both', 'พร้อม': 'both', 'ชาย/หญิง': 'both', both: 'both', duet: 'both', all: 'both', d: 'both' };
  const artistsOf = song => String(song?.artist || '')
    .split(/\s*(?:,|&|\/|\bfeat\.?|\bft\.?|\sx\s|\sและ\s)\s*/i).map(s => s.trim()).filter(Boolean);

  // คืน { who, cut } ถ้าบรรทัดขึ้นต้นด้วยป้ายคนร้อง (who = null คือหัวข้อท่อนที่ไม่บอกคนร้อง)
  function marker(text, artists) {
    const whoIs = raw => {
      const name = raw.trim().toLowerCase();
      if (Object.hasOwn(FIXED, name)) return { who: FIXED[name], name: raw.trim() };
      const parts = name.split(/\s*(?:,|&|\+|\/)\s*/);
      const found = parts.map(p => artists.findIndex(a => a.toLowerCase() === p)).filter(i => i >= 0);
      if (!found.length) return null;
      if (found.length > 1) return { who: 'both' };
      return { who: found[0] % 2 ? 'b' : 'a', name: artists[found[0]] };
    };
    let m = text.match(/^\s*\[([^\]]*)\]\s*/);
    if (m) {
      const hit = whoIs(m[1].split(/[:：-]/).pop());
      if (hit) return { ...hit, cut: m[0].length };
      return /^(verse|chorus|hook|bridge|intro|outro|pre-?chorus|rap|ท่อน|ฮุค)/i.test(m[1]) ? { who: null, cut: m[0].length } : null;
    }
    m = text.match(/^\s*\(([^)]{1,30})\)\s*/) || text.match(/^\s*([^:：]{1,30})[:：]\s*/);
    const hit = m && whoIs(m[1]);
    return hit ? { ...hit, cut: m[0].length } : null;
  }

  // ตัดป้ายออกจากคำที่จับเวลาไว้ ให้ตรงกับจำนวนตัวอักษรที่ตัดจากข้อความ
  function cutWords(words, cut) {
    const out = [];
    for (const word of words) {
      const text = String(word.text ?? word.word ?? '');
      if (cut >= text.length) { cut -= text.length; continue; }
      out.push(cut ? { ...word, text: text.slice(cut), word: undefined } : word);
      cut = 0;
    }
    return out;
  }

  // แยกป้ายออกจากรายการบรรทัด ป้ายมีผลต่อเนื่องจนกว่าจะเจอป้ายถัดไป
  function split(items, textOf, artists) {
    let who = null;
    const names = {}, rows = [];
    for (const item of items) {
      let text = textOf(item);
      const hit = marker(text, artists);
      let next = item;
      if (hit) {
        who = hit.who;
        if (hit.name && who !== 'both') names[who] ??= hit.name;
        text = text.slice(hit.cut);
        if (!text.trim()) continue;
        if (typeof item === 'object') {
          const words = Array.isArray(item.words) ? item.words : [];
          const joined = words.map(w => w.text ?? w.word ?? '').join('');
          next = { ...item, text, content: undefined, words: joined === textOf(item) ? cutWords(words, hit.cut) : [] };
        } else next = text;
      }
      rows.push({ item: next, who, backing: /^\s*[(（].*[)）]\s*$/.test(text) });
    }
    return { rows, names };
  }

  // ---------- สถานะของเพลงปัจจุบัน ----------
  let auto = [], names = {}, key = '', saved = null, editing = false, brush = 'a';
  const load = () => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const store = () => {
    try { localStorage.setItem(key, JSON.stringify(saved)); } catch { toast('เบราว์เซอร์ไม่ให้บันทึก'); }
  };
  const rowsNow = () => [...lines.children];
  const idOf = (el, i) => el.dataset.start ?? `p${i}`;
  const nameOf = who => who === 'both' ? 'ร้องคู่' : saved?.names?.[who] || names[who] || (who === 'a' ? 'คนที่ 1' : 'คนที่ 2');

  function paint() {
    let before = null, split = false;
    rowsNow().forEach((el, i) => {
      const id = idOf(el, i);
      const who = saved?.lines && id in saved.lines ? saved.lines[id] : auto[i]?.who;
      delete el.dataset.who;
      delete el.dataset.label;
      if (who) {
        el.dataset.who = who;
        if (who !== before) el.dataset.label = nameOf(who);
        split = true;
      }
      el.toggleAttribute('data-backing', Boolean(auto[i]?.backing));
      before = who;
    });
    box.classList.toggle('duet', split);
  }

  const baseDraw = drawLyrics;
  drawLyrics = (payload, song) => {
    const data = payload?.data || payload || {};
    const artists = artistsOf(song);
    let result = { rows: [], names: {} }, clean = data;
    if (Array.isArray(data.timed_lyrics) && data.timed_lyrics.length) {
      result = split(data.timed_lyrics, line => String(line.text || line.content || ''), artists);
      clean = { ...data, timed_lyrics: result.rows.map(r => r.item) };
    } else if (data.lyrics) {
      result = split(data.lyrics.split(/\r?\n/), String, artists);
      clean = { ...data, lyrics: result.rows.map(r => r.item).join('\n') };
    }
    auto = result.rows;
    names = { a: artists[0], b: artists[1], ...result.names };
    key = `duet:${song?.videoId || `${song?.artist}|${song?.title}`}`;
    saved = load();
    baseDraw(clean, song);
    paint();
    if (editing) drawBar();
  };

  // ---------- แถบกำหนดคนร้อง ----------
  const toggle = Object.assign(document.createElement('button'), { type: 'button', className: 'duet-toggle', ariaLabel: 'กำหนดคนร้อง', title: 'กำหนดคนร้อง' });
  toggle.setAttribute('aria-pressed', 'false');
  toggle.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M3 19c.5-3.5 3-5 6-5s5.5 1.5 6 5M16 5a3.5 3.5 0 0 1 0 6.5M17.5 14.5c2 .6 3.2 2 3.5 4.5"/></svg>';
  box.querySelector('header .more, #lyricsClose').before(toggle);

  const bar = document.createElement('div');
  bar.className = 'duet-bar';
  bar.hidden = true;
  box.append(bar);

  function drawBar() {
    bar.innerHTML = `<p>เลือกคนร้อง แล้วแตะบรรทัดเนื้อเพลง</p><div class="duet-brushes"></div>
      <div class="duet-names"><input data-name="a" maxlength="30" aria-label="ชื่อคนที่ 1"><input data-name="b" maxlength="30" aria-label="ชื่อคนที่ 2"></div>
      <div class="duet-actions"><button type="button" data-act="reset">คืนค่าเดิม</button><button type="button" data-act="done">เสร็จ</button></div>`;
    for (const who of ['a', 'b', 'both', '']) {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: who ? nameOf(who) : 'ลบ' });
      b.dataset.brush = who;
      b.setAttribute('aria-pressed', who === brush);
      bar.querySelector('.duet-brushes').append(b);
    }
    bar.querySelectorAll('input').forEach(input => { input.value = nameOf(input.dataset.name); });
  }

  function setEditing(on) {
    editing = on;
    bar.hidden = !on;
    box.classList.toggle('duet-editing', on);
    toggle.setAttribute('aria-pressed', on);
    if (on) drawBar();
  }
  toggle.onclick = () => {
    if (!editing && !lines.querySelector('[data-start], p + p')) return toast('ยังไม่มีเนื้อเพลงให้แบ่ง');
    setEditing(!editing);
  };

  bar.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    if (button.dataset.brush !== undefined) { brush = button.dataset.brush; drawBar(); }
    if (button.dataset.act === 'done') setEditing(false);
    if (button.dataset.act === 'reset') {
      saved = null;
      try { localStorage.removeItem(key); } catch {}
      paint();
      drawBar();
    }
  });
  bar.addEventListener('change', e => {
    const who = e.target.dataset.name;
    if (!who) return;
    saved = saved || {};
    saved.names = { ...saved.names, [who]: e.target.value.trim() };
    store();
    paint();
    drawBar();
  });

  // ระหว่างแก้ไข แตะบรรทัด = กำหนดคนร้อง (ไม่กระโดดเพลง ไม่เปิดเมนูทำคลิป)
  window.addEventListener('pointerdown', e => { if (editing && lines.contains(e.target)) e.stopPropagation(); }, true);
  window.addEventListener('click', e => {
    if (!editing || !lines.contains(e.target)) return;
    e.stopPropagation();
    const el = e.target.closest('#lines > *');
    if (!el) return;
    saved = saved || {};
    saved.lines = { ...saved.lines, [idOf(el, rowsNow().indexOf(el))]: brush };
    store();
    paint();
  }, true);

  new MutationObserver(() => { if (box.hidden) setEditing(false); }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
})();
