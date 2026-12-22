/* みんなで育てる木（絵と動き）。中身の設定は tree.html の上のほうにあります。
   - 葉1まい = スタンプ1こ（葉の色はブースの色）、花1つ = ひとこと1つ、小鳥1羽 = 全部集めた人1人
   - 絵は全部この場で描いているので、画像の読みこみはありません */
class MinmachiTree {
  static G = [.04, .17, .40, .62, .82, 1];      // 段階ごとの枝ののび
  static S = [.50, .54, .64, .77, .89, 1];      // 段階ごとの木の大きさ
  static L = [1.8, 1.4, 1.15, 1.04, .96, .92]; // 段階ごとの葉の大きさ（少ないうちは大きく）
  static LEAF = ["#dcebd6", "#dcebd6", "#dcebd6", "#c2dfb6", "#fbd3d8", "#fbe3a6"];   // 段階ごとの葉むらの色
  // 描く葉と花の数の上限（段階ごと）。これより多い分は、木が大きくなることと合計の数字で見せる。重なってごちゃっとしないように
  static CAP = [10, 14, 26, 42, 56, 66];
  static FCAP = [1, 2, 4, 6, 8, 10];
  constructor(canvas, opt){
    this.cv = canvas; this.cx = canvas.getContext("2d");
    this.at_ = opt.stages || [0, 10, 40, 100, 200, 350]; this.onStage = opt.onStage || (() => {}); this.pad = opt.pad || (() => 0); this.top = opt.top || (() => 0); this.sign = opt.sign;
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
    const limb = B.map((b, i) => b.d === 1 ? i : -1).filter(i => i >= 0);
    this.perch = [[0,.62],[1,.6],[3,.72],[2,.6],[5,.7],[4,.8],[1,.95],[0,.95],[3,.35]].map(([i, t]) => ({ i:limb[i], t }));
    // 葉と花のつく場所。段階ごとに、たがいにいちばん遠い所から順にえらぶ（葉どうし、葉と花が重ならない）
    this.still_ = this.still; this.still = true; this.ls = []; this.fs = [];
    MinmachiTree.G.forEach((g, st) => {
      const nl = MinmachiTree.CAP[st], nf = MinmachiTree.FCAP[st], P = [], pick = [];
      if (st === 0){ // 芽：茎の左右に1まいずつ
        this.ls.push([.70, .78, .46, .54, .94, 1.02, .24, .32].concat([.45, .67]).map((t, k) => ({ bi:0, t, o:(k % 2 ? 1 : -1) * (k > 7 ? 74 : 46), a:(k % 2 ? 1 : -1) * 1.05, s:1, ph:k }))); this.fs.push([{ bi:0, t:1.18, o:0, a:0, s:1, ph:0 }]); return; }
      this.g = Math.min(1, g + .04); this.sz = MinmachiTree.S[st]; this.layout();
      B.forEach((b, i) => { if (!b.d || this.pos[i].e < .45) return; for (let k = 0; k < 9; k++){ const s = { bi:i, t:r(b.d === 1 ? .6 : .2, 1.05), o:r(-46, 46), a:r(-.9, .9), s:r(.94, 1.08), ph:r(0, 6.28) }, q = this.at(s); P.push({ s, x:q.x, y:q.y, m:1e9 }); } });
      for (let i = 0; i < nl + nf && P.length; i++){ // 花は葉より広く場所をとる
        const c = i ? P.reduce((a, b) => b.m > a.m ? b : a) : P.reduce((a, b) => b.y < a.y ? b : a); pick.push(c.s); const w = i < nf ? 1.9 : 1;
        P.forEach(q => q.m = Math.min(q.m, Math.hypot(q.x - c.x, q.y - c.y) / w)); c.m = -1; }
      this.fs.push(pick.slice(0, nf)); this.ls.push(pick.slice(nf));
    });
    this.still = this.still_; this.g = .04; this.sz = .3;
  }
  /* ---------- 段階（芽 → 若木 → 木 → 大きな木 → 花の木 → お祭りの木） ---------- */
  stageOf(n){ let i = 0; while (i < this.at_.length - 1 && n >= this.at_[i + 1]) i++; return i; }
  goal(){ // 段階の中では少しずつ、段階が上がるときは大きく育つ
    const n = this.n, i = this.st, a = this.at_, end = a[i + 1] || a[i] * 1.6, p = Math.max(0, Math.min(1, (n - a[i]) / (end - a[i]))) * .5, V = (T => T[i] + ((T[i + 1] ?? T[i]) - T[i]) * p);
    return { g:V(MinmachiTree.G), s:V(MinmachiTree.S), l:V(MinmachiTree.L) };
  }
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
  // 絵はロゴ（切り文字）・会場マップ・スタンプにそろえる：1色のべたぬり、茶色の線、中の線は白。影とグラデーションは使わない
  sprites(){
    const leaf = (x, col, me) => {
      const p = new Path2D("M-25 0C-13-17 11-17 27 0 11 17-13 17-25 0z");
      x.lineJoin = "round";
      if (me){ x.strokeStyle = "#55260f"; x.lineWidth = 7; x.stroke(p); x.strokeStyle = "#efc84a"; x.lineWidth = 3; }
      else { x.strokeStyle = this.pale; x.lineWidth = 3; }
      x.stroke(p); x.fillStyle = col; x.fill(p);
      x.strokeStyle = "#fff"; x.lineWidth = 2; x.lineCap = "round"; x.beginPath(); x.moveTo(-15, 0); x.lineTo(15, 0); x.stroke();
    };
    this.sl = {}; this.slm = {};
    for (const k in BOOTH_COLORS){ this.sl[k] = this.sprite(62, 42, x => leaf(x, BOOTH_COLORS[k])); this.slm[k] = this.sprite(68, 48, x => leaf(x, BOOTH_COLORS[k], true)); }
    const flower = (x, col, me) => {
      const petal = () => { for (let i = 0; i < 5; i++){ const a = i * Math.PI * .4 - Math.PI / 2; x.moveTo(Math.cos(a) * 14 + 12, Math.sin(a) * 14); x.arc(Math.cos(a) * 14, Math.sin(a) * 14, 12, 0, 7); } };
      x.strokeStyle = me ? "#efc84a" : "#55260f"; x.lineWidth = me ? 9 : 4.5; x.beginPath(); petal(); x.stroke();
      if (me){ x.strokeStyle = "#55260f"; x.lineWidth = 3; x.beginPath(); petal(); x.stroke(); }
      x.fillStyle = col; x.beginPath(); petal(); x.fill(); x.beginPath(); x.arc(0, 0, 12, 0, 7); x.fill();
      x.fillStyle = "#efc84a"; x.beginPath(); x.arc(0, 0, 6, 0, 7); x.fill();
    };
    this.sf = ["#ffd3d9", "#ffffff", "#f4a9b8"].map(c => this.sprite(62, 62, x => flower(x, c)));
    this.sfm = this.sprite(68, 68, x => flower(x, "#ffd3d9", true));
    this.sb = ["#7fb8e0", "#f2a77e", "#7fc4a8", "#ef8fa6"].map(c => this.sprite(80, 60, x => {
      const b = new Path2D("M-34-5L-18 1C-14-9-2-13 6-12 8-20 24-21 27-10L36-6 27-3C26 11 12 17-2 16-14 15-20 9-22 3z");
      x.strokeStyle = "#55260f"; x.lineWidth = 4.5; x.lineJoin = "round"; x.stroke(b); x.fillStyle = c; x.fill(b);
      x.strokeStyle = "#fff"; x.lineWidth = 2.5; x.lineCap = "round"; x.beginPath(); x.moveTo(-9, 1); x.quadraticCurveTo(-1, 9, 9, 2); x.stroke();
      x.fillStyle = "#55260f"; x.beginPath(); x.arc(19, -10, 2.4, 0, 7); x.fill();
    }));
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
  addBird(){ if (this.birds.length < 5) this.birds.push({ p:this.perch[this.birds.length], c:this.birds.length % 4, k:this.still ? 1 : 0, ph:Math.random() * 6, dir:this.birds.length % 2 ? -1 : 1 }); }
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
  petal(){ const f = this.flowers[Math.floor(Math.random() * this.flowers.length)], p = this.at(f.s); this.parts.push({ leaf:1, x:p.x, y:p.y, vx:0, vy:46 + Math.random() * 26, l:12, m:12, c:["#ffd3d9", "#ffffff", "#f4a9b8"][f.c], r:Math.random() * 6 }); }
  burst(x, y, me){ const n = me ? 22 : 9; for (let i = 0; i < n; i++){ const a = i / n * 6.28, v = (me ? 150 : 90) + Math.random() * 60; this.parts.push({ x, y, vx:Math.cos(a) * v, vy:Math.sin(a) * v, l:.7, m:.7, c:me ? "#efc84a" : this.spark || "#e4b8b3", r:me ? 6 : 4 }); } }

  /* ---------- 枝の場所（風でゆれる） ---------- */
  layout(){
    const S = this.S = this.sz * (1 + this.bob), t = this.t, B = this.br, wind = this.still ? 0 : 1, g = this.g;
    this.pos = B.map(() => null);
    B.forEach((b, i) => {
      const f = b.d === 0 ? 1 : Math.max(0, Math.min(1, (g - b.b) / .22)), e = f * (2 - f);
      let x = 0, y = 0, a = -Math.PI / 2;
      if (b.p >= 0){ const q = this.pos[b.p], u = Math.min(1, b.t); x = q.x + (q.x2 - q.x) * u + q.nx * q.c * 4 * u * (1 - u); y = q.y + (q.y2 - q.y) * u + q.ny * q.c * 4 * u * (1 - u); a = q.a + b.a; }
      a += wind * (Math.sin(t * (1.1 + b.d * .25) + b.ph) * .012 * b.d + this.gust * .05 * b.d);
      const L = b.len * S * e, x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L;
      this.pos[i] = { x, y, x2, y2, a, e, nx:-Math.sin(a), ny:Math.cos(a), c:b.cv * L * .5, w:b.w * S * (.35 + .65 * e) * (.30 + .70 * this.g) };
    });
  }
  at(s, o){
    const q = this.pos[s.bi], u = Math.min(1.2, s.t), w = s.o * (.5 + .5 * this.sz);
    let x = q.x + (q.x2 - q.x) * u + q.nx * (q.c * 4 * u * (1 - u) + w), y = q.y + (q.y2 - q.y) * u + q.ny * (q.c * 4 * u * (1 - u) + w);
    if (o && o.m < 1 && o.was){ const e = o.m * o.m * (3 - 2 * o.m), h = Math.sin(e * Math.PI) * 60; x = o.was.x + (x - o.was.x) * e; y = o.was.y + (y - o.was.y) * e - h; }
    return { x, y, a:q.a };
  }

  /* ---------- 描く ---------- */
  static mix(a, b, k){ const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), C = p(b); return "#" + A.map((v, i) => Math.round(v + (C[i] - v) * k).toString(16).padStart(2, "0")).join(""); }
  sky(){ // [時刻, 空, 地面と葉むら, 家, 屋根, 窓, 夜の濃さ]。1つの面は1色だけ
    const K = [[5,"#c9bfd6","#c3cfc4","#f1e6e6","#d3a19b","#ffe9a8",.6],[8,"#fdeee6","#dcebd6","#ffffff","#e4b8b3","#fdf3ee",0],[15,"#fdf3ee","#dcebd6","#ffffff","#e4b8b3","#fdf3ee",0],
      [16.6,"#fbd9c4","#d6dfc0","#fff6ee","#dda59d","#fff1b8",.15],[18,"#a99bbd","#a9b8a8","#e9dfe6","#b98a90","#ffe08a",.8],[19,"#7d7599","#94a698","#d9d0dd","#a87d88","#ffe08a",1],[29,"#7d7599","#94a698","#d9d0dd","#a87d88","#ffe08a",1]];
    const h = this.hour < 5 ? this.hour + 24 : this.hour; let i = 0;
    while (i < K.length - 2 && h > K[i + 1][0]) i++;
    const A = K[i], C = K[i + 1], k = Math.max(0, Math.min(1, (h - A[0]) / (C[0] - A[0])));
    return { c:[1,2,3,4,5].map(j => MinmachiTree.mix(A[j], C[j], k)), n:A[6] + (C[6] - A[6]) * k };
  }
  background(){
    const key = this.st + "/" + this.hour.toFixed(1) + this.W + "x" + this.H;
    if (this.bgKey === key) return; this.bgKey = key;
    const c = this.bg = this.bg || document.createElement("canvas"), W = this.W, H = this.H, gy = this.gy, INK = "#55260f";
    c.width = this.cv.width; c.height = this.cv.height;
    const x = c.getContext("2d"); x.scale(this.d, this.d);
    const { c:[sky, green, wall, roof, win], n } = this.sky(); this.night = n;
    const crown = MinmachiTree.mix(MinmachiTree.LEAF[this.st], this.st >= 5 ? "#c9925e" : "#7f8aa0", n * .42), st = this.st;
    if (this.pale !== crown){ this.pale = crown; this.sprites(); }   // 葉のまわりは葉むらと同じ色でふちどる
    x.fillStyle = sky; x.fillRect(0, 0, W, H);
    const R = MinmachiTree.rng(5), u = Math.min(W, H) / 100, lw = Math.max(1.6, u * .36), base = gy - u * 1.5;
    x.strokeStyle = INK; x.lineWidth = lw; x.lineJoin = x.lineCap = "round";
    const shape = (col, f) => { x.beginPath(); f(); x.fillStyle = col; x.fill(); x.stroke(); };
    if (n > .4){ x.fillStyle = "#fff1b8"; for (let i = 0; i < 26; i++){ x.beginPath(); x.arc(R() * W, R() * base * .6, u * .32, 0, 7); x.fill(); } }
    // 太陽か月（まるい判子のように）。1日かけて左から右へ
    const p = Math.max(0, Math.min(1, (this.hour - 7) / 11)), moon = n > .85, sx = moon ? W * .8 : W * (.1 + .8 * p), sy = moon ? H * .16 : base * (.62 - .46 * Math.sin(p * Math.PI)), r = u * 6;
    x.fillStyle = moon ? "#fff1b8" : MinmachiTree.mix("#efc84a", "#f08f6b", Math.min(1, n * 1.5)); x.beginPath(); x.arc(sx, sy, r, 0, 7); x.fill();
    x.save(); x.strokeStyle = "#fff"; x.lineWidth = lw; x.setLineDash([lw * 2.2, lw * 2.2]); x.beginPath(); x.arc(sx, sy, r * .8, 0, 7); x.stroke(); x.restore();
    // 雲
    x.fillStyle = MinmachiTree.mix("#ffffff", "#978fb0", n);
    [[.17,.24,1],[.74,.15,1.2],[.92,.36,.8]].forEach(([a, b, s]) => { const X = a * W, Y = b * H, q = u * 3.4 * s; x.beginPath(); x.moveTo(X - q * 2, Y + q); x.arc(X - q * 1.6, Y, q, Math.PI / 2, -Math.PI / 2); x.arc(X, Y - q * .7, q * 1.35, Math.PI * 1.1, -.2); x.arc(X + q * 1.8, Y, q, -Math.PI / 2, Math.PI / 2); x.closePath(); x.fill(); });
    // 町なみ：会場マップと同じ、茶色の線の家。木が育つと、まわりの家もふえる
    const house = (X, w, h) => { shape(wall, () => x.rect(X, base - h, w, h + u)); shape(roof, () => { x.moveTo(X - w * .14, base - h); x.lineTo(X + w * .5, base - h - w * .46); x.lineTo(X + w * 1.14, base - h); x.closePath(); }); shape(win, () => x.rect(X + w * .32, base - h * .66, w * .36, h * .36)); };
    const tx = W * .82, tw = u * 10, th = u * 7, H_ = [];
    for (let X = -u * 2; X < W;){ const w = u * (6 + R() * 3), h = u * (4.5 + R() * 3); if (Math.abs(X + w / 2 - tx) > u * 17 && Math.abs(X + w / 2 - W / 2) > u * 11) H_.push([X, w, h]); X += w * (1.5 + R() * .9); }
    H_.filter((_, i) => st >= 3 || (st === 2 && i % 2 === 0) || (st === 1 && i % 4 === 0)).forEach(a => house(...a));
    // お寺（マップの本堂と同じ色）
    const tera = MinmachiTree.mix("#dcebe8", "#a9b4c4", n);
    shape(wall, () => x.rect(tx - tw * .7, base - th, tw * 1.4, th + u));
    for (let i = -1; i <= 1; i++) shape(win, () => x.rect(tx + i * tw * .44 - tw * .13, base - th * .72, tw * .26, th * .72 + u));
    shape(tera, () => { x.moveTo(tx - tw * 1.2, base - th * .88); x.quadraticCurveTo(tx - tw * .62, base - th * 1.15, tx - tw * .42, base - th * 1.95); x.lineTo(tx + tw * .42, base - th * 1.95); x.quadraticCurveTo(tx + tw * .62, base - th * 1.15, tx + tw * 1.2, base - th * .88); x.closePath(); });
    // 地面
    x.fillStyle = green; x.fillRect(0, base, W, H - base); x.beginPath(); x.moveTo(0, base); x.lineTo(W, base); x.stroke();
    // 地面の草と花。段階ごとにふえる
    const gp = [], gc = ["#ef8fa6", "#efc84a", "#ffffff", "#7fb8e0", "#c99ad0"];
    for (let i = 0; i < 200; i++){
      const X = R() * W, Y = base + u * 9 + R() * Math.max(u * 3, H - base - u * 11), f = R(), s = u * 1.1, col = gc[i % 5];
      if (gp.length >= [6, 10, 16, 24, 32, 40][st] || gp.some(q => Math.abs(q[0] - X) < u * 4 && Math.abs(q[1] - Y) < u * 5)) continue; gp.push([X, Y]);
      x.lineWidth = lw * .8; x.beginPath();
      if (f < [0, .15, .4, .55, .7, .8][st]){ x.moveTo(X, Y); x.lineTo(X, Y - s * 1.8); x.stroke(); x.beginPath(); x.arc(X, Y - s * 2.4, s * .85, 0, 7); x.fillStyle = col; x.fill(); x.stroke(); }
      else { x.save(); x.strokeStyle = MinmachiTree.mix(green, INK, .35); x.moveTo(X - s * .8, Y - s); x.lineTo(X, Y); x.lineTo(X + s * .8, Y - s); x.stroke(); x.restore(); }
      x.lineWidth = lw;
    }
    // お祭りのかざり：大きな木になると旗、花の木になるとちょうちん
    if (st >= 3){
      const y0 = base - u * (st >= 5 ? 27 : 22), poles = [W * .03, W * .97], sag = u * 9, Y = t => y0 + sag * 4 * t * (1 - t), n_ = Math.max(10, Math.round(W / (u * 8)));
      poles.forEach(X => { x.lineWidth = lw * 1.6; x.beginPath(); x.moveTo(X, base + u * 2); x.lineTo(X, y0 - u * 2); x.stroke(); x.lineWidth = lw; });
      x.beginPath(); for (let i = 0; i <= 40; i++) x.lineTo(poles[0] + (poles[1] - poles[0]) * i / 40, Y(i / 40)); x.stroke();
      const cs = ["#ef8fa6", "#7fb8e0", "#efc84a", "#7fc4a8", "#c99ad0", "#f2a77e"];
      for (let i = 0; i < n_; i++){ const t = (i + .5) / n_, X = poles[0] + (poles[1] - poles[0]) * t, y = Y(t), q = u * 1.7;
        if (st === 3 || i % 2) shape(cs[i % 6], () => { x.moveTo(X - q, y); x.lineTo(X + q, y); x.lineTo(X, y + q * 2.1); x.closePath(); });
        else { shape(n > .3 ? "#ffd36b" : "#f08f6b", () => x.ellipse(X, y + q * 2, q * 1.25, q * 1.5, 0, 0, 7)); x.fillStyle = INK; x.fillRect(X - q * .6, y + q * .3, q * 1.2, q * .4); x.fillRect(X - q * .6, y + q * 3.3, q * 1.2, q * .4); } }
    }
  }
  draw(){
    this.background(); this.layout();
    const x = this.cx, k = this.k, d = this.d, g = this.g, INK = "#55260f";
    x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(this.bg, 0, 0);
    const ox = this.W * (this.W > this.H * 1.3 ? .56 : .5), oy = this.gy; this.ox = ox; this.oy = oy;   // 横長の画面では、左上の札とはなす
    const base = () => x.setTransform(k * d, 0, 0, k * d, ox * d, oy * d);
    base();
    const S = this.S;
    // うしろの葉むら：1色の面と、まわりの茶色の線（マップの部屋と同じ線）
    const n = this.night || 0, B = this.br, line = Math.max(3.4, 1.6 / k);
    [[line, INK], [0, this.pale]].forEach(([o, c]) => {
      x.fillStyle = c; x.beginPath();
      if (this.st > 1) B.forEach((b, i) => { if (b.d < 2) return; const q = this.pos[i]; if (q.e <= .12) return; const r = (b.d === 2 ? 82 : 68) * q.e * S + o; x.moveTo(q.x2 + r, q.y2); x.arc(q.x2, q.y2, r, 0, 7); });
      x.fill();
    });
    // 幹と枝：ロゴの切り文字と同じ茶色のべたぬり
    x.fillStyle = INK;
    for (let i = B.length - 1; i >= 0; i--){
      const b = B[i], q = this.pos[i]; if (q.e <= .01 || (b.d && this.st === 0)) continue;
      const w0 = q.w / 2 * .82, w1 = w0 * (b.d === 0 ? .62 : .42), mx = (q.x + q.x2) / 2 + q.nx * q.c * 2, my = (q.y + q.y2) / 2 + q.ny * q.c * 2, wm = (w0 + w1) / 2;
      x.beginPath(); x.moveTo(q.x + q.nx * w0, q.y + q.ny * w0); x.quadraticCurveTo(mx + q.nx * wm, my + q.ny * wm, q.x2 + q.nx * w1, q.y2 + q.ny * w1);
      x.arc(q.x2, q.y2, w1, q.a + Math.PI / 2, q.a - Math.PI / 2, true);
      x.quadraticCurveTo(mx - q.nx * wm, my - q.ny * wm, q.x - q.nx * w0, q.y - q.ny * w0); if (b.d) x.arc(q.x, q.y, w0, q.a - Math.PI / 2, q.a + Math.PI / 2, true); x.fill();
    }
    const tw = 30 * S * (.30 + .70 * g); // 根もと
    x.beginPath(); x.moveTo(-tw * .5, -150 * S); x.quadraticCurveTo(-tw * .98, -24 * S, -tw * 2.2, 4); x.lineTo(tw * 2.2, 4); x.quadraticCurveTo(tw * .98, -24 * S, tw * .5, -150 * S); x.closePath(); x.fill();
    // 葉
    const T = this.t, W = this.still ? 0 : 1, gu = this.gust;
    const lf = this.lf, one = l => { const p = this.at(l.s, l), r = p.a + l.s.a + W * (Math.sin(T * 1.7 + l.s.ph) * .09 + gu * Math.sin(T * 13 + l.s.ph) * .35 + gu * .3); this.put((l.me ? this.slm : this.sl)[l.c], p.x, p.y, r, (l.z_ ?? l.z) * l.s.s * lf * (l.me ? 1.1 + .06 * Math.sin(T * 3) : 1) * (l.hi > 0 ? 1 + .75 * Math.min(1, l.hi / .5) : 1)); };
    for (const o of this.out){ if (o.l.list){ const p = this.at(o.l.s); this.put(this.sf[o.l.c], p.x, p.y, 0, o.k); } else { o.l.z_ = o.k; o.l.hi = 0; one(o.l); } }
    for (const l of this.leaves) if (l.on && l.z > 0 && !l.me && !(l.hi > 0)) one(l);
    for (const f of this.flowers){ if (!f.on || f.z <= 0) continue; const p = this.at(f.s, f); f.px = p.x; f.py = p.y; this.put(f.me ? this.sfm : this.sf[f.c], p.x, p.y, W * Math.sin(T * 1.2 + f.s.ph) * .12 + f.s.a * .4, f.z * f.s.s * (.45 + .5 * lf) * [1, 1.2, 1.35, 1.5][this.lv(f)] * (f.hot || f.hi > 0 ? 1.25 : 1)); }
    // 実（お祭りの木になったら）。外がわの枝先にだけ、はなしてつける
    if (this.st >= 5){ base(); this.fruit = this.fruit || (() => { const c = B.map((b, i) => ({ i, ...this.pos[i], m:1e9 })).filter((q, _, a) => B[q.i].d === 3 && !this.flowers.some(f => Math.hypot(this.at(f.s).x - q.x2, this.at(f.s).y - q.y2) < 70) && !this.perch.slice(0, 5).some(p => { const v = this.pos[p.i]; return Math.hypot(v.x + (v.x2 - v.x) * p.t - q.x2, v.y + (v.y2 - v.y) * p.t - 50 - q.y2) < 95; })), out = []; while (out.length < 9 && c.length){ const b = c.reduce((a, q) => q.m > a.m || (q.m === a.m && q.y2 > a.y2) ? q : a); out.push(b.i); c.forEach(q => q.m = Math.min(q.m, Math.hypot(q.x2 - b.x2, q.y2 - b.y2))); } return out; })();
      this.fruit.slice(0, 4 + Math.floor((this.n - this.at_[5]) / 20)).forEach(i => { const q = this.pos[i], X = q.x2, Y = q.y2 + 30 + (W ? Math.sin(T * 1.4 + i) * 2 : 0); x.strokeStyle = INK; x.lineWidth = 4; x.beginPath(); x.moveTo(q.x2, q.y2); x.lineTo(X, Y - 14); x.stroke(); x.fillStyle = "#e8765a"; x.beginPath(); x.arc(X, Y, 20, 0, 7); x.fill(); x.stroke(); x.strokeStyle = "#fff"; x.lineWidth = 3; x.beginPath(); x.arc(X, Y, 12, 3.4, 4.6); x.stroke(); }); }
    for (const l of this.leaves) if (l.on && l.z > 0 && (l.me || l.hi > 0)) one(l);   // 自分の葉と、いま入った葉は、いちばん手前に大きく
    // 小鳥
    for (const b of this.birds){ const q = this.pos[b.p.i], u = b.p.t, X = q.x + (q.x2 - q.x) * u + q.nx * q.c * 4 * u * (1 - u), Y = q.y + (q.y2 - q.y) * u + q.ny * q.c * 4 * u * (1 - u) - 18 - q.w * .3, e = 1 - Math.pow(1 - b.k, 3), hop = b.k < 1 ? 0 : Math.max(0, Math.sin(T * 1.3 + b.ph) - .93) * 170;
      const fx = b.dir * -620 * (1 - e), fy = -260 * (1 - e) + (b.k < 1 ? Math.sin(b.k * 40) * 8 : 0); this.put(this.sb[b.c], X + fx, Y + fy - hop, 0, 1.05, b.dir); }
    base();
    // 飛んでくる葉
    for (const f of this.falls) this.put(f.sp, f.px || 0, f.py || 0, f.r + f.k * 9, Math.max(1.5, lf * 1.2));
    base();
    for (const p of this.parts){ x.fillStyle = p.c; if (p.leaf){ x.globalAlpha = Math.min(1, p.l / p.m * 1.6); x.save(); x.translate(p.x, p.y); x.rotate(T * 2 + p.r); x.beginPath(); x.ellipse(0, 0, 9, 5.5, 0, 0, 7); x.fill(); x.restore(); x.globalAlpha = 1; } else { x.beginPath(); x.arc(p.x, p.y, p.r * Math.max(.2, p.l / p.m), 0, 7); x.fill(); } }
    this.people(x, base);
    // いま入った場所の輪（名前は、木にかからないように下の札に出す）
    base(); x.strokeStyle = INK; for (const r of this.rings){ x.lineWidth = 7 * (1 - r.k) + 1; x.beginPath(); x.arc(r.x, r.y, 30 + 90 * r.k, 0, 7); x.stroke(); }
  }
  put(sp, X, Y, r, s, flip){
    const k = this.k * this.d, x = this.cx, c = Math.cos(r) * s, i = Math.sin(r) * s, m = flip === -1 ? -1 : 1;
    x.setTransform(c * m, i * m, -i, c, this.ox * this.d + X * k, this.oy * this.d + Y * k);
    x.drawImage(sp.c, -sp.c.width / 3, -sp.c.height / 3, sp.c.width / 1.5, sp.c.height / 1.5);
  }
  // 木のまわりに集まる人（葉がふえると少しずつふえる）
  people(x, base){
    base();
    const n = [1, 2, 4, 6, 8, 10][this.st], C = ["#ef8fa6","#7fb8e0","#efc84a","#7fc4a8","#c99ad0","#f2a77e"], T = this.t, wide = Math.min(430, this.W / this.k * .44);
    x.strokeStyle = "#55260f"; x.lineJoin = x.lineCap = "round";
    for (let i = 0; i < n; i++){
      const side = i % 2 ? 1 : -1, X = side * (115 + (Math.floor(i / 2) + .5) * (wide - 100) / 5 + Math.sin(T * .35 + i * 2) * (this.still ? 0 : 12)), Y = 40 + (i * 37 % 26), s = i % 3 === 1 ? .74 : 1, j = this.still ? 0 : this.hop * Math.abs(Math.sin(T * 9 + i)) * 16;
      x.save(); x.translate(X, Y - j); x.scale(s, s); x.lineWidth = 3.6;
      if (j > 4){ x.beginPath(); x.moveTo(-8, -36); x.lineTo(-19, -54); x.moveTo(8, -36); x.lineTo(19, -54); x.stroke(); }
      x.fillStyle = C[i % 6]; x.beginPath(); x.moveTo(-8, -44); x.lineTo(8, -44); x.lineTo(16, 0); x.lineTo(-16, 0); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = "#fff"; x.beginPath(); x.arc(0, -56, 13, 0, 7); x.fill(); x.stroke();
      x.fillStyle = "#55260f"; x.beginPath(); x.arc(0, -56, 13, Math.PI * 1.02, Math.PI * 1.98); x.closePath(); x.fill();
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
  say(f){ if (f.told && f.list.length > 1) f.list.push(f.list.shift()); f.told = true; f.text = f.list[0].t; this.onFlower(f); }
  hot(f){ this.flowers.forEach(o => o.hot = o === f); if (f) f.v = 3; }
}
