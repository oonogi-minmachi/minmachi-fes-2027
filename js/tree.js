/* みんなで育てる木（数え方と動き）。中身の設定は tree.html の上のほうにあります。
   - 葉1まい = スタンプ1こ（葉の色はブースの色）、花1つ = ひとこと1つ、小鳥1羽 = 全部集めた人1人
   - 絵は全部この場で描いているので、画像の読みこみはありません */
class MinmachiTree {
  constructor(canvas, opt){
    this.cv = canvas; this.cx = canvas.getContext("2d");
    this.at_ = opt.stages || [0, 10, 40, 100, 200, 350]; this.onStage = opt.onStage || (() => {}); this.pad = opt.pad || (() => 0); this.top = opt.top || (() => 0); this.sign = opt.sign; this.side = opt.side || (() => 0); this.wideAt = opt.wideAt || (() => .56);
    this.onFlower = opt.onFlower || (() => {});
    this.still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.hist = []; this.n = this.fn = 0;   // 合計の葉と花（描いている数とはべつ）
    this.leaves = []; this.flowers = []; this.out = []; this.birds = []; this.parts = []; this.falls = [];
    this.st = 0; this.g = .04; this.sz = .3; this.lf = 1.9; this.bob = 0; this.bv = 0; this.rings = []; this.hour = 11; this.gust = 0; this.t = 0; this.hop = 0; this.pale = "#dcebd6";
    this.build(); this.resize(); this.layout(); this.restage(true);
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
  /* ---------- 段階（芽 → 若木 → 木 → 大きな木 → 花の木 → お祭りの木） ---------- */
  stageOf(n){ let i = 0; while (i < this.at_.length - 1 && n >= this.at_[i + 1]) i++; return i; }
  // 段階がかわったら、葉と花を新しい枝へうつす（前の場所から飛んでいく）
  restage(quiet){
    const T = this.goal(), old = o => o.on && !quiet ? this.at(o.s, o) : null;
    this.leaves = this.leaves.filter(l => !l.bye); this.flowers = this.flowers.filter(f => !f.bye);
    this.leaves.forEach(l => l.was = old(l)); this.flowers.forEach(f => f.was = old(f));
    const g = this.g, z = this.sz; this.g = T.g; this.sz = T.s; this.layout();
    [[this.leaves, this.ls], [this.flowers, this.fs]].forEach(([A, L]) => { L = L[this.st]; while (A.length > L.length) A.splice(Math.max(0, A.findIndex(o => !o.me)), 1); A.forEach((o, i) => { o.s = L[i]; o.m = o.was ? 0 : 1; }); });
    // 枝がふえた分、前に入った葉も出てくる
    const L = this.ls[this.st], on = new Set(this.leaves); for (let i = this.hist.length - 1; i >= 0 && this.leaves.length < L.length; i--){ const h = this.hist[i]; if (on.has(h)) continue; const l = { c:h.c, me:h.me, s:this.room(this.leaves, L).s, z:quiet ? 1 : 0, m:1, on:true, v:0 }; this.hist[i] = l; this.leaves.unshift(l); }
    if (quiet) return; this.g = g; this.sz = z; this.layout();
  }
  check(){
    const st = this.stageOf(this.n); if (st === this.st) return;
    const up = st > this.st; this.st = st; this.bgKey = ""; this.restage(this.fast);
    if (up && !this.fast){ this.bv = -1.5; this.hop = 1.6; const top = this.pos[0]; for (let i = 0; i < 46; i++){ const a = i / 46 * 6.28, v = 260 + Math.random() * 260; this.parts.push({ x:top.x2, y:top.y2, vx:Math.cos(a) * v, vy:Math.sin(a) * v - 80, l:1.3, m:1.3, c:(this.confetti || Object.values(BOOTH_COLORS))[i % (this.confetti || [1,2,3,4,5,6,7]).length], r:9 }); } }
    if (!this.fast) this.onStage(st, up);
  }

  /* ---------- 大きさ ---------- */
  resize(){
    const r = this.cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    this.W = Math.max(200, r.width); this.H = Math.max(200, r.height); this.d = d;
    this.cv.width = this.W * d; this.cv.height = this.H * d;
    this.gy = this.H - Math.max(64, this.H * .13, this.pad() + (this.gap || 62));   // 下のボタンに木がかくれないように
    this.k = Math.min(this.W / (this.unit || 960), (this.gy - Math.max(this.H * .10, this.top() + 12)) / 900);
    this.sprites(); this.bgKey = "";
  }
  sprite(w, h, fn){
    const s = this.k * this.d * 1.5, c = document.createElement("canvas");   // 大きく見せてもぼけないように1.5倍で用意
    c.width = Math.ceil(w * s) + 6; c.height = Math.ceil(h * s) + 6;
    const x = c.getContext("2d"); x.translate(c.width / 2, c.height / 2); x.scale(s, s); fn(x);
    return { c, w:c.width / s, h:c.height / s };
  }

  /* ---------- ふやす ---------- */
  // あいている場所をわたす。いっぱいなら、いちばん古いものと入れかわる（自分のものは残す）
  room(A, L){
    const used = new Set(A.filter(o => !o.bye).map(o => o.s)), free = L.find(s => !used.has(s)); if (free) return { s:free };
    const old = A.find(o => !o.bye && !o.me && o.on) || A.find(o => !o.bye && o.on) || A.find(o => !o.bye); old.bye = true; return { s:old.s, old };
  }
  leaveNow(A, it){ if (!it.old) return; const i = A.indexOf(it.old); if (i >= 0){ A.splice(i, 1); if (!this.fast) this.out.push({ l:it.old, k:1 }); } it.old = null; }
  addLeaf(color, o = {}){
    const { s, old } = this.room(this.leaves, this.ls[this.st]), l = { c:color, me:!!o.me, tag:o.tag, s, old, z:0, m:1, on:!o.fly || this.still, v:0 };
    this.leaves.push(l);
    if (!l.on) this.fly(l, o.me ? this.slm[color] : this.sl[color], o.from);
    else { this.leaveNow(this.leaves, l); this.n++; this.hist.push(l); if (o.tag && this.onLand) this.onLand(l); this.check(); }
    return l;
  }
  // 花も上限まで。いっぱいになったら、入れかえずに、ひとことの少ない花から順に育てる（cnt：受けついだひとことの数）。
  // ひとことは list に入り、さわるたびに順に出る
  static GROW = [2, 4, 8];   // 花が育つ節目（ひとこと何こで、大きく・花びらがふえる・八重になる）
  lv(f){ let i = 0; while (i < 3 && f.cnt >= MinmachiTree.GROW[i]) i++; return this.st < 2 ? Math.min(i, 1) : i; }
  addFlower(text, o = {}){
    const w = { t:text, me:!!o.me }, L = this.fs[this.st], used = new Set(this.flowers.map(f => f.s)), s = L.find(s => !used.has(s));
    this.hop = 1;
    if (!s){ // 育てる。飛んでいる途中のひとことも数に入れて、かたよらないようにする
      const f = this.flowers.reduce((a, b) => b.cnt + b.way < a.cnt + a.way ? b : a);
      if (o.fly && !this.still){ f.way++; this.fly(f, this.sf[f.c], o.from, w, o.tag); } else this.grow(f, w, o.tag);
      return f;
    }
    const f = { tag:o.tag, list:[w], text, cnt:1, way:0, me:!!o.me, c:this.fc = ((this.fc || 0) + 1) % 3, s, m:1, z:0, on:!o.fly || this.still, v:0 };
    this.flowers.push(f);
    if (!f.on) this.fly(f, this.sf[f.c], o.from); else { this.fn++; if (o.tag && this.onLand) this.onLand(f); }
    return f;
  }
  grow(f, w, tag){
    const a = this.lv(f); f.cnt++; this.fn++; f.list.unshift(w); f.text = w.t; f.me = f.me || w.me; f.told = false; f.tag = tag; const b = this.lv(f);
    if (!this.fast){ f.z = b > a ? .7 : .85; f.v = b > a ? 7 : 3; if (tag && this.onLand) this.onLand(f, b > a ? b : 0); }
  }
  clear(){ this.n = this.fn = 0; this.hist = []; this.out = []; this.leaves = []; this.flowers = []; this.birds = []; this.parts = []; this.falls = []; this.rings = []; this.st = 0; this.bgKey = ""; const T = this.goal(); this.g = T.g; this.sz = T.s; this.lf = T.l; this.layout(); }
  fly(it, sp, from, w, tag){
    const x = from != null ? from : (Math.random() * .8 - .4) * this.W / this.k;
    this.falls.push({ it, word:w, tag, sp, k:0, x, y:30, r:Math.random() * 6, w:(Math.random() < .5 ? -1 : 1) * (120 + Math.random() * 120) });
  }

  /* ---------- 時間をすすめる ---------- */
  step(dt){
    this.t += dt;
    const G = this.goal(), q = Math.min(1, dt * 3.2); this.g += (G.g - this.g) * q; this.sz += (G.s - this.sz) * q; this.lf += (G.l - this.lf) * q;
    this.bv += (-this.bob * 130 - this.bv * 9) * dt; this.bob += this.bv * dt;
    this.leaves.forEach(o => { if (o.m < 1) o.m = Math.min(1, o.m + dt / 1.1); }); this.flowers.forEach(o => { if (o.m < 1) o.m = Math.min(1, o.m + dt / 1.1); });
    this.rings = this.rings.filter(r => (r.k += dt / .8) < 1);
    this.out = this.out.filter(o => (o.k -= dt / .45) > 0);
    this.gust *= Math.exp(-dt * 1.5); this.hop = Math.max(0, this.hop - dt * 1.4);
    const spring = o => { if (!o.on) return; const a = (1 - o.z) * 190 - o.v * 15; o.v += a * dt; o.z += o.v * dt; if (Math.abs(1 - o.z) < .004 && Math.abs(o.v) < .02){ o.z = 1; o.v = 0; } };
    this.leaves.forEach(o => (o.z !== 1 || !o.on) && spring(o)); this.flowers.forEach(o => (o.z !== 1 || !o.on) && spring(o));
    [this.leaves, this.flowers].forEach(L => L.forEach(o => { if (o.hi > 0) o.hi -= dt; }));
    this.birds.forEach(b => b.k = Math.min(1, b.k + dt / 1.8));
    this.falls = this.falls.filter(f => {
      f.k += dt / 1.25;
      const p = this.at(f.it.s, f.it), e = f.k * f.k * (3 - 2 * f.k), u = 1 - e;
      f.px = f.x * u * u + 2 * u * e * (f.x * .4 + p.x * .6 + f.w) + p.x * e * e;
      f.py = f.y * u * u + 2 * u * e * (p.y * .5 + 20) + p.y * e * e;
      if (Math.random() < .5) this.parts.push({ x:f.px, y:f.py, vx:(Math.random() - .5) * 30, vy:20, l:.7, m:.7, c:"#efc84a", r:4 });
      if (f.k >= 1 && f.word){ // もう咲いている花が育つ
        if (this.flowers.includes(f.it)){ f.it.way--; f.it.hi = 2.6; if (f.tag) this.rings.push({ x:p.x, y:p.y, k:0 }); this.burst(p.x, p.y, f.word.me); this.grow(f.it, f.word, f.tag); } return false; }
      if (f.k >= 1){ const isF = f.it.list; this.leaveNow(isF ? this.flowers : this.leaves, f.it); if (isF) this.fn++; else { this.n++; this.hist.push(f.it); } f.it.on = true; f.it.z = .3; f.it.v = 9; f.it.hi = 2.6; this.bv += .22; this.hop = Math.max(this.hop, 1);
        if (f.it.tag) this.rings.push({ x:p.x, y:p.y, k:0 });   // 札にお知らせが出るものだけ、丸で場所を見せる
        this.burst(p.x, p.y, f.it.me); this.check(); if (this.onLand) this.onLand(f.it); return false; }
      return true;
    });
    this.parts = this.parts.filter(p => { p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.leaf){ p.vx = Math.sin(this.t * 2.4 + p.r) * 46 + this.gust * 120; if (p.y > 8) return false; } else p.vy += 60 * dt; return p.l > 0; });
    if (!this.still && this.flowers.length && Math.random() < dt * .35 + Math.abs(this.gust) * dt * 5) this.petal();
  }
  burst(x, y, me){ const n = me ? 22 : 9; for (let i = 0; i < n; i++){ const a = i / n * 6.28, v = (me ? 150 : 90) + Math.random() * 60; this.parts.push({ x, y, vx:Math.cos(a) * v, vy:Math.sin(a) * v, l:.7, m:.7, c:me ? "#efc84a" : this.spark || "#e4b8b3", r:me ? 6 : 4 }); } }

  /* ---------- 枝の場所（風でゆれる） ---------- */

  /* ---------- 描く ---------- */
  static mix(a, b, k){ const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), C = p(b); return "#" + A.map((v, i) => Math.round(v + (C[i] - v) * k).toString(16).padStart(2, "0")).join(""); }
  put(sp, X, Y, r, s, flip){
    const k = this.k * this.d, x = this.cx, c = Math.cos(r) * s, i = Math.sin(r) * s, m = flip === -1 ? -1 : 1;
    x.setTransform(c * m, i * m, -i, c, this.ox * this.d + X * k, this.oy * this.d + Y * k);
    x.drawImage(sp.c, -sp.c.width / 3, -sp.c.height / 3, sp.c.width / 1.5, sp.c.height / 1.5);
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
  say(f){ if (f.told && f.list.length > 1) f.list.push(f.list.shift()); f.told = true; f.text = f.list[0].t; this.onFlower(f); }
  hot(f){ this.flowers.forEach(o => o.hot = o === f); if (f) f.v = 3; }
}
