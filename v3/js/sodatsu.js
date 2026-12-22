/* みんなで育てる木：切り絵の絵柄（育ち方を直した版）。kirie.js の絵の部品を使い、木の形だけをかえている。
   きまり：芽から大木まで、ずっと同じ1本の木。幹の太さ、枝、葉のまとまりが、枚数に合わせて一緒に、少しずつ育つ。
   this.g は「いま何段階めか」（0=芽 1=若木 2=木 3=大きな木 4=花の木 5=実りの木）。段階の途中も、次の姿へ少しずつ近づく */
class MinmachiSodatsu extends MinmachiKirie {
  // 葉のまとまりのならび [x, y, 半径]。どの段階も同じならびで、大きさだけがかわる。[8]からは手前のまとまり（枝の先をつつむ）
  static LUMP = [[.02,-.62,.46],[-.50,-.42,.42],[.52,-.44,.42],[-.80,.06,.40],[.80,.04,.40],[-.46,.42,.36],[.47,.42,.36],[0,0,.62]];
  static STEM = [[42, 6, 5, 74], [100, 9, 6, 158]];   // 芽と若木の茎 [枝分かれの高さ, 根もとの幅, 上の幅, てっぺん]（幅は半分）
  static BODY = [[104, 100, 206, 17, 10], [194, 182, 355, 36, 22], [345, 306, 560, 72, 46]];   // 木・大きな木・花の木 [横, たて, まん中の高さ, 根もとの幅, 上の幅]
  static LEAF_N = [6, 8, 8, 13, 20, 28]; static FLOWER_N = [0, 1, 3, 5, 8, 11];
  static SIZE = [.52, .64, .62, .84, 1.0, 1.25, 1.3]; static BLOOM = [.7, .8, .62, .80, 1.0, 1.4, 1.45];
  static at7(T, g){ const i = Math.max(0, Math.min(5, Math.floor(g))), k = Math.max(0, Math.min(1, g - i)); return T[i] + (T[i + 1] - T[i]) * k; }

  /* ---------- 色の組み合わせ ----------
     緑を主役にして、差し色をしぼる。葉の色はブースの色（c1〜c7）と1対1のまま、木になじむ色におきかえている。自分の葉（me）だけは金色。
     calm=落ちついた案、lively=少しにぎやかな案、before=前の色。アドレスの ?color=lively などで見くらべられる */
  static TONE = {
    calm:{ leaf:{ c1:"#f0b58d", c2:"#4f9a78", c3:"#b5d99c", c4:"#ece3ae", c5:"#63a886", c6:"#dbeabd", c7:"#e99f78" }, me:"#f4b52e", petals:[6, 8, 8, 6], flower:[["#ffffff", "#ffeebb"], ["#fffaf0", "#ffeebb"], ["#ffffff", "#ffeebb"]], fruit:"#ee9762", fruits:2, bird:[["#f5d878", "#fff4d2"], ["#fdf8ec", "#f0b58d"]], wear:["#e9a98a", "#9fc3b4", "#ecd28a", "#8fb79f", "#d9b79a"], grass:["#efc84a", "#f0b58d", "#efc84a"], spark:"#fff1c4", mark:"#f3c94f" },
    lively:{ leaf:{ c1:"#f4ad82", c2:"#4f9a78", c3:"#f6c3ae", c4:"#f7e08f", c5:"#a8d397", c6:"#dbeabd", c7:"#ee8d69" }, me:"#f4b52e", petals:[6, 8, 8, 6], flower:[["#ffffff", "#ffe79f"], ["#ffe9bd", "#ffffff"], ["#ffffff", "#ffd9b8"]], fruit:"#f08c55", fruits:3, bird:[["#f7d254", "#fff0c0"], ["#8cc3e6", "#fdf8ec", 1]], wear:["#ee8d69", "#7fb8e0", "#efc84a", "#8fb79f", "#f4ad82"], grass:["#f2a77e", "#efc84a", "#8cc3e6"], spark:"#fff1c4", mark:"#f3c94f" },
    before:{ leaf:MinmachiKirie.COLORS, petals:[5, 7, 7, 7], flower:[["#f58fae", "#ffe3e6"], ["#ffd0d3", "#ffffff"], ["#fff8ef", "#f9b9c6"]], fruit:"#f59766", fruits:3, bird:[["#f7d254", "#f7a3b5"], ["#f58fae", "#fbc6d2"], ["#8cc3e6", "#f7d254", 1]], mark:"#f58fae", fall:["#ffd3d9", "#ffffff", "#f4a9b8"] }
  };
  get tone(){ return MinmachiSodatsu.TONE[MinmachiSodatsu.use] || MinmachiSodatsu.TONE.calm; }
  get wear(){ return this.tone.wear; } get grass(){ return this.tone.grass; } get spark(){ return this.tone.spark; } get confetti(){ return this.tone.fall ? null : Object.values(this.tone.leaf).concat("#ffffff"); }
  petal(){ if (this.tone.fall) super.petal(); }   // 花びらは散らさない（前の色のときだけ）
  addBird(){ if (this.birds.length < this.tone.bird.length) super.addBird(); }

  /* ---------- 葉・花・実・鳥の絵（差しかえるときは、ここだけなおす） ----------
     葉は右むき（左が柄、右が先）。どれも平らな色だけで、すじ・ふちどり・影は入れない */
  static LEAF = [
    x => { x.beginPath(); x.moveTo(-25, 1); x.bezierCurveTo(-25, -20, 2, -27, 33, -7); x.bezierCurveTo(27, 21, -8, 27, -25, 1); x.fill(); },                       // まるい葉
    x => { for (const [X, Y, a, b, q] of [[-6, 0, 20, 17, 0], [13, 0, 18, 11.5, 0], [2, -13, 16, 10.5, -.75], [2, 13, 16, 10.5, .75]]){ x.beginPath(); x.ellipse(X, Y, a, b, q, 0, 7); x.fill(); } }   // 三つ葉
  ];
  sprites(){
    super.sprites();
    const S = MinmachiSodatsu, O = this.tone, [p1, p2, p3, p4] = O.petals, keys = Object.keys(MinmachiKirie.COLORS), leaf = (x, k, z) => { const c = z > 1 && O.me || O.leaf[k]; x.scale(z, z); x.fillStyle = x.strokeStyle = c; x.lineWidth = 5; x.lineCap = "round"; x.beginPath(); x.moveTo(-24, 1); x.quadraticCurveTo(-31, 2, -37, 7); x.stroke(); S.LEAF[!(z > 1 && O.me) && keys.indexOf(k) % 3 === 2 ? 1 : 0](x); };   // 自分の葉は、いつもまるい葉
    for (const k of keys){ this.sl[k] = this.sprite(82, 62, x => leaf(x, k, 1)); this.slm[k] = this.sprite(O.me ? 126 : 110, O.me ? 96 : 84, x => leaf(x, k, O.me ? 1.55 : 1.34)); }
    // 花：つぼみ → 5まいの花 → 花びらの多い花 → 八重の花
    const ring = (x, n, d, a, b, col, t = 0) => { x.fillStyle = col; for (let i = 0; i < n; i++){ const q = i * 2 * Math.PI / n - Math.PI / 2 + t; x.beginPath(); x.ellipse(Math.cos(q) * d, Math.sin(q) * d, a, b, q, 0, 7); x.fill(); } x.beginPath(); x.arc(0, 0, d, 0, 7); x.fill(); }, eye = (x, r) => { x.fillStyle = "#efc84a"; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); };
    const C = O.flower, G = "#4f9a78";
    this.sfl = [
      C.map(([c]) => this.sprite(60, 84, x => { x.fillStyle = c; x.beginPath(); x.moveTo(0, -32); x.bezierCurveTo(22, -16, 20, 12, 0, 14); x.bezierCurveTo(-20, 12, -22, -16, 0, -32); x.fill(); x.fillStyle = G; x.beginPath(); x.moveTo(-23, -10); x.bezierCurveTo(-12, -10, -10, 2, 0, -6); x.bezierCurveTo(10, 2, 12, -10, 23, -10); x.bezierCurveTo(24, 10, 12, 20, 0, 20); x.bezierCurveTo(-12, 20, -24, 10, -23, -10); x.fill(); x.fillRect(-3, 17, 6, 17); })),
      C.map(([c]) => this.sprite(86, 86, x => { ring(x, p1, 22, 17, p1 > 5 ? 12.5 : 15, c); eye(x, p1 > 5 ? 12 : 10); })),
      C.map(([c]) => this.sprite(108, 108, x => { ring(x, p2, 33, 19, p2 > 7 ? 13.5 : 16, c); eye(x, p2 > 7 ? 15 : 12); })),
      C.map(([c, d]) => this.sprite(126, 126, x => { ring(x, p3, 39, 22, p3 > 7 ? 16.5 : 19.5, c); ring(x, p4, 18, 12.5, p4 > 6 ? 9.5 : 10.5, d, .2); eye(x, p3 > 7 ? 12 : 10); }))
    ];
    this.sf = this.sfl[0]; this.sfm = this.sf[0];
    this.sfr = this.sprite(72, 92, x => { x.fillStyle = O.fruit; x.beginPath(); x.arc(0, 8, 28, 0, 7); x.fill(); x.strokeStyle = "#5a2a18"; x.lineWidth = 4.5; x.lineCap = "round"; x.beginPath(); x.moveTo(0, -20); x.lineTo(-2, -31); x.stroke(); x.fillStyle = G; x.beginPath(); x.moveTo(3, -22); x.bezierCurveTo(6, -38, 20, -40, 33, -38); x.bezierCurveTo(28, -24, 16, -18, 3, -22); x.fill(); });
    const oval = (x, c, X, Y, a, b, q = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(X, Y, a, b, q, 0, 7); x.fill(); }, poly = (x, c, p) => { x.fillStyle = c; x.fill(new Path2D(p)); };
    const bird = (x, c, wing, fly) => {
      if (fly){ poly(x, "#6fb1dc", "M-4-2C-16-16-14-34-6-44 6-34 10-18 6-2z"); poly(x, c, "M-10 2C-26-6-34-20-34-32-18-30-2-20 4-4z"); }
      poly(x, c, "M-16 6L-42 2C-46 4-44 9-40 10-46 12-46 18-40 19L-16 16z"); oval(x, c, 0, 6, 25, 17, -.35); oval(x, c, 19, -11, 14, 14); poly(x, c, "M6-20L32-4 20 14-8 12z");
      poly(x, "#f3a53c", "M31-15L42-10 31-6z"); oval(x, "#5a2a18", 23, -13, 2.7, 2.7); poly(x, wing, "M-24 1C-12-7 12-6 12 5 10 15-14 17-24 1z");
      if (!fly){ x.strokeStyle = "#5a2a18"; x.lineWidth = 3; x.lineCap = "round"; x.beginPath(); for (const X of [-3, 7]){ x.moveTo(X, 21); x.lineTo(X + 1, 29); x.lineTo(X + 7, 30); } x.stroke(); }
    };
    this.sb = O.bird.map(a => this.sprite(100, 96, x => bird(x, ...a)));
  }

  goal(){ const n = this.n, i = this.st, a = this.at_, end = a[i + 1] || a[i] + 250, p = Math.max(0, Math.min(1, (n - a[i]) / (end - a[i]))), g = i + p * (i < 5 ? .85 : 1);
    return { g, s:1, l:MinmachiSodatsu.at7(MinmachiSodatsu.SIZE, g) * (1 + ((this.room5 || 1) - 1) * Math.max(0, Math.min(1, g - 4))) }; }

  // 段階ごとの形。大木は画面に合わせて、横も上も、いっぱいにひろげる
  keys(){
    const S = MinmachiSodatsu, body = (sx, sy, cy, b, t) => { const q = Math.sqrt(sx * sy); return { cr:S.LUMP.map(([x, y, r]) => [x * sx, -cy + y * sy, r * q]), tr:[cy - .74 * sy, b, t, cy + .25 * sy] }; };
    const none = ([f, b, t, q]) => ({ cr:S.LUMP.map(([x, y]) => [x * 20, -q + y * 20, 0]), tr:[f, b, t, q] });
    const half = Math.max(this.ox, this.W - this.ox) / this.k, top = Math.min(1500, this.gy / this.k * .97), low = Math.max(240, Math.min(350, top * .25)), sx = Math.max(560, Math.min(1180, half * 1.08)) / 1.2, sy = (top - low) / 1.86, w = Math.sqrt(sx * sy) / 620;
    const last = z => body(sx * z, sy * z, low + .78 * sy * z, 142 * w * z, 90 * w * z);
    return [none(S.STEM[0]), none(S.STEM[1]), ...S.BODY.map(b => body(...b)), last(.94), last(1)];
  }
  mixed(g){ // 途中の形
    const i = Math.max(0, Math.min(5, Math.floor(g))), k = Math.max(0, Math.min(1, g - i)), A = this.K[i], B = this.K[i + 1], m = (a, b, k) => a + (b - a) * k, kk = i === 1 ? Math.max(0, (k - .15) / .85) : k;
    return { cr:A.cr.map((c, j) => c.map((v, n) => m(v, B.cr[j][n], n === 2 ? kk : k))), tr:A.tr.map((v, n) => m(v, B.tr[n], k)) };
  }
  layout(){
    if (!this.K) return super.layout();
    const g = Math.max(0, Math.min(6, this.g)), w = this.still ? 0 : 1, M = this.mixed(g); this.S = this.sz * .9; this.tr = M.tr;
    this.cr = M.cr.map(([x, y, r], j) => { const h = -y / 700, p = this.puff ? this.puff[j] : 0; return { x:x * (1 - this.bob * .5) + w * (Math.sin(this.t * .9 + j) * 3 * Math.min(1, h) + this.gust * 34 * h), y:y * (1 + this.bob) + w * Math.sin(this.t * 1.2 + j * 2) * 2 * Math.min(1, h), r:r * (1 + this.bob * .5 + p * .1) }; });
    const h = this.tr[3] / 700; this.tip = { x:w * (Math.sin(this.t * 1.1) * 3 + this.gust * 34 * h), y:-this.tr[3] * (1 + this.bob) };
    this.pos = [{ x2:this.cr[7].x, y2:g > 1.4 ? this.cr[7].y : this.tip.y }];
  }

  // 葉・花の場所。前の段階で付いた場所は、そのまま次の段階でも使う（木が育つと、葉も一緒に動く）
  place(){
    const R = MinmachiTree.rng(41), r = (a, b) => a + (b - a) * R(), S = MinmachiSodatsu; this.K = this.keys(); const b = this.box();
    this.room5 = Math.min(1, Math.sqrt(this.W / this.k * ((this.gy - b.b) / this.k - 290) / 1.13e6) || 1);
    const seen = (x, y, m) => { const X = this.ox + x * this.k, Y = this.gy + y * this.k, e = m * this.k; return X > e && X < this.W - e && Y > b.top + e && !(X < b.r + e && Y < b.b + e); };
    const mk = o => Object.assign({ a:r(-.7, .7), s:r(.94, 1.08), ph:r(0, 6.28) }, o), TW = MinmachiKirie.TWIG;
    this.ls = [[.62, .50, .38, .26, .74, .14].map((t, k) => mk({ stem:t, side:k % 2 ? 1 : -1, d:20, up:11, a:(k % 2 ? 1 : -1) * .95 })),
      TW.flatMap(([t, sd, d, up]) => [mk({ stem:t, side:sd, d:d * .8 + 10, up:up * .8 + 10, a:sd * .8 })]).concat(TW.map(([t, sd, d, up]) => mk({ stem:t, side:sd, d:d * .4 + 12, up:up * .4 - 13, a:sd * 1.75 })))];
    this.fs = [[mk({ stem:1.35, side:0, d:0, a:0 })], [mk({ stem:1.16, side:0, d:0, a:0 })]];
    const P = S.LUMP.flatMap((_, c) => Array.from({ length:80 }, () => { const a = r(0, 6.28), d = Math.sqrt(R()) * .84; return { s:mk({ c, u:Math.cos(a) * d, v:Math.sin(a) * d }) }; })), xy = (M, s) => { const c = M.cr[s.c]; return [c[0] + s.u * c[2], c[1] + s.v * c[2]]; };
    let F = [], L = [], N = [];
    for (let st = 2; st < 6; st++){
      const M = this.mixed(st), E = this.mixed(st < 5 ? st + .85 : 6), room = st > 4 ? this.room5 : 1, bl = S.BLOOM[st] * room, lf = S.SIZE[st] * room, fr = 62 * bl, lr = 30 * lf;
      const inside = (M, x, y, m) => M.cr.some(([X, Y, e]) => e - Math.hypot(x - X, y - Y) > m), ok = (p, m, bare) => p.in > m && (!bare || p.wood > bare) && (st < 4 || (seen(p.x, p.y, m) && seen(...xy(E, p.s), m)));
      const [f0, , t0, q0] = M.tr, seg = (p, X, Y, X2, Y2) => { const dx = X2 - X, dy = Y2 - Y, u = Math.max(0, Math.min(1, ((p.x - X) * dx + (p.y - Y) * dy) / (dx * dx + dy * dy))); return Math.hypot(p.x - X - u * dx, p.y - Y - u * dy); };
      P.forEach(p => { [p.x, p.y] = xy(M, p.s); p.wood = Math.min(seg(p, 0, 0, 0, -q0), ...[1, 2, 3, 4].map(j => seg(p, 0, -f0, M.cr[j][0] * .5, -f0 + (M.cr[j][1] + f0) * .5))) - t0 * .35; p.in = Math.max(...M.cr.map(([X, Y, e]) => e - Math.hypot(p.x - X, p.y - Y))); });
      const far = (list, need, n, others, gap, bare, own = 0) => { // すでにある場所から、いちばん遠い所を順にえらぶ
        const C = P.filter(p => ok(p, need, bare) && !list.includes(p) && !others.includes(p) && others.every(o => Math.hypot(o.x - p.x, o.y - p.y) > gap)); C.forEach(p => p.m = Math.min(1e9, ...list.map(o => Math.hypot(o.x - p.x, o.y - p.y))));
        while (list.length < n && C.some(p => p.m > own)){ const c = list.length ? C.reduce((a, b) => b.m > a.m ? b : a) : C.reduce((a, b) => b.y < a.y ? b : a); list.push(c); C.forEach(p => p.m = Math.min(p.m, Math.hypot(p.x - c.x, p.y - c.y))); c.m = -1; } return list; };
      // 大木では、鳥と実の場所を先にとっておく。花は太い枝の上には咲かせない。花どうし、葉どうしも重ねない
      let U = []; if (st > 3){ N = N.filter(p => ok(p, 56 * room, 6)); far(N, 62 * room, 3, [], 0, 10, 220 * room); } if (st > 4){ far(U, 46 * room, 3, N, 110 * room, 20, fr * 3); }
      const apart = (A, d) => A.reduce((B, p) => B.every(o => Math.hypot(o.x - p.x, o.y - p.y) > d) ? [...B, p] : B, []), clear = (p, m) => N.every(o => Math.hypot(o.x - p.x, o.y - p.y) > m + 46 * room) && U.every(o => Math.hypot(o.x - p.x, o.y - p.y) > m + 32 * room);
      F = apart(F.filter(p => ok(p, fr * .8, fr * .5) && clear(p, fr)), fr * 1.8); far(F, fr, S.FLOWER_N[st], N.concat(U), fr + 44 * room, fr * .7, fr * 1.9);
      L = apart(L.filter(p => ok(p, lr * .8, 2) && clear(p, lr) && F.every(f => Math.hypot(f.x - p.x, f.y - p.y) > (fr + lr) * .92)), lr * 1.7); far(L, lr, S.LEAF_N[st], F.concat(N, U), (fr + lr) * .92, 4, lr * 1.9);
      this.fs.push(F.map(p => p.s)); this.ls.push(L.map(p => p.s));
if (st > 4){ this.nest = N.map(p => p.s); while (this.nest.length < 3) this.nest.push(P[0].s); this.fruit = U.map(p => p.s); }
    }
  }
  restage(quiet){ // 段階が上がっても、付いている場所はかえない。足りない分だけ、新しい場所にふやす
    if (!this.K) return super.restage(quiet);
    this.leaves = this.leaves.filter(l => !l.bye); this.flowers = this.flowers.filter(f => !f.bye);
    [[this.leaves, this.ls[this.st]], [this.flowers, this.fs[this.st]]].forEach(([A, L]) => {
      while (A.length > L.length) A.splice(Math.max(0, A.findIndex(o => !o.me)), 1);
      const used = new Set(); A.forEach(o => { if (L.includes(o.s) && !used.has(o.s)) used.add(o.s); else o.was = o.on && !quiet ? this.at(o.s, o) : o.s = null; });
      A.forEach(o => { if (used.has(o.s)) return; o.s = L.find(s => !used.has(s)); used.add(o.s); o.m = o.was ? 0 : 1; });
    });
    const L = this.ls[this.st], on = new Set(this.leaves); for (let i = this.hist.length - 1; i >= 0 && this.leaves.length < L.length; i--){ const h = this.hist[i]; if (on.has(h)) continue; const l = { c:h.c, me:h.me, s:this.room(this.leaves, L).s, z:quiet ? 1 : 0, m:1, on:true, v:0 }; this.hist[i] = l; this.leaves.unshift(l); }
  }

  draw(){
    if (!this.K) return; this.background(); this.layout();
    const S = MinmachiSodatsu, x = this.cx, k = this.k, d = this.d, g = this.g, nt = this.night || 0, INK = MinmachiTree.mix("#5a2a18", "#3a2030", nt * .6), T = this.t, W = this.still ? 0 : 1, gu = this.gust, lf = this.lf, C = this.cr, green = MinmachiTree.mix("#80b9a0", "#5d6b8c", nt * .4), front = MinmachiTree.mix("#8dc4ab", "#5d6b8c", nt * .4);
    const bl = S.at7(S.BLOOM, g) * (1 + (this.room5 - 1) * Math.max(0, Math.min(1, g - 4)));
    x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(this.bg, 0, 0); this.ox = this.W * (this.W > this.H * 1.3 ? .56 : .5); this.oy = this.gy;
    const base = () => x.setTransform(k * d, 0, 0, k * d, this.ox * d, this.oy * d); base();
    // 葉のまとまり（うしろ）
    x.fillStyle = green; x.beginPath(); for (const c of C) if (c.r > 1){ x.moveTo(c.x + c.r, c.y); x.arc(c.x, c.y, c.r, 0, 7); } x.fill();
    // 幹と枝：先が細くなる1つの形。葉のまとまりの中へのびる
    const [f, b, t] = this.tr, tp = this.tip, sw = tp.x * f / this.tr[3], fy = -f * (1 + this.bob), old = Math.max(0, Math.min(1, (g - 1.5) / 3.5)), fl = b * (.3 + .75 * old);
    const limb = (X, Y, cx, cy, X2, Y2, w0, w1) => { const n = 10, A = [], Z = []; for (let i = 0; i <= n; i++){ const u = i / n, v = 1 - u, px = v * v * X + 2 * u * v * cx + u * u * X2, py = v * v * Y + 2 * u * v * cy + u * u * Y2; let dx = 2 * v * (cx - X) + 2 * u * (X2 - cx), dy = 2 * v * (cy - Y) + 2 * u * (Y2 - cy); const q = Math.hypot(dx, dy) || 1, w = w0 + (w1 - w0) * Math.pow(u, .8); A.push([px - dy / q * w, py + dx / q * w]); Z.unshift([px + dy / q * w, py - dx / q * w]); }
      A.concat(Z).forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.fill(); x.beginPath(); x.arc(X2, Y2, w1, 0, 7); x.fill(); x.beginPath(); };
    x.fillStyle = INK; x.beginPath(); x.moveTo(-b - fl, 2); x.quadraticCurveTo(-b * .95, -f * .10, sw * .4 - (b + t) / 2 * .98, -f * .42); x.quadraticCurveTo(sw - t, -f * .75, sw - t * 1.04, fy); x.lineTo(sw + t * 1.04, fy); x.quadraticCurveTo(sw + t, -f * .75, sw * .4 + (b + t) / 2 * .98, -f * .42); x.quadraticCurveTo(b * .95, -f * .10, b + fl, 2); x.closePath(); x.fill(); x.beginPath();
    limb(sw, fy + t * .1, sw + t * .25, (fy + tp.y) / 2, tp.x + (g > 2 ? t * .2 : 0), tp.y, t * 1.04, Math.max(2.5, t * .14));   // まん中の枝
    const e = Math.max(0, Math.min(1, (g - 1.35) / .6));
    if (e > 0) for (const [j, y0, wd, reach] of [[3, .80, .66, .98], [4, .88, .62, .98], [1, 1.0, .46, .92], [2, 1.06, .44, .92]]){
      const c = C[j], X = sw * y0, Y = fy * y0, X2 = X + (c.x * reach - X) * e, Y2 = Y + (c.y - Y) * e, low = j > 2, cx = X + (X2 - X) * (low ? .52 : .30), cy = Y + (Y2 - Y) * (low ? .22 : .55), w0 = t * wd, w1 = Math.max(2, t * .10); limb(X, Y, cx, cy, X2, Y2, w0, w1);
      const q = u => [(1 - u) * (1 - u) * X + 2 * u * (1 - u) * cx + u * u * X2, (1 - u) * (1 - u) * Y + 2 * u * (1 - u) * cy + u * u * Y2], sd = c.x < 0 ? -1 : 1, z = c.r * e;   // 小枝
      const tw = (u, dx, dy) => { const [px, py] = q(u); limb(px, py, px + dx * z * .3, py + dy * z * .6, px + dx * z, py + dy * z, w0 * (1 - u) * .62 + 1.5, Math.max(1.6, t * .06)); };
      if (low){ tw(.55, sd * .34, -.62); tw(.72, sd * .50, .42); } else { tw(.55, -sd * .10, -.62); tw(.72, sd * .58, -.12); } }
    // 芽の双葉と、若木の小枝
    const lv = (X, Y, a, s) => { if (s <= .02) return; x.save(); x.translate(X, Y); x.rotate(a); x.scale(s, s); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(18, -26, 52, -26, 76, 0); x.bezierCurveTo(52, 26, 18, 26, 0, 0); x.fill(); x.restore(); };
    if (g < 1.9){ const o = Math.max(0, Math.min(1, (1.9 - g) / .5)), y = Math.max(0, Math.min(1, (g - .3) / .6)), s0 = W * Math.sin(T * 1.3) * .04;
      if (y > 0){ x.strokeStyle = INK; x.lineWidth = 7; x.lineCap = "round"; MinmachiKirie.TWIG.forEach(([u, s, dd, up]) => { const X = tp.x * u * u, Y = tp.y * u; dd *= .8; up *= .8; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + s * dd * .6 * y * o, Y - up * .3 * y * o, X + s * dd * y * o, Y - up * y * o); x.stroke(); }); }
      x.fillStyle = green; const e = (.82 + .1 * Math.min(1, g)) * o; lv(tp.x, tp.y + 4, -Math.PI / 2 - 1.02 + .5 * y + s0, e); lv(tp.x, tp.y + 4, -Math.PI / 2 + 1.02 - .5 * y + s0, e); }
    // 手前の葉のまとまり：枝の先をつつむ
    if (e > 0){ x.fillStyle = front; x.beginPath(); for (const [j, u, v, q] of [[0, 0, -.12, .66], [1, -.16, -.06, .60], [2, .16, -.10, .62], [3, -.20, .06, .56], [4, .20, .04, .56], [5, .02, .10, .58], [6, 0, .12, .56]]){ const c = C[j], R = c.r * q * e; if (R > 1){ x.moveTo(c.x + u * c.r + R, c.y + v * c.r); x.arc(c.x + u * c.r, c.y + v * c.r, R, 0, 7); } } x.fill(); }

    const rot = s => (s.stem != null ? -Math.PI / 2 + s.a : s.a) + W * (Math.sin(T * 1.4 + s.ph) * .06 + gu * .25);
    const one = l => { const p = this.at(l.s, l); this.put((l.me ? this.slm : this.sl)[l.c], p.x, p.y, rot(l.s), (l.z_ ?? l.z) * l.s.s * lf * (l.hi > 0 ? 1 + .8 * Math.min(1, l.hi / .5) : 1)); };
    for (const o of this.out){ if (o.l.list){ const p = this.at(o.l.s); this.put(this.sf[o.l.c], p.x, p.y, 0, o.k * bl); } else { o.l.z_ = o.k; o.l.hi = 0; one(o.l); } }
    for (const l of this.leaves) if (l.on && l.z > 0 && !l.me && !(l.hi > 0)) one(l);
    base(); if (g > 4.75 && this.fruit){ const z = Math.min(1, (g - 4.75) * 4); this.fruit.slice(0, Math.min(this.tone.fruits, 1 + Math.floor((this.n - this.at_[5]) / 20))).forEach(s => { const p = this.at(s); this.put(this.sfr, p.x, p.y, s.a * .25, 1.15 * z * this.room5); }); }
    for (const f of this.flowers){ if (!f.on || f.z <= 0) continue; const p = this.at(f.s, f), v = this.lv(f); f.px = p.x; f.py = p.y; this.put(this.sfl[v][f.c], p.x, p.y, f.s.a * .4 + W * Math.sin(T + f.s.ph) * .08, f.z * 1.05 * bl * (f.hot || f.hi > 0 ? [1.5, 1.28, 1.16, 1.1][v] : 1)); }
    for (const l of this.leaves) if (l.on && l.z > 0 && (l.me || l.hi > 0)) one(l);
    // 小鳥：葉のまとまりの上にとまる。大木では、葉の中にとまる
    const bs = .8 + .3 * Math.min(1, g / 4); if (g > 1.8) for (const b of this.birds){ const c = C[b.p.c], q = [-.1, .75, -.9][b.p.c === 0 ? 0 : b.p.c === 2 ? 1 : 2], X = c.x + Math.sin(q) * c.r + (b.p.c ? 0 : c.r * .25), Y = c.y - Math.cos(q) * c.r - 24 * bs, nk = Math.max(0, Math.min(1, (g - 3.95) / .2)), np = nk && this.at(this.nest[b.c]), e = 1 - Math.pow(1 - b.k, 3), hop = b.k < 1 ? 0 : Math.max(0, Math.sin(T * 1.3 + b.ph) - .93) * 170;
      this.put(this.sb[b.c], (np ? X + (np.x - X) * nk : X) + b.dir * -620 * (1 - e), (np ? Y + (np.y - Y) * nk : Y) - 260 * (1 - e) - hop * (1 - nk), 0, bs + .4 * nk, b.dir); }
    for (const f of this.falls) this.put(f.sp, f.px || 0, f.py || 0, Math.sin(f.k * 7 + f.r) * .5, Math.max(1.2, lf * 1.35));   // 飛んでくる葉
    base();
    for (const p of this.parts){ x.fillStyle = p.c; if (p.leaf){ x.globalAlpha = Math.min(1, p.l / p.m * 1.6); x.save(); x.translate(p.x, p.y); x.rotate(Math.sin(T + p.r) * .7); x.beginPath(); x.moveTo(-10, 2); x.bezierCurveTo(-8, -7, 3, -9, 11, -3); x.lineTo(8, 0); x.lineTo(11, 3); x.bezierCurveTo(4, 9, -6, 9, -10, 2); x.fill(); x.restore(); x.globalAlpha = 1; } else { x.beginPath(); x.arc(p.x, p.y, p.r * Math.max(.2, p.l / p.m), 0, 7); x.fill(); } }
    this.people(x, base); this.labels(x, base);
  }
}
