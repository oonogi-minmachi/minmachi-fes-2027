/* みんなで育てる木（絵と動き）。中身の設定は tree.html の上のほうにあります。
   - 葉1まい = スタンプ1こ（葉の色はブースの色）、花1つ = ひとこと1つ、小鳥1羽 = 全部集めた人1人
   - 絵は全部この場で描いているので、画像の読みこみはありません */
class MinmachiTree {
  constructor(canvas, opt){
    this.cv = canvas; this.cx = canvas.getContext("2d");
    this.full = opt.full || 450; this.pad = opt.pad || (() => 0);
    this.onFlower = opt.onFlower || (() => {});
    this.still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.leaves = []; this.flowers = []; this.birds = []; this.parts = []; this.falls = [];
    this.g = .04; this.hour = 11; this.gust = 0; this.t = 0; this.hop = 0; this.lamp = 0;
    this.build(); this.resize(); this.layout();
    addEventListener("resize", () => this.resize());
    this.bindTouch();
    let last = 0;
    const loop = now => {
      requestAnimationFrame(loop);
      if (document.hidden) { last = now; return; }
      if (now - last < 24) return;                 // 1秒に40回まで（電池のため）
      const dt = Math.min(.06, (now - last) / 1000 || .016); last = now;
      this.step(dt); this.draw();
    };
    requestAnimationFrame(loop);
  }

  /* ---------- 木の骨組み（いつも同じ形になる） ---------- */
  static rng(seed){ return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  build(){
    const R = MinmachiTree.rng(117), B = this.br = [], r = (a, b) => a + (b - a) * R(), deg = Math.PI / 180;
    const add = (p, t, a, len, w, d, b) => (B.push({ p, t, a:a * deg, len, w, d, b, ph:r(0, 6.28), cv:r(-.16, .16) }), B.length - 1);
    add(-1, 0, 0, 300, 74, 0, 0);
    const limbs = [[.60,-66,235,34],[.70,60,240,34],[.82,-40,255,32],[.90,34,260,32],[1,-13,250,34],[1,16,230,28]];
    limbs.forEach(([t, a, len, w], i) => {
      const l1 = add(0, t, a, len, w, 1, [.10,.14,.05,.08,0,.2][i]);
      const side = a < 0 ? -1 : 1, n = 4;
      for (let k = 0; k < n; k++){
        const kt = .42 + k * .58 / (n - 1), s = k === n - 1 ? 0 : (k % 2 ? 1 : -1);
        const l2 = add(l1, kt, s * r(34, 56) + r(-8, 8) - side * 4, r(120, 165) * (k === n - 1 ? .9 : 1), 17, 2, B[l1].b + .12 + r(0, .2));
        for (let m = 0; m < 3; m++) add(l2, .45 + m * .27, (m === 2 ? r(-12, 12) : (m ? 1 : -1) * r(30, 58)), r(58, 88), 8, 3, B[l2].b + .1 + r(0, .24));
      }
    });
    // 葉と花のつく場所。b（出番）が小さいほど、木が小さいうちからつく
    const slot = (bi, n, out) => { for (let k = 0; k < n; k++) out.push({ bi, t:r(.3, 1.04), o:(R() < .5 ? -1 : 1) * r(4, 34), a:r(-1.1, 1.1), s:r(.82, 1.2), ph:r(0, 6.28), gate:Math.min(.985, B[bi].b + .05 + r(0, .2)) }); };
    const L = [], F = [], w = { 1:4, 2:4.5, 3:5 };
    let sum = 0; B.forEach(b => sum += w[b.d] || 0);
    const k = this.full / sum;
    B.forEach((b, i) => { if (b.d){ const n = w[b.d] * k; slot(i, Math.floor(n) + (R() < n % 1 ? 1 : 0), L); } });
    B.forEach((b, i) => { if (b.d) slot(i, 1, F); });
    L.sort((a, b) => a.gate - b.gate); F.sort((a, b) => a.gate - b.gate);
    this.ls = L; this.fs = F;
    const limb = B.map((b, i) => b.d === 1 ? i : -1).filter(i => i >= 0);
    this.perch = [[0,.62],[1,.6],[3,.72],[2,.6],[5,.7],[4,.8],[1,.95],[0,.95],[3,.35]].map(([i, t]) => ({ i:limb[i], t }));
  }
  target(){
    const n = this.leaves.length + this.flowers.length * .5, L = this.ls;
    return n < 1 ? .04 : n >= L.length ? 1 : Math.max(.05, L[Math.floor(n)].gate);
  }

  /* ---------- 大きさ ---------- */
  resize(){
    const r = this.cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    this.W = Math.max(200, r.width); this.H = Math.max(200, r.height); this.d = d;
    this.cv.width = this.W * d; this.cv.height = this.H * d;
    this.gy = this.H - Math.max(64, this.H * .13, this.pad() + 66);   // 下のボタンに木がかくれないように
    this.k = Math.min(this.W / 960, (this.gy - this.H * .10) / 850);
    this.sprites(); this.bgKey = "";
  }
  sprite(w, h, fn){
    const s = this.k * this.d, c = document.createElement("canvas");
    c.width = Math.ceil(w * s) + 6; c.height = Math.ceil(h * s) + 6;
    const x = c.getContext("2d"); x.translate(c.width / 2, c.height / 2); x.scale(s, s); fn(x);
    return { c, w:c.width / s, h:c.height / s };
  }
  sprites(){
    const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16), m = v => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)))); return `rgb(${m(n >> 16)},${m(n >> 8 & 255)},${m(n & 255)})`; };
    this.shade = shade;
    const leaf = (x, col, me) => {
      const p = new Path2D("M-24 0C-14-17 10-17 26 0 10 17-14 17-24 0z"), up = new Path2D("M-24 0C-14-17 10-17 26 0z");
      x.fillStyle = "rgba(60,30,10,.20)"; x.save(); x.translate(2.5, 4); x.fill(p); x.restore();
      if (me){ x.strokeStyle = "#fff6c9"; x.lineWidth = 9; x.lineJoin = "round"; x.stroke(p); x.strokeStyle = "#e0a82e"; x.lineWidth = 3.5; x.stroke(p); }
      x.fillStyle = col; x.fill(p); x.fillStyle = shade(col, .28); x.fill(up);
      x.strokeStyle = shade(col, -.22); x.lineWidth = 1.8; x.lineCap = "round"; x.beginPath(); x.moveTo(-30, 0); x.lineTo(14, 0); x.stroke();
    };
    this.sl = {}; this.slm = {};
    for (const k in BOOTH_COLORS){ this.sl[k] = this.sprite(70, 50, x => leaf(x, BOOTH_COLORS[k])); this.slm[k] = this.sprite(76, 56, x => leaf(x, BOOTH_COLORS[k], true)); }
    const flower = (x, col, me) => {
      const petal = new Path2D("M0-3C-13-8-15-25-4-31L0-26 4-31C15-25 13-8 0-3z");
      const all = f => { for (let i = 0; i < 5; i++){ x.save(); x.rotate(i * Math.PI * .4); f(); x.restore(); } };
      x.fillStyle = "rgba(60,30,10,.2)"; x.save(); x.translate(2.5, 4); all(() => x.fill(petal)); x.restore();
      if (me){ x.strokeStyle = "#e0a82e"; x.lineWidth = 6; x.lineJoin = "round"; all(() => x.stroke(petal)); }
      x.fillStyle = col; all(() => x.fill(petal));
      x.strokeStyle = shade(col, -.16); x.lineWidth = 1.4; all(() => { x.beginPath(); x.moveTo(0, -6); x.lineTo(0, -17); x.stroke(); });
      x.fillStyle = "#f3c64b"; x.beginPath(); x.arc(0, 0, 6, 0, 7); x.fill();
    };
    this.sf = ["#ffd9e0", "#fff7f3", "#f7b3c2"].map(c => this.sprite(78, 78, x => flower(x, c)));
    this.sfm = this.sprite(84, 84, x => flower(x, "#ffd9e0", true));
    this.sb = ["#5f9fce", "#e58a5e", "#7a9f5a", "#d9799a"].map(c => this.sprite(76, 60, x => {
      x.fillStyle = "rgba(60,30,10,.2)"; x.beginPath(); x.ellipse(3, 6, 22, 15, 0, 0, 7); x.fill();
      x.fillStyle = shade(c, -.2); x.fill(new Path2D("M-16 2L-35-6-33 9z"));
      x.fillStyle = c; x.beginPath(); x.ellipse(0, 2, 22, 15, -.12, 0, 7); x.fill(); x.beginPath(); x.arc(17, -8, 11, 0, 7); x.fill();
      x.fillStyle = "#fff4ea"; x.beginPath(); x.ellipse(5, 8, 13, 8, -.1, 0, 7); x.fill();
      x.fillStyle = shade(c, -.2); x.fill(new Path2D("M-12-5C-2-14 8-4 8 4-2 8-12 6-12-5z"));
      x.fillStyle = "#efb23e"; x.fill(new Path2D("M26-10L36-6 26-3z"));
      x.fillStyle = "#3a1a10"; x.beginPath(); x.arc(20, -10, 2.4, 0, 7); x.fill();
    }));
  }

  /* ---------- ふやす ---------- */
  slotOf(list, i){ // 場所より多くなったら、同じ枝の近くに重ねてつける
    const s = list[i % list.length], lap = Math.floor(i / list.length);
    return lap ? Object.assign({}, s, { t:s.t - .12 * lap, o:-s.o * (1 + .25 * lap), a:s.a + 1.3 * lap }) : s;
  }
  addLeaf(color, o = {}){
    const l = { c:color, me:!!o.me, s:this.slotOf(this.ls, this.leaves.length), z:0, on:!o.fly || this.still, v:0 };
    this.leaves.push(l);
    if (!l.on) this.fly(l, o.me ? this.slm[color] : this.sl[color], o.from);
    if (this.leaves.length % 5 === 0 || o.fly) this.hop = 1;
    return l;
  }
  flowerSlot(){ // いまある枝の中で、ほかの花からいちばん遠い所に咲かせる
    const n = this.flowers.length, used = new Set(this.flowers.map(f => f.s)), G = Math.max(this.g, this.target()) + .02, P = this.flowers.map(f => this.at(f.s));
    let best = null, bd = -1;
    for (const s of this.fs){ if (used.has(s) || s.gate > G) continue; const p = this.at(s); let d = 1e9; for (const q of P) d = Math.min(d, (p.x - q.x) ** 2 + (p.y - q.y) ** 2); if (d > bd){ bd = d; best = s; } }
    return best || this.slotOf(this.fs, n);
  }
  addFlower(text, o = {}){
    const f = { text, me:!!o.me, c:this.flowers.length % 3, s:this.flowerSlot(), z:0, on:!o.fly || this.still, v:0 };
    this.flowers.push(f);
    if (!f.on) this.fly(f, o.me ? this.sfm : this.sf[f.c], o.from);
    this.hop = 1;
    return f;
  }
  addBird(){ if (this.birds.length < this.perch.length) this.birds.push({ p:this.perch[this.birds.length], c:this.birds.length % 4, k:this.still ? 1 : 0, ph:Math.random() * 6, dir:this.birds.length % 2 ? -1 : 1 }); }
  clear(){ this.leaves = []; this.flowers = []; this.birds = []; this.parts = []; this.falls = []; this.g = .04; }
  fly(it, sp, from){
    const x = from != null ? from : (Math.random() * .8 - .4) * this.W / this.k;
    this.falls.push({ it, sp, k:0, x, y:30, r:Math.random() * 6, w:(Math.random() < .5 ? -1 : 1) * (120 + Math.random() * 120) });
  }

  /* ---------- 時間をすすめる ---------- */
  step(dt){
    this.t += dt;
    const G = this.target(); this.g += (G - this.g) * Math.min(1, dt * (this.fast ? 6 : 1.6));
    this.gust *= Math.exp(-dt * 1.5); this.hop = Math.max(0, this.hop - dt * 1.4);
    const spring = o => { if (!o.on) return; const a = (1 - o.z) * 190 - o.v * 15; o.v += a * dt; o.z += o.v * dt; if (Math.abs(1 - o.z) < .004 && Math.abs(o.v) < .02){ o.z = 1; o.v = 0; } };
    this.leaves.forEach(o => (o.z !== 1 || !o.on) && spring(o)); this.flowers.forEach(o => (o.z !== 1 || !o.on) && spring(o));
    this.birds.forEach(b => b.k = Math.min(1, b.k + dt / 1.8));
    this.falls = this.falls.filter(f => {
      f.k += dt / 1.25;
      const p = this.at(f.it.s), e = f.k * f.k * (3 - 2 * f.k), u = 1 - e;
      f.px = f.x * u * u + 2 * u * e * (f.x * .4 + p.x * .6 + f.w) + p.x * e * e;
      f.py = f.y * u * u + 2 * u * e * (p.y * .5 + 20) + p.y * e * e;
      if (Math.random() < .5) this.parts.push({ x:f.px, y:f.py, vx:(Math.random() - .5) * 30, vy:20, l:.7, m:.7, c:"#fff3c4", r:4 });
      if (f.k >= 1){ f.it.on = true; f.it.z = .3; f.it.v = 6; this.burst(p.x, p.y, f.it.me); if (this.onLand) this.onLand(f.it); return false; }
      return true;
    });
    this.parts = this.parts.filter(p => { p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.leaf){ p.vx = Math.sin(this.t * 2.4 + p.r) * 46 + this.gust * 120; if (p.y > 8) return false; } else p.vy += 60 * dt; return p.l > 0; });
    if (!this.still && this.flowers.length && Math.random() < dt * .35 + Math.abs(this.gust) * dt * 5) this.petal();
  }
  petal(){ const f = this.flowers[Math.floor(Math.random() * this.flowers.length)], p = this.at(f.s); this.parts.push({ leaf:1, x:p.x, y:p.y, vx:0, vy:46 + Math.random() * 26, l:12, m:12, c:["#ffd9e0", "#fff7f3", "#f7b3c2"][f.c], r:Math.random() * 6 }); }
  burst(x, y, me){ const n = me ? 22 : 9; for (let i = 0; i < n; i++){ const a = i / n * 6.28, v = (me ? 150 : 90) + Math.random() * 60; this.parts.push({ x, y, vx:Math.cos(a) * v, vy:Math.sin(a) * v, l:.7, m:.7, c:me ? "#e0a82e" : "#fff3c4", r:me ? 6 : 4 }); } }

  /* ---------- 枝の場所（風でゆれる） ---------- */
  layout(){
    const S = this.S = .50 + .50 * this.g, t = this.t, B = this.br, wind = this.still ? 0 : 1, g = this.g;
    this.pos = B.map(() => null);
    B.forEach((b, i) => {
      const f = b.d === 0 ? 1 : Math.max(0, Math.min(1, (g - b.b) / .22)), e = f * (2 - f);
      let x = 0, y = 0, a = -Math.PI / 2;
      if (b.p >= 0){ const q = this.pos[b.p], u = Math.min(1, b.t); x = q.x + (q.x2 - q.x) * u + q.nx * q.c * 4 * u * (1 - u); y = q.y + (q.y2 - q.y) * u + q.ny * q.c * 4 * u * (1 - u); a = q.a + b.a; }
      a += wind * (Math.sin(t * (1.1 + b.d * .25) + b.ph) * .012 * b.d + this.gust * .05 * b.d);
      const L = b.len * S * e, x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L;
      this.pos[i] = { x, y, x2, y2, a, e, nx:-Math.sin(a), ny:Math.cos(a), c:b.cv * L * .5, w:b.w * S * (.35 + .65 * e) };
    });
  }
  at(s){
    const q = this.pos[s.bi], u = Math.min(1.06, s.t);
    return { x:q.x + (q.x2 - q.x) * u + q.nx * (q.c * 4 * u * (1 - u) + s.o * (.6 + .4 * this.g)), y:q.y + (q.y2 - q.y) * u + q.ny * (q.c * 4 * u * (1 - u) + s.o * (.6 + .4 * this.g)), a:q.a };
  }

  /* ---------- 描く ---------- */
  static mix(a, b, k){ const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), C = p(b); return "#" + A.map((v, i) => Math.round(v + (C[i] - v) * k).toString(16).padStart(2, "0")).join(""); }
  sky(){ // [時刻, 空の上, 空の下, 遠い丘, 近い丘, 地面, 夜の濃さ]
    const K = [[5,"#8fa3cc","#f7cdb9","#b7c3c9","#9db79f","#86a87f",.5],[8,"#bfe0ef","#fde6d8","#c6dccb","#aecba0","#93b985",0],[14.5,"#a9d8ee","#fbf1e4","#c3dfca","#aacf9d","#8fbb82",0],
      [16.3,"#f3b48f","#fde0b8","#d6b9a4","#b7b483","#96a56c",.12],[17.6,"#5b5a92","#f0a58c","#8d7d98","#6e7f78","#5f7a62",.7],[19,"#232c55","#4d5688","#3a4470","#37506a","#34545a",1],[29,"#232c55","#4d5688","#3a4470","#37506a","#34545a",1]];
    let h = this.hour < 5 ? this.hour + 24 : this.hour, i = 0;
    while (i < K.length - 2 && h > K[i + 1][0]) i++;
    const A = K[i], C = K[i + 1], k = Math.max(0, Math.min(1, (h - A[0]) / (C[0] - A[0])));
    return { c:[1,2,3,4,5].map(j => MinmachiTree.mix(A[j], C[j], k)), n:A[6] + (C[6] - A[6]) * k };
  }
  background(){
    const key = this.hour.toFixed(1) + this.W + "x" + this.H;
    if (this.bgKey === key) return; this.bgKey = key;
    const c = this.bg = this.bg || document.createElement("canvas"), W = this.W, H = this.H, gy = this.gy;
    c.width = this.cv.width; c.height = this.cv.height;
    const x = c.getContext("2d"); x.scale(this.d, this.d);
    const { c:[top, low, far, near, ground], n } = this.sky(); this.night = n; this.ground = ground;
    const gr = x.createLinearGradient(0, 0, 0, gy); gr.addColorStop(0, top); gr.addColorStop(1, low); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    const R = MinmachiTree.rng(5), u = Math.min(W, H) / 100;
    if (n > .3){ x.fillStyle = `rgba(255,244,205,${(n - .3) * 1.2})`; for (let i = 0; i < 70; i++){ x.beginPath(); x.arc(R() * W, R() * gy * .7, .5 + R() * 1.3, 0, 7); x.fill(); } }
    // 太陽か月。1日かけて左から右へ
    const p = Math.max(0, Math.min(1, (this.hour - 7) / 11)), sx = n > .85 ? W * .8 : W * (.1 + .8 * p), sy = n > .85 ? H * .16 : gy * (.62 - .48 * Math.sin(p * Math.PI));
    x.fillStyle = n > .85 ? "rgba(255,240,190,.18)" : "rgba(255,240,200,.35)"; x.beginPath(); x.arc(sx, sy, u * 11, 0, 7); x.fill();
    x.fillStyle = n > .85 ? "#fff0bf" : MinmachiTree.mix("#ffe08a", "#f58d5c", Math.min(1, n * 1.6)); x.beginPath(); x.arc(sx, sy, u * 7, 0, 7); x.fill();
    // 雲（切り紙ふう）
    x.fillStyle = `rgba(255,255,255,${.75 - .6 * n})`;
    [[.16,.2,1],[.72,.13,1.25],[.9,.34,.8],[.38,.09,.7]].forEach(([a, b, s]) => { const X = a * W, Y = b * H, q = u * 5 * s; x.beginPath(); x.arc(X, Y, q, 0, 7); x.arc(X + q * 1.2, Y - q * .5, q * 1.2, 0, 7); x.arc(X + q * 2.6, Y, q * .95, 0, 7); x.rect(X, Y, q * 2.6, q); x.fill(); });
    const hill = (col, y, amp, f, ph) => { const path = o => { x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= 60; i++){ const X = i / 60 * W; x.lineTo(X, y + o + Math.sin(i / 60 * f + ph) * amp + Math.sin(i / 60 * f * 2.3 + ph) * amp * .3); } x.lineTo(W, H); x.closePath(); }; x.fillStyle = "rgba(50,30,20,.10)"; path(-3); x.fill(); x.fillStyle = col; path(0); x.fill(); };
    hill(far, gy - u * 17, u * 5, 5, .6);
    // 町なみ：家とお寺の屋根
    const base = gy - u * 5, roof = MinmachiTree.mix("#b7776a", "#3b3a5c", n), wall = MinmachiTree.mix("#fff5ea", "#55587f", n), kaw = MinmachiTree.mix("#6d7f86", "#2c3354", n);
    const house = (X, w, h) => { x.fillStyle = wall; x.fillRect(X, base - h, w, h + u * 5); x.fillStyle = roof; x.beginPath(); x.moveTo(X - w * .14, base - h); x.lineTo(X + w / 2, base - h - w * .5); x.lineTo(X + w * 1.14, base - h); x.fill(); x.fillStyle = n > .4 ? "#ffd977" : MinmachiTree.mix("#c9dfe6", "#ffd977", n); x.fillRect(X + w * .3, base - h * .72, w * .4, h * .34); };
    for (let i = 0, X = -u * 2; X < W; i++){ const w = u * (6 + R() * 4), h = u * (5 + R() * 5); if (Math.abs(X + w / 2 - W * .82) > u * 15) house(X, w, h); X += w * (1.25 + R() * .9); }
    const tx = W * .82, tw = u * 11, th = u * 8;
    x.fillStyle = wall; x.fillRect(tx - tw * .7, base - th, tw * 1.4, th + u * 5);
    x.fillStyle = n > .4 ? "#ffd977" : "#e9d9c3"; for (let i = -2; i <= 2; i++) x.fillRect(tx + i * tw * .26 - tw * .09, base - th * .72, tw * .18, th * .6);
    x.fillStyle = kaw; x.beginPath(); x.moveTo(tx - tw * 1.25, base - th * .85); x.quadraticCurveTo(tx - tw * .7, base - th * 1.1, tx - tw * .42, base - th * 2.05); x.lineTo(tx + tw * .42, base - th * 2.05); x.quadraticCurveTo(tx + tw * .7, base - th * 1.1, tx + tw * 1.25, base - th * .85); x.closePath(); x.fill();
    x.fillRect(tx - tw * .5, base - th * 2.2, tw, th * .22);
    hill(near, gy - u * 3, u * 2.2, 7, 2);
    // 木の立つ丘
    const mound = o => { x.beginPath(); x.moveTo(0, H); x.lineTo(0, gy + u * 4 + o); x.quadraticCurveTo(W / 2, gy - u * 5 + o, W, gy + u * 4 + o); x.lineTo(W, H); x.closePath(); };
    x.fillStyle = "rgba(50,30,20,.14)"; mound(-4); x.fill(); x.fillStyle = ground; mound(0); x.fill();
    x.strokeStyle = "rgba(255,255,255,.28)"; x.lineWidth = 2; x.lineCap = "round";
    for (let i = 0; i < 46; i++){ const X = R() * W, Y = gy + u * 5 + R() * (H - gy - u * 5), s = u * (.7 + R() * .6); x.beginPath(); x.moveTo(X - s * .6, Y - s); x.lineTo(X, Y); x.lineTo(X + s * .6, Y - s); x.stroke(); }
  }
  draw(){
    this.background(); this.layout();
    const x = this.cx, k = this.k, d = this.d, g = this.g;
    x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(this.bg, 0, 0);
    const ox = this.W / 2, oy = this.gy; this.ox = ox; this.oy = oy;
    const base = () => x.setTransform(k * d, 0, 0, k * d, ox * d, oy * d);
    base();
    // 地面の影
    x.fillStyle = "rgba(40,50,20,.16)"; x.beginPath(); x.ellipse(0, 12, 70 + 330 * g, 16 + 16 * g, 0, 0, 7); x.fill();
    // うしろの葉むら（切り紙の雲）
    const n = this.night || 0, mix = MinmachiTree.mix, B = this.br;
    [["#a9c795", "#3d5c5c", 1.0, 12], ["#c4dbad", "#4c6f66", .86, 0]].forEach(([c1, c2, s, o]) => {
      x.fillStyle = mix(c1, c2, n); x.beginPath();
      B.forEach((b, i) => { if (b.d < 2) return; const q = this.pos[i]; if (q.e <= .02) return; const r = (b.d === 2 ? 74 : 60) * q.e * (.45 + .55 * g) * s; x.moveTo(q.x2 + r, q.y2 + o); x.arc(q.x2, q.y2 + o, r, 0, 7); });
      x.fill();
    });
    // 幹と枝
    const wood = mix("#7a4a2e", "#33263f", n), light = mix("#96623f", "#453355", n);
    const S = this.S;
    for (let i = B.length - 1; i >= 0; i--){
      const b = B[i], q = this.pos[i]; if (q.e <= .01) continue;
      const w0 = q.w / 2, w1 = w0 * (b.d === 0 ? .62 : .42), mx = (q.x + q.x2) / 2 + q.nx * q.c * 2, my = (q.y + q.y2) / 2 + q.ny * q.c * 2, wm = (w0 + w1) / 2;
      x.fillStyle = wood; x.beginPath(); x.moveTo(q.x + q.nx * w0, q.y + q.ny * w0); x.quadraticCurveTo(mx + q.nx * wm, my + q.ny * wm, q.x2 + q.nx * w1, q.y2 + q.ny * w1);
      x.arc(q.x2, q.y2, w1, q.a + Math.PI / 2, q.a - Math.PI / 2, true);
      x.quadraticCurveTo(mx - q.nx * wm, my - q.ny * wm, q.x - q.nx * w0, q.y - q.ny * w0); x.arc(q.x, q.y, w0, q.a - Math.PI / 2, q.a + Math.PI / 2, true); x.fill();
      if (b.d < 2){ x.strokeStyle = light; x.lineWidth = w0 * .5; x.lineCap = "round"; x.beginPath(); x.moveTo(q.x - q.nx * w0 * .35, q.y - q.ny * w0 * .35); x.quadraticCurveTo(mx - q.nx * wm * .35, my - q.ny * wm * .35, q.x2 - q.nx * w1 * .3, q.y2 - q.ny * w1 * .3); x.stroke(); }
    }
    const tw = 37 * S; // 根もと
    x.fillStyle = wood; x.beginPath(); x.moveTo(-tw * .9, -60 * S); x.quadraticCurveTo(-tw * 1.1, -8, -tw * 2.5, 12); x.quadraticCurveTo(0, 2, tw * 2.5, 12); x.quadraticCurveTo(tw * 1.1, -8, tw * .9, -60 * S); x.fill();
    // 芽（まだ葉がないとき）
    if (g < .12){ const q = this.pos[0], a = 1 - Math.max(0, (g - .06) / .06); x.globalAlpha = a; [-1, 1].forEach(s => this.put(this.sl.c6, q.x2 + s * 18, q.y2 - 10, s < 0 ? Math.PI + .5 : -.5, 1.1)); x.globalAlpha = 1; base(); }
    // 葉
    const T = this.t, W = this.still ? 0 : 1, gu = this.gust;
    const lampN = n > .45;
    for (const l of this.leaves){ if (!l.on || l.z <= 0) continue; const p = this.at(l.s), r = p.a + l.s.a + W * (Math.sin(T * 1.7 + l.s.ph) * .09 + gu * Math.sin(T * 13 + l.s.ph) * .35 + gu * .3); this.put((l.me ? this.slm : this.sl)[l.c], p.x, p.y, r, l.z * l.s.s * (l.me ? 1 + .06 * Math.sin(T * 3) : 1)); }
    for (const f of this.flowers){ if (!f.on || f.z <= 0) continue; const p = this.at(f.s); f.px = p.x; f.py = p.y; this.put(f.me ? this.sfm : this.sf[f.c], p.x, p.y, W * Math.sin(T * 1.2 + f.s.ph) * .12 + f.s.a * .4, f.z * f.s.s * (f.hot ? 1.35 : 1)); }
    base();
    // 夜は花が灯る
    if (lampN){ x.globalCompositeOperation = "lighter"; x.fillStyle = `rgba(255,205,120,${(n - .45) * .30})`; for (const f of this.flowers){ if (f.on){ x.beginPath(); x.arc(f.px, f.py, 44 + 6 * Math.sin(T * 2 + f.s.ph), 0, 7); x.fill(); } } x.globalCompositeOperation = "source-over"; }
    // 小鳥
    for (const b of this.birds){ const q = this.pos[b.p.i], u = b.p.t, X = q.x + (q.x2 - q.x) * u + q.nx * q.c * 4 * u * (1 - u), Y = q.y + (q.y2 - q.y) * u + q.ny * q.c * 4 * u * (1 - u) - 22 - q.w * .3, e = 1 - Math.pow(1 - b.k, 3), hop = b.k < 1 ? 0 : Math.max(0, Math.sin(T * 1.3 + b.ph) - .93) * 170;
      const fx = b.dir * -620 * (1 - e), fy = -260 * (1 - e) + (b.k < 1 ? Math.sin(b.k * 40) * 8 : 0); this.put(this.sb[b.c], X + fx, Y + fy - hop, 0, 1.05, b.dir); }
    base();
    // 飛んでくる葉
    for (const f of this.falls) this.put(f.sp, f.px || 0, f.py || 0, f.r + f.k * 9, 1.15);
    base();
    for (const p of this.parts){ x.globalAlpha = Math.min(1, p.l / p.m * 1.6); x.fillStyle = p.c; if (p.leaf){ x.save(); x.translate(p.x, p.y); x.rotate(T * 2 + p.r); x.beginPath(); x.ellipse(0, 0, 9, 5 * Math.abs(Math.cos(T * 3 + p.r)) + 1.5, 0, 0, 7); x.fill(); x.restore(); } else { x.beginPath(); x.arc(p.x, p.y, p.r * Math.max(.2, p.l / p.m), 0, 7); x.fill(); } }
    x.globalAlpha = 1;
    this.people(x, base);
  }
  put(sp, X, Y, r, s, flip){
    const k = this.k * this.d, x = this.cx, c = Math.cos(r) * s, i = Math.sin(r) * s, m = flip === -1 ? -1 : 1;
    x.setTransform(c * m, i * m, -i, c, this.ox * this.d + X * k, this.oy * this.d + Y * k);
    x.drawImage(sp.c, -sp.c.width / 2, -sp.c.height / 2);
  }
  // 木のまわりに集まる人（葉がふえると少しずつふえる）
  people(x, base){
    base();
    const n = Math.min(12, Math.floor(Math.sqrt(this.leaves.length) * .62)), C = ["#ef8fa6","#7fb8e0","#efc84a","#7fc4a8","#c99ad0","#f2a77e"], T = this.t, wide = Math.min(430, this.W / this.k * .44);
    for (let i = 0; i < n; i++){
      const side = i % 2 ? 1 : -1, X = side * (125 + (Math.floor(i / 2) + .5) * (wide - 110) / 6 + Math.sin(T * .35 + i * 2) * (this.still ? 0 : 12)), Y = 34 + (i * 37 % 30), s = i % 3 === 1 ? .72 : 1, j = this.still ? 0 : this.hop * Math.abs(Math.sin(T * 9 + i)) * 16;
      x.fillStyle = "rgba(40,50,20,.18)"; x.beginPath(); x.ellipse(X, Y + 2, 18 * s, 5 * s, 0, 0, 7); x.fill();
      x.save(); x.translate(X, Y - j); x.scale(s, s);
      x.fillStyle = C[i % 6]; x.beginPath(); x.moveTo(-9, -44); x.quadraticCurveTo(0, -50, 9, -44); x.lineTo(16, 0); x.quadraticCurveTo(0, 5, -16, 0); x.closePath(); x.fill();
      if (j > 4){ x.strokeStyle = C[i % 6]; x.lineWidth = 7; x.lineCap = "round"; x.beginPath(); x.moveTo(-8, -38); x.lineTo(-20, -56); x.moveTo(8, -38); x.lineTo(20, -56); x.stroke(); }
      x.fillStyle = "#ffe3cf"; x.beginPath(); x.arc(0, -58, 13, 0, 7); x.fill();
      x.fillStyle = ["#55260f", "#3a2a24", "#7a5240"][i % 3]; x.beginPath(); x.arc(0, -61, 14, Math.PI * .98, Math.PI * 2.02); x.quadraticCurveTo(0, -66, -14, -60); x.fill();
      x.restore();
    }
  }

  /* ---------- さわる ---------- */
  bindTouch(){
    let px = null, moved = 0;
    const cv = this.cv;
    cv.addEventListener("pointerdown", e => { px = e.clientX; moved = 0; });
    cv.addEventListener("pointermove", e => { if (px == null) return; const dx = e.clientX - px; px = e.clientX; moved += Math.abs(dx); if (!this.still) this.gust = Math.max(-1.6, Math.min(1.6, this.gust + dx * .012)); });
    const up = e => { if (px == null) return; px = null; if (moved < 10) this.tap(e); };
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", () => { px = null; });
  }
  tap(e){
    const r = this.cv.getBoundingClientRect(), X = (e.clientX - r.left - this.ox) / this.k, Y = (e.clientY - r.top - this.oy) / this.k;
    let best = null, bd = Math.max(48, 26 / this.k);
    for (const f of this.flowers){ if (!f.on) continue; const q = Math.hypot(f.px - X, f.py - Y); if (q < bd){ bd = q; best = f; } }
    if (best){ this.say(best); return; }
    if (Y < 20){ if (!this.still) this.gust += X > 0 ? -.9 : .9; for (let i = 0; i < 4 && this.flowers.length; i++) this.petal(); this.hop = .7; }
  }
  say(f){ this.flowers.forEach(o => o.hot = false); f.hot = true; f.v = 4; this.onFlower(f, this.ox + f.px * this.k, this.oy + f.py * this.k); }
  hush(){ this.flowers.forEach(o => o.hot = false); }
}
