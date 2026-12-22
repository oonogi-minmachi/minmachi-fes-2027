/* みんなで育てる木：切り絵ふうの景色と人、葉のゆれ。動きと数え方は tree.js、木の形と部品は sodatsu.js。
   きまり：1つの形は1色だけ。ふちどり、葉のすじ、影、重なりの明暗は入れない。景色はうすく、少なく。
   this.g は「いま何段階めか」（0=芽 1=若木 2=木 3=大きな木 4=花の木 5=実りの木。途中の数は、その間の形） */
class MinmachiKirie extends MinmachiTree {
  rootX(){ return this.W > this.H * 1.3 ? this.wideAt() : .5; }   // 木を立てる所（左から）。横長の画面では、左上の札をよけて右よりに
  box(){ return this.sign ? this.sign() : { r:0, b:0, top:0 }; }   // 左上の札の右はし・下はし
  // 葉のまとまり（丸）の場所と大きさ。段階ごとに [x, y, 半径]。さいごの「実りの木」だけは、画面に合わせて、はみ出すほど大きくする（big）
  static CROWN = [
    [[0,-80,0],[0,-80,0],[0,-80,0],[0,-80,0],[0,-80,0],[0,-80,0],[0,-80,0],[0,-80,0]],
    [[0,-255,0],[-34,-220,0],[34,-220,0],[-34,-190,0],[34,-190,0],[-17,-170,0],[17,-170,0],[0,-205,0]],
    [[0,-375,104],[-88,-332,86],[90,-340,82],[-96,-264,78],[96,-268,80],[-37,-234,66],[42,-234,66],[0,-304,102]],
    [[-10,-560,150],[-150,-505,120],[142,-520,122],[-188,-388,122],[188,-396,120],[-90,-320,108],[92,-322,108],[0,-430,160]],
    [[-8,-690,186],[-212,-622,164],[204,-644,164],[-304,-470,164],[304,-482,164],[-150,-372,150],[148,-374,150],[0,-530,226]],
    [[-20,-960,330],[-350,-870,290],[340,-895,290],[-575,-650,265],[575,-665,265],[-250,-505,215],[262,-508,215],[0,-700,380],[-505,-478,190],[515,-484,190],[0,-500,200]]
  ].map(c => { while (c.length < 11) c.push([c[7][0], c[7][1], 0]); return c; });
  static TRUNK = [[100, 7, 6], [222, 9, 6], [300, 31, 22], [400, 54, 38], [440, 74, 50], [560, 136, 92]];   // 幹の [高さ, 根もとの幅, 上の幅]（幅は半分）
  static GREEN = ["#80b9a0", "#80b9a0", "#8cc3a6", "#80b9a0", "#f3b3bd", "#74b096"];                        // 葉のまとまりの色（1色ずつ）
  static TWIG = [[.62, 1, 62, 46], [.74, -1, 60, 48], [.40, -1, 72, 50], [.30, 1, 74, 46]];   // 若木の枝 [幹のどこから, 左右, 横, 上]
  static COLORS = Object.assign({}, BOOTH_COLORS, { c6:"#dcecb4" });   // 若草色は、葉のまとまりと見分けられる明るさにする

  get gap(){ return 40; }
  get unit(){ return 1200; }
  build(){
    this.pos = [{ x2:0, y2:0 }]; this.puff = Array(11).fill(0); this.t = 0; this.gust = 0; this.bob = 0; this.C = MinmachiKirie.CROWN.slice(); this.wide = 1; this.perch = [0, 2, 1].map(c => ({ c })); }
  resize(){ super.resize(); this.ox = this.W * this.rootX(); this.oy = this.gy; const q = this.box(), key = [this.W, this.H, this.k, this.gy, q.b, q.top].map(Math.round).join() + this.k; if (this.sizeKey === key) return; const first = !this.sizeKey; this.sizeKey = key; this.place(); if (!first) this.restage(true); }
  // 「実りの木」の形：横は画面のはしから少しはみ出し、上は画面のいちばん上まで
  big(){
    const half = Math.max(this.ox, this.W - this.ox) / this.k, sx = Math.max(.6, Math.min(1.35, half * 1.08 / 840)), top = Math.min(1500, this.gy / this.k * .97), q = Math.sqrt(sx * (top - 290) / 1000); this.wide = Math.min(1.1, q);
    return MinmachiKirie.CROWN[5].map(([x, y, e]) => [x * sx, -290 + (y + 290) * (top - 290) / 1000, e * q]);
  }
  addBird(){ if (this.birds.length < 3) this.birds.push({ p:this.perch[this.birds.length], c:this.birds.length, k:this.still ? 1 : 0, ph:Math.random() * 6, dir:this.birds.length % 2 ? 1 : -1 }); }
  layout(){
    const g = Math.max(0, Math.min(5, this.g)), i = Math.min(4, Math.floor(g)), k = g - i, mix = (a, b) => a.map((v, j) => v + (b[j] - v) * k), w = this.still ? 0 : 1;
    this.S = this.sz * .9; const T5 = MinmachiKirie.TRUNK[5], tk = j => j < 5 ? MinmachiKirie.TRUNK[j] : [T5[0], T5[1] * this.wide, T5[2] * this.wide]; this.tr = mix(tk(i), tk(i + 1));
    this.cr = this.C[i].map((c, j) => { const kk = i === 1 ? Math.max(0, (k - .4) / .6) : k, q = c.map((v, m) => v + (this.C[i + 1][j][m] - v) * kk), h = -q[1] / 700, p = this.puff ? this.puff[j] : 0;
      return { x:q[0] * (1 - this.bob * .5) + w * (Math.sin(this.t * .9 + j) * 3 + this.gust * 34 * h), y:q[1] * (1 + this.bob) + w * Math.sin(this.t * 1.2 + j * 2) * 2, r:q[2] * (1 + this.bob * .5 + p * .1) }; });
    this.tip = { x:w * (Math.sin(this.t * 1.1) * 3 + this.gust * 26), y:-this.tr[0] * (1 + this.bob) };
    this.pos = [{ x2:this.cr[7].x, y2:g > 1.4 ? this.cr[7].y : this.tip.y }];
  }
  at(s, o){
    let x, y, a = 0;
    if (s.stem != null){ x = this.tip.x * s.stem * s.stem + s.side * s.d; y = this.tip.y * s.stem - (s.up || 0); }
    else { const c = this.cr[s.c]; x = c.x + s.u * c.r; y = c.y + s.v * c.r; }
    if (o && o.m < 1 && o.was){ const e = o.m * o.m * (3 - 2 * o.m), h = Math.sin(e * Math.PI) * 60; x = o.was.x + (x - o.was.x) * e; y = o.was.y + (y - o.was.y) * e - h; }
    return { x, y, a:-Math.PI / 2 };
  }
  step(dt){
    const n = this.n + this.fn; super.step(dt); if (this.puff) this.puff = this.puff.map(p => p * Math.exp(-dt * 4));
    if (this.n + this.fn !== n && !this.fast) [...this.leaves, ...this.flowers].forEach(o => { if (o.hi > 2.5 && o.s.c != null) this.puff[o.s.c] = 1; });
  }

  /* ---------- 絵の部品（すべて1色） ---------- */
  sprites(){
    const C = MinmachiKirie.COLORS, leaf = (x, col) => { x.fillStyle = col; x.fill(new Path2D("M-30 0C-16-20 12-20 32 0 12 20-16 20-30 0z")); };
    this.sl = {}; this.slm = {}; for (const k in C){ this.sl[k] = this.sprite(68, 44, x => leaf(x, C[k])); this.slm[k] = this.sprite(92, 58, x => { x.scale(1.34, 1.34); leaf(x, C[k]); }); }
    // 花は4つの姿：小さい花 → 大きい花 → 花びらが多い花 → 八重の花。どれも平らな色だけ
    const ring = (x, n, d, a, b, col, t = 0) => { x.fillStyle = col; for (let i = 0; i < n; i++){ const q = i * 2 * Math.PI / n - Math.PI / 2 + t; x.beginPath(); x.ellipse(Math.cos(q) * d, Math.sin(q) * d, a, b, q, 0, 7); x.fill(); } x.beginPath(); x.arc(0, 0, d * .8, 0, 7); x.fill(); };
    const eye = (x, r) => { x.fillStyle = "#efc84a"; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); };
    const C2 = [["#ef7f9b", "#ffd9dc"], ["#ffe1dc", "#ef8fa6"], ["#fff6ec", "#f7b6bf"]];
    this.sfl = [
      C2.map(([c]) => this.sprite(64, 64, x => { ring(x, 5, 16, 13.5, 10.5, c); eye(x, 7); })),
      C2.map(([c]) => this.sprite(90, 90, x => { ring(x, 5, 23, 19, 15, c); eye(x, 10); })),
      C2.map(([c]) => this.sprite(108, 108, x => { ring(x, 9, 32, 20, 11.5, c); eye(x, 13); })),
      C2.map(([c, d]) => this.sprite(126, 126, x => { ring(x, 11, 39, 22, 12, c); ring(x, 7, 17, 13, 8.5, d, .3); eye(x, 9); }))
    ];
    this.sf = this.sfl[0]; this.sfm = this.sf[0];
    this.sb = ["#efc84a", "#ef7f9b", "#7fb8e0"].map((c, i) => this.sprite(90, 60, x => { x.fillStyle = c; x.fill(new Path2D("M-38-4L-18 0C-14-10-2-13 6-12 8-20 24-21 27-10L37-6 27-3C26 11 12 17-2 16-14 15-20 9-24 5z")); x.fillStyle = ["#ef7f9b", "#efc84a", "#fff6ec"][i]; x.beginPath(); x.ellipse(0, 1, 11, 6, -.3, 0, 7); x.fill(); x.fillStyle = "#55260f"; x.beginPath(); x.arc(19, -10, 2.4, 0, 7); x.fill(); }));
  }
  sky(){ // [時刻, 空, 景色の色, 地面の線, 夜の濃さ]
    const K = [[5,"#d9d0dc","#cbbfcf","#7fa79a",.5],[7,"#fbf6ea","#f0e4d3","#80b9a0",0],[15.5,"#fbf6ea","#f0e4d3","#80b9a0",0],[17,"#fbe3cc","#f0cfb4","#83b096",.15],[18.2,"#8f88ab","#7f789c","#5f8d80",.85],[19,"#6f6a92","#625d85","#557f76",1],[29,"#6f6a92","#625d85","#557f76",1]];
    const h = this.hour < 5 ? this.hour + 24 : this.hour; let i = 0; while (i < K.length - 2 && h > K[i + 1][0]) i++;
    const A = K[i], C = K[i + 1], k = Math.max(0, Math.min(1, (h - A[0]) / (C[0] - A[0]))); return { c:[1, 2, 3].map(j => MinmachiTree.mix(A[j], C[j], k)), n:A[4] + (C[4] - A[4]) * k };
  }
  background(){
    const key = this.st + "/" + this.hour.toFixed(1) + this.W + "x" + this.H; if (this.bgKey === key) return; this.bgKey = key;
    const c = this.bg = this.bg || document.createElement("canvas"), W = this.W, H = this.H, base = this.gy, u = Math.min(W, H) / 100, st = this.st, V = W - this.side(); c.width = this.cv.width; c.height = this.cv.height;
    const x = c.getContext("2d"), { c:[sky, far, line], n } = this.sky(); this.night = n; this.line = line; x.scale(this.d, this.d); x.fillStyle = sky; x.fillRect(0, 0, W, H);
    const dot = (X, Y, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); };
    if (n > .4){ const R = MinmachiTree.rng(5); for (let i = 0; i < 20; i++) dot(R() * W, R() * base * .55, u * .35, "#f7ecc6"); }
    const p = Math.max(0, Math.min(1, (this.hour - 7) / 11)), moon = n > .85; dot(moon ? W * .82 : W * (.12 + .76 * p), moon ? H * .16 : base * (.60 - .44 * Math.sin(p * Math.PI)), u * 5.4, moon ? "#f7ecc6" : MinmachiTree.mix("#f6d98a", "#f2a77e", Math.min(1, n * 1.5)));
    // 遠くの町なみ：うすい1色の影絵。木が育つと、家がふえる
    x.fillStyle = far; const house = (X, w) => { const h = w * .62; x.beginPath(); x.moveTo(X, base); x.lineTo(X, base - h); x.lineTo(X - w * .1, base - h); x.lineTo(X + w / 2, base - h - w * .42); x.lineTo(X + w * 1.1, base - h); x.lineTo(X + w, base - h); x.lineTo(X + w, base); x.fill(); };
    const tx = V * .84, tw = u * 9.5, th = u * 7; x.fillRect(tx - tw * .7, base - th, tw * 1.4, th); x.beginPath(); x.moveTo(tx - tw * 1.2, base - th * .88); x.quadraticCurveTo(tx - tw * .62, base - th * 1.15, tx - tw * .42, base - th * 1.9); x.lineTo(tx + tw * .42, base - th * 1.9); x.quadraticCurveTo(tx + tw * .62, base - th * 1.15, tx + tw * 1.2, base - th * .88); x.fill();
    [[.05, 8], [.21, 7], [.13, 6], [.31, 7], [.64, 7]].slice(0, [0, 1, 2, 3, 4, 5][st]).forEach(([a, w]) => house(V * a, u * w));
    // 地面の線と、ところどころの草花
    x.fillStyle = line; x.fillRect(0, base, W, Math.max(3, u * .9));
    [.08, .93, .28, .74, .18, .62, .40].slice(0, [0, 1, 2, 3, 5, 7][st]).forEach((a, i) => { const X = V * a, Y = base + u * 8; x.fillStyle = line; x.fillRect(X - u * .25, Y - u * 2.4, u * .5, u * 2.4); dot(X, Y - u * 2.9, u * 1.05, (this.grass || ["#ef7f9b", "#efc84a", "#f2a77e"])[i % 3]); });
  }
  people(x, base){ // 木のまわりの人。平らな1色の服と、茶色の頭
    base(); const n = [1, 1, 2, 3, 4, 5][this.st], C = this.wear || ["#ef7f9b", "#7fb8e0", "#efc84a", "#f2a77e", "#c99ad0"], T = this.t;
    [[-190, 1], [200, .78], [-275, .8], [290, 1], [-360, 1]].slice(0, n).forEach(([X, s], i) => { const hop = this.still ? 0 : this.hop * Math.abs(Math.sin(T * 9 + i)) * 16; x.save(); x.translate(X * Math.min(1 + .5 * Math.max(0, this.g - 4), (this.W / this.k / 2 - 40) / 360, X > 0 ? ((this.W - this.side() - this.ox) / this.k - 40) / X : 9), -hop); x.scale(s * 1.15, s * 1.15); x.fillStyle = C[i]; x.beginPath(); x.moveTo(-9, -46); x.lineTo(9, -46); x.lineTo(19, 0); x.lineTo(-19, 0); x.closePath(); x.fill(); x.fillStyle = "#5a2a18"; x.beginPath(); x.arc(0, -58, 15, 0, 7); x.fill(); x.fillStyle = "#fbe6d6"; x.beginPath(); x.arc(0, -55, 11, 0, 7); x.fill(); x.restore(); });
  }
  labels(x, base){ // いま入った場所の輪。ブースの名前は、木にかからないように下の札に出す
    base(); x.strokeStyle = "#fffdf6"; for (const r of this.rings){ x.lineWidth = 9 * (1 - r.k) + 1; x.beginPath(); x.arc(r.x, r.y, 34 + 90 * r.k, 0, 7); x.stroke(); }
  }
}
