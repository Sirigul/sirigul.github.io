/* ชุดเกมทบทวนบทเรียน — ฟังก์ชันร่วม (ไม่ใช้ไลบรารีภายนอก) */
(function () {
  'use strict';
  const G = window.G = {};
  G.$ = (s, r) => (r || document).querySelector(s);
  G.$$ = (s, r) => [...(r || document).querySelectorAll(s)];
  G.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  G.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  G.pick = (a, n) => G.shuffle(a).slice(0, n);
  G.sleep = ms => new Promise(r => setTimeout(r, ms));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };
  G.store = store;

  // ---------- sound (WebAudio beeps, no files) ----------
  let ctx = null, muted = store.get('kk.game.mute', false);
  function tone(freq, dur, type, vol, delay) {
    if (muted) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      const t = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(vol || .12, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur);
    } catch (e) {}
  }
  G.sfx = {
    good() { tone(660, .12, 'triangle'); tone(880, .16, 'triangle', .12, .09); },
    bad() { tone(200, .25, 'sawtooth', .07); },
    tap() { tone(520, .05, 'square', .04); },
    coin() { tone(988, .08, 'square', .06); tone(1319, .18, 'square', .06, .07); },
    combo(n) { tone(500 + n * 80, .1, 'triangle', .1); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, 'triangle', .12, i * .12)); },
    pop() { tone(300, .06, 'sine', .1); tone(600, .08, 'sine', .08, .04); },
  };

  // ---------- frame ----------
  // G.frame({unit:'u1', title:'...', color:'#..', hud:true})
  G.frame = function (o) {
    document.title = o.title + ' · เกมทบทวน';
    document.body.insertAdjacentHTML('afterbegin', `
      <header class="g-top" style="--top:${o.color || '#2b4c7e'}">
        <a href="../#/unit/${o.unit}/game" aria-label="กลับไปหน้าบทเรียน">‹</a>
        <div class="g-title">${G.esc(o.title)}</div>
        <div class="g-hud" id="g-hud"></div>
        <button class="g-mute" id="g-mute" aria-label="เปิด/ปิดเสียง">${muted ? '🔇' : '🔊'}</button>
      </header>`);
    G.$('#g-mute').onclick = () => { muted = !muted; store.set('kk.game.mute', muted); G.$('#g-mute').textContent = muted ? '🔇' : '🔊'; };
    G.unit = o.unit;
  };
  G.hud = html => { G.$('#g-hud').innerHTML = html; };

  // ---------- feedback ----------
  let toastT;
  G.toast = (msg, kind, ms) => {
    let t = G.$('.g-toast'); if (!t) { t = document.createElement('div'); t.className = 'g-toast'; document.body.appendChild(t); }
    t.className = 'g-toast ' + (kind || 'info'); t.innerHTML = msg;
    requestAnimationFrame(() => t.classList.add('show'));
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms || 1600);
  };
  G.float = (x, y, text, color) => {
    const d = document.createElement('div'); d.className = 'g-float'; d.textContent = text;
    d.style.left = (x - 20) + 'px'; d.style.top = (y - 20) + 'px'; d.style.color = color || '#16a34a';
    document.body.appendChild(d); setTimeout(() => d.remove(), 1000);
  };
  G.floatAt = (el, text, color) => { const r = el.getBoundingClientRect(); G.float(r.left + r.width / 2, r.top + r.height / 3, text, color); };
  G.confetti = (n) => {
    const set = ['🎉', '⭐', '✨', '🎊', '💛', '🌟'];
    for (let i = 0; i < (n || 30); i++) {
      const d = document.createElement('div'); d.className = 'g-confetti';
      d.textContent = set[i % set.length]; d.style.left = Math.random() * 100 + 'vw';
      d.style.animationDuration = (1.6 + Math.random() * 1.6) + 's'; d.style.animationDelay = Math.random() * .6 + 's';
      document.body.appendChild(d); setTimeout(() => d.remove(), 4000);
    }
  };
  G.shake = el => { el.classList.remove('g-shake'); void el.offsetWidth; el.classList.add('g-shake'); };
  G.popEl = el => { el.classList.remove('g-pop'); void el.offsetWidth; el.classList.add('g-pop'); };

  // ---------- modal ----------
  G.modal = (html, onMount) => {
    G.closeModal();
    const m = document.createElement('div'); m.className = 'g-modal'; m.innerHTML = `<div class="g-card">${html}</div>`;
    document.body.appendChild(m); if (onMount) onMount(m); return m;
  };
  G.closeModal = () => G.$$('.g-modal').forEach(m => m.remove());
  // ask a multiple-choice question in a modal; resolves true/false. q = {q, choices:[...], answer:index, explain}
  G.ask = (q, head) => new Promise(resolve => {
    const order = G.shuffle(q.choices.map((c, i) => i));
    G.modal(`${head || ''}<h3>${G.esc(q.q)}</h3><div class="g-opts">${order.map(i => `<button class="g-opt" data-i="${i}">${G.esc(q.choices[i])}</button>`).join('')}</div><div class="g-explain hidden"></div><div class="g-row" style="margin-top:12px"><button class="g-btn hidden" data-next>ไปต่อ ›</button></div>`, m => {
      let done = false;
      G.$$('.g-opt', m).forEach(b => b.onclick = () => {
        if (done) return; done = true;
        const ok = +b.dataset.i === q.answer;
        b.classList.add(ok ? 'right' : 'wrong');
        if (!ok) G.$(`.g-opt[data-i="${q.answer}"]`, m).classList.add('right');
        ok ? G.sfx.good() : G.sfx.bad();
        const ex = G.$('.g-explain', m);
        ex.innerHTML = (ok ? '✅ <b>ถูกต้อง!</b> ' : '❌ <b>ยังไม่ถูก</b> ') + G.esc(q.explain || '');
        ex.classList.remove('hidden');
        const nx = G.$('[data-next]', m); nx.classList.remove('hidden'); nx.focus();
        nx.onclick = () => { G.closeModal(); resolve(ok); };
      });
    });
  });

  // ---------- best score + end screen ----------
  G.best = (key, score) => {
    const k = 'kk.game.best.' + key, b = store.get(k, 0);
    if (score != null && score > b) { store.set(k, score); return { best: score, isNew: true }; }
    return { best: b, isNew: false };
  };
  // บันทึกสถิติการเล่นไว้ในเครื่อง (ไม่ส่งคะแนนให้ครู) — ใช้ในหน้า "เกมทบทวน" และเหรียญรางวัล
  G.record = (key, score, stars) => {
    const k = String(key).split('.')[0];
    const all = store.get('kk.game.stats', {}) || {};
    const s = all[k] || { plays: 0, stars: 0, best: 0 };
    s.plays++; s.stars = Math.max(s.stars || 0, stars || 0); s.best = Math.max(s.best || 0, score || 0); s.at = Date.now();
    if (stars === 3 && !s.gold) s.gold = Date.now();
    all[k] = s; store.set('kk.game.stats', all);
    const st = store.get('kk.student', null);
    if (st && st.name) {
      const board = store.get('kk.game.board', []) || [];
      let r = board.find(x => x.game === k && x.name === st.name && x.room === st.room);
      if (!r) { r = { game: k, name: st.name, room: st.room || '', no: st.no || '', score: 0, stars: 0, plays: 0 }; board.push(r); }
      r.plays++; r.score = Math.max(r.score, score || 0); r.stars = Math.max(r.stars, stars || 0); r.at = Date.now();
      store.set('kk.game.board', board.slice(-300));
    }
  };
  G.starsHtml = n => `<div class="g-stars">${[1, 2, 3].map(i => `<span class="${i <= n ? '' : 'off'}">⭐</span>`).join('')}</div>`;
  // end screen in a container. o = {host, emoji, title, score, scoreLabel, stars, key, lines:[html], review:[html], again}
  G.end = o => {
    const b = G.best(o.key, o.score);
    G.record(o.key, o.score, o.stars);
    if (o.stars >= 2) { G.sfx.win(); G.confetti(o.stars === 3 ? 45 : 20); }
    o.host.innerHTML = `<div class="g-card g-center g-pop">
      <div class="g-hero">${o.emoji || '🏁'}</div>
      <h2>${G.esc(o.title)}</h2>
      ${G.starsHtml(o.stars)}
      <div class="g-bigscore">${o.score}</div><div class="g-best">${o.scoreLabel || 'คะแนน'}${b.isNew ? ' · 🏆 <b>สถิติใหม่!</b>' : ' · สถิติสูงสุด ' + b.best}</div>
      ${(o.lines || []).map(l => `<div style="margin:10px 0">${l}</div>`).join('')}
      ${(o.review || []).length ? `<div class="g-review"><b>📌 ทบทวนข้อที่พลาด</b><ul>${o.review.map(r => `<li>${r}</li>`).join('')}</ul></div>` : ''}
      <div class="g-row" style="margin-top:14px"><button class="g-btn big" id="g-again">🔄 เล่นอีกครั้ง</button><a class="g-btn ghost" href="../#/unit/${G.unit}/lessons">📖 ทบทวนบทเรียน</a></div>
      <p class="g-best"><a href="../#/games">🏅 ดูดาวสะสมและเหรียญรางวัลของฉัน ›</a></p>
    </div>`;
    G.$('#g-again').onclick = o.again;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
})();
