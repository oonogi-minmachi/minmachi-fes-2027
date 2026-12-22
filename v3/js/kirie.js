/* みんなで育てる木：切り絵の絵柄。動きと数え方は tree.js（線画の絵柄）と同じで、絵だけをかえている。
   きまり：1つの形は1色だけ。ふちどり、葉のすじ、影、重なりの明暗は入れない。景色はうすく、少なく。
   this.g は「いま何段階めか」（0=芽 1=若木 2=木 3=大きな木 4=花の木 5=実りの木。途中の数は、その間の形） */
class MinmachiKirie extends MinmachiTree {
  // 葉のまとまり（丸）の場所と大きさ。段階ごとに [x, y, 半径] が8つ
  static CROWN = [
    [[0,-90,0],[0,-90,0],[0,-90,0],[0,-90,0],[0,-90,0],[0,-90,0],[0,-90,0],[0,-90,0]],
    [[0,-300,0],[-40,-260,0],[40,-260,0],[-40,-220,0],[40,-220,0],[-20,-200,0],[20,-200,0],[0,-240,0]],
    [[0,-420,112],[-96,-372,92],[98,-380,88],[-104,-296,84],[104,-300,86],[-40,-262,70],[46,-262,70],[0,-340,110]],
    [[-10,-560,150],[-150,-505,120],[142,-520,122],[-188,-388,122],[188,-396,120],[-90,-320,108],[92,-322,108],[0,-430,160]],
    [[-8,-632,168],[-186,-572,146],[178,-590,146],[-262,-430,146],[262,-442,146],[-128,-344,134],[126,-346,134],[0,-486,200]],
    [[-6,-664,176],[-206,-610,158],[200,-626,158],[-300,-450,164],[300,-464,164],[-146,-350,150],[148,-352,150],[0,-510,226]]
  ];
  static TRUNK = [[112, 7, 6], [262, 10, 6], [330, 34, 24], [400, 54, 38], [430, 70, 48], [450, 84, 56]];   // 幹の [高さ, 根もとの幅, 上の幅]（幅は半分）
  static GREEN = ["#80b9a0", "#80b9a0", "#8cc3a6", "#80b9a0", "#f3b3bd", "#74b096"];                        // 葉のまとまりの色（1色ずつ）
  static TWIG = [[.62, 1, 62, 46], [.74, -1, 60, 48], [.40, -1, 72, 50], [.30, 1, 74, 46]];   // 若木の枝 [幹のどこから, 左右, 横, 上]
  static LEAF_N = [6, 8, 12, 16, 18, 20]; static FLOWER_N = [0, 1, 3, 5, 9, 9]; static SIZE = [.74, 1.0, .9, .92, .94, .96];
  static COLORS = Object.assign({}, BOOTH_COLORS, { c6:"#dcecb4" });   // 若草色は、葉のまとまりと見分けられる明るさにする

  build(){
    const R = MinmachiTree.rng(41), r = (a, b) => a + (b - a) * R(); this.pos = [{ x2:0, y2:0 }]; this.puff = Array(8).fill(0); this.t = 0; this.gust = 0; this.bob = 0;
    const mk = o => Object.assign({ a:r(-.7, .7), s:r(.94, 1.08), ph:r(0, 6.28) }, o);
    this.ls = []; this.fs = [];
    MinmachiKirie.CROWN.forEach((C, st) => {
      const nl = MinmachiKirie.LEAF_N[st], nf = Math.max(1, MinmachiKirie.FLOWER_N[st]);
      if (st < 2){ // 芽と若木は、茎の左右につく
        this.ls.push(st ? MinmachiKirie.TWIG.flatMap(([t, sd, d, up]) => [mk({ stem:t, side:sd, d:d + 14, up:up + 14, a:sd * .8 })]).concat(MinmachiKirie.TWIG.map(([t, sd, d, up]) => mk({ stem:t, side:sd, d:d * .5 + 16, up:up * .5 - 16, a:sd * 1.75 })))
          : [.62, .50, .38, .26, .74, .14].map((t, k) => mk({ stem:t, side:k % 2 ? 1 : -1, d:22, up:13, a:(k % 2 ? 1 : -1) * .95 }))); this.fs.push([mk({ stem:st ? 1.16 : 1.35, side:0, d:0, a:0 })]); return; }
      const P = [], pick = [];
      C.forEach(([x, y, q], c) => { for (let k = 0; k < 26; k++){ const a = r(0, 6.28), d = Math.sqrt(R()) * .78; P.push({ s:mk({ c, u:Math.cos(a) * d, v:Math.sin(a) * d }), x:x + Math.cos(a) * d * q, y:y + Math.sin(a) * d * q, m:1e9 }); } });
      for (let i = 0; i < nl + nf; i++){ const c = i ? P.reduce((a, b) => b.m > a.m ? b : a) : P.reduce((a, b) => b.y < a.y ? b : a); pick.push(c.s); P.forEach(q => q.m = Math.min(q.m, Math.hypot(q.x - c.x, q.y - c.y))); c.m = -1; }
      const F = pick.filter((_, i) => i % Math.max(2, Math.floor((nl + nf) / nf)) === 1).slice(0, nf); this.fs.push(F); this.ls.push(pick.filter(s => !F.includes(s)));
      if (st === 5){ const s = P.reduce((a, b) => b.m > a.m ? b : a); this.fruit = []; for (let i = 0; i < 6; i++){ const c = P.reduce((a, b) => b.m > a.m ? b : a); this.fruit.push(c.s); P.forEach(q => q.m = Math.min(q.m, Math.hypot(q.x - c.x, q.y - c.y))); c.m = -1; } }
    });
    this.perch = [0, 2, 1].map(c => ({ c }));
  }
  goal(){ const n = this.n, i = this.st, a = this.at_, end = a[i + 1] || a[i] * 1.6; return { g:i + Math.max(0, Math.min(1, (n - a[i]) / (end - a[i]))) * (i < 5 ? .3 : 0), s:1, l:MinmachiKirie.SIZE[i] }; }
  addBird(){ if (this.birds.length < 3) this.birds.push({ p:this.perch[this.birds.length], c:this.birds.length, k:this.still ? 1 : 0, ph:Math.random() * 6, dir:this.birds.length % 2 ? 1 : -1 }); }
  layout(){
    const g = Math.max(0, Math.min(5, this.g)), i = Math.min(4, Math.floor(g)), k = g - i, mix = (a, b) => a.map((v, j) => v + (b[j] - v) * k), w = this.still ? 0 : 1;
    this.S = this.sz * .9; this.tr = mix(MinmachiKirie.TRUNK[i], MinmachiKirie.TRUNK[i + 1]);
    this.cr = MinmachiKirie.CROWN[i].map((c, j) => { const kk = i === 1 ? Math.max(0, (k - .4) / .6) : k, q = c.map((v, m) => v + (MinmachiKirie.CROWN[i + 1][j][m] - v) * kk), h = -q[1] / 700, p = this.puff ? this.puff[j] : 0;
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
    const flower = (x, col, z = 1) => { x.scale(z, z); x.fillStyle = col; for (let i = 0; i < 5; i++){ const a = i * Math.PI * .4 - Math.PI / 2; x.beginPath(); x.ellipse(Math.cos(a) * 15, Math.sin(a) * 15, 12.5, 9.5, a, 0, 7); x.fill(); } x.beginPath(); x.arc(0, 0, 9, 0, 7); x.fill(); x.fillStyle = "#efc84a"; x.beginPath(); x.arc(0, 0, 6.5, 0, 7); x.fill(); };
    this.sf = ["#ef7f9b", "#ffe1dc", "#fff6ec"].map(c => this.sprite(62, 62, x => flower(x, c))); this.sfm = this.sprite(82, 82, x => flower(x, "#ef7f9b", 1.3));
    this.sb = ["#efc84a", "#ef7f9b", "#7fb8e0"].map((c, i) => this.sprite(90, 60, x => { x.fillStyle = c; x.fill(new Path2D("M-38-4L-18 0C-14-10-2-13 6-12 8-20 24-21 27-10L37-6 27-3C26 11 12 17-2 16-14 15-20 9-24 5z")); x.fillStyle = ["#ef7f9b", "#efc84a", "#fff6ec"][i]; x.beginPath(); x.ellipse(0, 1, 11, 6, -.3, 0, 7); x.fill(); x.fillStyle = "#55260f"; x.beginPath(); x.arc(19, -10, 2.4, 0, 7); x.fill(); }));
  }
  sky(){ // [時刻, 空, 景色の色, 地面の線, 夜の濃さ]
    const K = [[5,"#d9d0dc","#cbbfcf","#7fa79a",.5],[7,"#fbf6ea","#f0e4d3","#80b9a0",0],[15.5,"#fbf6ea","#f0e4d3","#80b9a0",0],[17,"#fbe3cc","#f0cfb4","#83b096",.15],[18.2,"#8f88ab","#7f789c","#5f8d80",.85],[19,"#6f6a92","#625d85","#557f76",1],[29,"#6f6a92","#625d85","#557f76",1]];
    const h = this.hour < 5 ? this.hour + 24 : this.hour; let i = 0; while (i < K.length - 2 && h > K[i + 1][0]) i++;
    const A = K[i], C = K[i + 1], k = Math.max(0, Math.min(1, (h - A[0]) / (C[0] - A[0]))); return { c:[1, 2, 3].map(j => MinmachiTree.mix(A[j], C[j], k)), n:A[4] + (C[4] - A[4]) * k };
  }
  background(){
    const key = this.st + "/" + this.hour.toFixed(1) + this.W + "x" + this.H; if (this.bgKey === key) return; this.bgKey = key;
    const c = this.bg = this.bg || document.createElement("canvas"), W = this.W, H = this.H, base = this.gy, u = Math.min(W, H) / 100, st = this.st; c.width = this.cv.width; c.height = this.cv.height;
    const x = c.getContext("2d"), { c:[sky, far, line], n } = this.sky(); this.night = n; this.line = line; x.scale(this.d, this.d); x.fillStyle = sky; x.fillRect(0, 0, W, H);
    const dot = (X, Y, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); };
    if (n > .4){ const R = MinmachiTree.rng(5); for (let i = 0; i < 20; i++) dot(R() * W, R() * base * .55, u * .35, "#f7ecc6"); }
    const p = Math.max(0, Math.min(1, (this.hour - 7) / 11)), moon = n > .85; dot(moon ? W * .82 : W * (.12 + .76 * p), moon ? H * .16 : base * (.60 - .44 * Math.sin(p * Math.PI)), u * 5.4, moon ? "#f7ecc6" : MinmachiTree.mix("#f6d98a", "#f2a77e", Math.min(1, n * 1.5)));
    // 遠くの町なみ：うすい1色の影絵。木が育つと、家がふえる
    x.fillStyle = far; const house = (X, w) => { const h = w * .62; x.beginPath(); x.moveTo(X, base); x.lineTo(X, base - h); x.lineTo(X - w * .1, base - h); x.lineTo(X + w / 2, base - h - w * .42); x.lineTo(X + w * 1.1, base - h); x.lineTo(X + w, base - h); x.lineTo(X + w, base); x.fill(); };
    const tx = W * .84, tw = u * 9.5, th = u * 7; x.fillRect(tx - tw * .7, base - th, tw * 1.4, th); x.beginPath(); x.moveTo(tx - tw * 1.2, base - th * .88); x.quadraticCurveTo(tx - tw * .62, base - th * 1.15, tx - tw * .42, base - th * 1.9); x.lineTo(tx + tw * .42, base - th * 1.9); x.quadraticCurveTo(tx + tw * .62, base - th * 1.15, tx + tw * 1.2, base - th * .88); x.fill();
    [[.05, 8], [.21, 7], [.13, 6], [.31, 7], [.64, 7]].slice(0, [0, 1, 2, 3, 4, 5][st]).forEach(([a, w]) => house(W * a, u * w));
    // 地面の線と、ところどころの草花
    x.fillStyle = line; x.fillRect(0, base, W, Math.max(3, u * .9));
    [.08, .93, .28, .74, .18, .62, .40].slice(0, [0, 1, 2, 3, 5, 7][st]).forEach((a, i) => { const X = W * a, Y = base + u * 8; x.fillStyle = line; x.fillRect(X - u * .25, Y - u * 2.4, u * .5, u * 2.4); dot(X, Y - u * 2.9, u * 1.05, ["#ef7f9b", "#efc84a", "#f2a77e"][i % 3]); });
  }
  draw(){
    this.background(); this.layout();
    const x = this.cx, k = this.k, d = this.d, g = this.g, INK = MinmachiTree.mix("#5a2a18", "#3a2030", (this.night || 0) * .6), T = this.t, W = this.still ? 0 : 1, gu = this.gust, lf = this.lf;
    x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(this.bg, 0, 0); this.ox = this.W / 2; this.oy = this.gy;
    const base = () => x.setTransform(k * d, 0, 0, k * d, this.ox * d, this.oy * d); base();
    const i = Math.max(0, Math.min(5, Math.floor(g))), GR = MinmachiKirie.GREEN, green = MinmachiTree.mix(MinmachiTree.mix(GR[i], GR[Math.min(5, i + 1)], Math.max(0, Math.min(1, (g - i - .3) / .7))), "#5d6b8c", (this.night || 0) * .4);
    // 幹：太く短い1つの形
    const [h, b, t] = this.tr, tp = this.tip, fl = g > 1 ? Math.min(1, g - 1) * b * .55 : 0;
    x.fillStyle = INK; x.beginPath(); x.moveTo(-b - fl, 2); x.quadraticCurveTo(-t * 1.05, -h * .16, tp.x - t, tp.y); x.lineTo(tp.x + t, tp.y); x.quadraticCurveTo(t * 1.05, -h * .16, b + fl, 2); x.closePath(); x.fill();
    // 芽の双葉と、若木の葉
    const lv = (X, Y, a, s) => { if (s <= .02) return; x.save(); x.translate(X, Y); x.rotate(a); x.scale(s, s); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(18, -26, 52, -26, 76, 0); x.bezierCurveTo(52, 26, 18, 26, 0, 0); x.fill(); x.restore(); };
    if (g < 1.9){ const o = Math.max(0, Math.min(1, (1.9 - g) / .5)), y = Math.max(0, Math.min(1, (g - .45) / .5)), sw = W * Math.sin(T * 1.3) * .04;
      if (y > 0){ x.strokeStyle = INK; x.lineWidth = 8; x.lineCap = "round"; MinmachiKirie.TWIG.forEach(([u, s, d, up]) => { const X = tp.x * u * u, Y = tp.y * u; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + s * d * .6 * y * o, Y - up * .3 * y * o, X + s * d * y * o, Y - up * y * o); x.stroke(); }); }
      x.fillStyle = green;
      const e = (1.05 - .25 * y) * o; lv(tp.x, tp.y + 4, -Math.PI / 2 - 1.02 + .5 * y + sw, e); lv(tp.x, tp.y + 4, -Math.PI / 2 + 1.02 - .5 * y + sw, e); }
    // 葉のまとまり：1色の1つの形
    x.fillStyle = green; x.beginPath(); for (const c of this.cr) if (c.r > 1){ x.moveTo(c.x + c.r, c.y); x.arc(c.x, c.y, c.r, 0, 7); } x.fill();
    const rot = s => (s.stem != null ? -Math.PI / 2 + s.a : s.a) + W * (Math.sin(T * 1.4 + s.ph) * .06 + gu * .25);
    const one = l => { const p = this.at(l.s, l); this.put((l.me ? this.slm : this.sl)[l.c], p.x, p.y, rot(l.s), (l.z_ ?? l.z) * l.s.s * lf * (l.hi > 0 ? 1 + .8 * Math.min(1, l.hi / .5) : 1)); };
    for (const o of this.out){ if (o.l.list){ const p = this.at(o.l.s); this.put(this.sf[o.l.c], p.x, p.y, 0, o.k); } else { o.l.z_ = o.k; o.l.hi = 0; one(o.l); } }
    for (const l of this.leaves) if (l.on && l.z > 0 && !l.me && !(l.hi > 0)) one(l);
    base(); if (g > 4.5 && this.fruit){ x.fillStyle = "#f7a072"; const z = Math.min(1, (g - 4.5) * 2); this.fruit.slice(0, 3 + Math.floor((this.n - this.at_[5]) / 25)).forEach(s => { const p = this.at(s); x.beginPath(); x.arc(p.x, p.y, 25 * z, 0, 7); x.fill(); }); }
    for (const f of this.flowers){ if (!f.on || f.z <= 0) continue; const p = this.at(f.s, f); f.px = p.x; f.py = p.y; this.put(f.me ? this.sfm : this.sf[f.c], p.x, p.y, f.s.a * .4 + W * Math.sin(T + f.s.ph) * .08, f.z * f.s.s * (f.hot || f.hi > 0 ? 1.6 : 1.1)); }
    for (const l of this.leaves) if (l.on && l.z > 0 && (l.me || l.hi > 0)) one(l);
    // 小鳥：葉のまとまりの上にとまる
    if (g > 1.6) for (const b of this.birds){ const c = this.cr[b.p.c], q = [-.1, .75, -.9][b.p.c === 0 ? 0 : b.p.c === 2 ? 1 : 2], X = c.x + Math.sin(q) * c.r + (b.p.c ? 0 : 40), Y = c.y - Math.cos(q) * c.r - 12, e = 1 - Math.pow(1 - b.k, 3), hop = b.k < 1 ? 0 : Math.max(0, Math.sin(T * 1.3 + b.ph) - .93) * 170; this.put(this.sb[b.c], X + b.dir * -620 * (1 - e), Y - 260 * (1 - e) - hop, 0, 1.1, b.dir); }
    // 飛んでくる葉：平らなまま、ゆらゆらと
    for (const f of this.falls) this.put(f.sp, f.px || 0, f.py || 0, Math.sin(f.k * 7 + f.r) * .5, 1.6);
    base();
    for (const p of this.parts){ x.fillStyle = p.c; if (p.leaf){ x.globalAlpha = Math.min(1, p.l / p.m * 1.6); x.beginPath(); x.ellipse(p.x, p.y, 9, 6, Math.sin(T + p.r) * .5, 0, 7); x.fill(); x.globalAlpha = 1; } else { x.beginPath(); x.arc(p.x, p.y, p.r * Math.max(.2, p.l / p.m), 0, 7); x.fill(); } }
    this.people(x, base); this.labels(x, base);
  }
  people(x, base){ // 木のまわりの人。平らな1色の服と、茶色の頭
    base(); const n = [1, 1, 2, 3, 4, 5][this.st], C = ["#ef7f9b", "#7fb8e0", "#efc84a", "#f2a77e", "#c99ad0"], T = this.t;
    [[-190, 1], [200, .78], [-275, .8], [290, 1], [-360, 1]].slice(0, n).forEach(([X, s], i) => { const hop = this.still ? 0 : this.hop * Math.abs(Math.sin(T * 9 + i)) * 16; x.save(); x.translate(X * Math.min(1, this.W / k_(this) / 860), -hop); x.scale(s * 1.15, s * 1.15); x.fillStyle = C[i]; x.beginPath(); x.moveTo(-9, -46); x.lineTo(9, -46); x.lineTo(19, 0); x.lineTo(-19, 0); x.closePath(); x.fill(); x.fillStyle = "#5a2a18"; x.beginPath(); x.arc(0, -58, 15, 0, 7); x.fill(); x.fillStyle = "#fbe6d6"; x.beginPath(); x.arc(0, -55, 11, 0, 7); x.fill(); x.restore(); });
    function k_(t){ return t.k; }
  }
  labels(x, base){ // いま入った場所の輪と、ブースの名前
    base(); const k = this.k; x.strokeStyle = "#fffdf6"; for (const r of this.rings){ x.lineWidth = 9 * (1 - r.k) + 1; x.beginPath(); x.arc(r.x, r.y, 34 + 90 * r.k, 0, 7); x.stroke(); }
    const fs = Math.max(26, 13 / k); x.font = `700 ${fs}px "Hiragino Maru Gothic ProN","Zen Maru Gothic","BIZ UDPGothic","Hiragino Sans",sans-serif`; x.textAlign = "center"; x.textBaseline = "middle";
    for (const t of this.tags){ const p = this.at(t.it.s, t.it), w = x.measureText(t.t).width + fs * 1.2, h = fs * 1.7, half = this.W / k / 2 - 8, X = Math.max(-half + w / 2, Math.min(half - w / 2, p.x)), Y = p.y - 52 - h / 2 - Math.min(1, (2.6 - t.l) * 4) * 10; x.fillStyle = "#5a2a18"; x.beginPath(); x.arc(X - w / 2 + h / 2, Y, h / 2, Math.PI / 2, -Math.PI / 2); x.arc(X + w / 2 - h / 2, Y, h / 2, -Math.PI / 2, Math.PI / 2); x.closePath(); x.fill(); x.fillStyle = "#fff"; x.fillText(t.t, X, Y + fs * .05); }
  }
}
