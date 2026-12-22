/* 記念カードの絵。1080×1350 の1枚に、スタンプとおみくじの結果をまとめる。
   絵はこのスマホの中で描く。名前や写真を入れる所は作らない（子どもの名前や顔がのらないように）。 */
const CardArt = (() => {
  const W = 1080, H = 1350, INK = "#55260f", FONT = '"Hiragino Maru Gothic ProN","Hiragino Maru Gothic Pro","Zen Maru Gothic","BIZ UDPGothic","Hiragino Sans","Noto Sans JP",sans-serif';
  const PAPERS = {
    sakura:{ name:"さくら", out:"#e4b8b3", out2:"#d9a49e", in:"#fffaf4", line:"#e9c9c4", ink:INK, sub:"#8a5f4e", empty:"#dcc6bb", dot:"#fbeae4" },
    wakaba:{ name:"わかば", out:"#a9c795", out2:"#8fb37c", in:"#fdfcf0", line:"#cfdfbd", ink:"#3f4a1f", sub:"#6c7650", empty:"#cbd3b4", dot:"#f0f3dc" },
    yoru:{ name:"よぞら", out:"#2b3260", out2:"#222850", in:"#39427a", line:"#5b66a8", ink:"#fff3d2", sub:"#cfd3f2", empty:"#6a74b0", dot:"#444e8c" }
  };
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rr = (x, a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };

  // スタンプの線画（SVGの部品）を、そのままキャンバスに描く
  const parsed = {};
  function icon(x, key, s, col){
    if (!parsed[key]) parsed[key] = [...new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${STAMP_ICONS[key] || ""}</svg>`, "image/svg+xml").documentElement.children];
    const n = (e, k, d = 0) => Number(e.getAttribute(k) || d);
    x.save(); x.scale(s / 24, s / 24); x.translate(-12, -12); x.strokeStyle = x.fillStyle = col; x.lineWidth = 1.9; x.lineCap = x.lineJoin = "round";
    for (const e of parsed[key]){
      x.save();
      const m = /rotate\(([-\d.]+) ([-\d.]+) ([-\d.]+)\)/.exec(e.getAttribute("transform") || "");
      if (m){ x.translate(+m[2], +m[3]); x.rotate(m[1] * Math.PI / 180); x.translate(-m[2], -m[3]); }
      const f = e.getAttribute("class") === "f"; let p = null;
      if (e.tagName === "path") p = new Path2D(e.getAttribute("d"));
      else if (e.tagName === "circle"){ x.beginPath(); x.arc(n(e, "cx"), n(e, "cy"), n(e, "r"), 0, 7); }
      else if (e.tagName === "rect") rr(x, n(e, "x"), n(e, "y"), n(e, "width"), n(e, "height"), n(e, "rx", .01));
      if (f) p ? x.fill(p) : x.fill(); else p ? x.stroke(p) : x.stroke();
      x.restore();
    }
    x.restore();
  }

  // 判子1つ。インクのむらとかすれを入れる
  const cache = {};
  function hanko(b, D){
    const k = b.no + "/" + D; if (cache[k]) return cache[k];
    const c = document.createElement("canvas"); c.width = c.height = D + 20; const x = c.getContext("2d"), r = D / 2, R = rng(b.no * 97);
    x.translate(c.width / 2, c.height / 2);
    x.fillStyle = BOOTH_COLORS[b.color]; x.beginPath();
    for (let i = 0; i <= 48; i++){ const a = i / 48 * 6.2832, q = r * (1 + Math.sin(a * 3 + b.no) * .012 + Math.sin(a * 7 + b.no * 2) * .008); x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.fill();
    x.globalAlpha = .16; x.fillStyle = "#3a1a10"; for (let i = 0; i < 5; i++){ const a = R() * 6.28; x.save(); x.beginPath(); x.arc(0, 0, r * .98, 0, 7); x.clip(); x.beginPath(); x.arc(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05, r * (.25 + R() * .2), 0, 7); x.globalAlpha = .07; x.fill(); x.restore(); } x.globalAlpha = 1;
    x.strokeStyle = "rgba(255,255,255,.75)"; x.lineWidth = D * .034; x.beginPath(); x.arc(0, 0, r * .9, 0, 7); x.stroke();
    x.lineWidth = D * .014; x.setLineDash([D * .035, D * .03]); x.beginPath(); x.arc(0, 0, r * .79, 0, 7); x.stroke(); x.setLineDash([]);
    x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `700 ${D * .135}px ${FONT}`; x.fillText(b.no, 0, -r * .52);
    x.save(); x.translate(0, D * .07); icon(x, b.icon, D * .47, "#fff"); x.restore();
    x.globalCompositeOperation = "destination-out"; for (let i = 0; i < 90; i++){ const a = R() * 6.28, q = r * Math.sqrt(R()); x.globalAlpha = .25 + R() * .5; x.beginPath(); x.arc(Math.cos(a) * q, Math.sin(a) * q, .6 + R() * D * .009, 0, 7); x.fill(); }
    return cache[k] = c;
  }

  // 12この場所。seed をかえると、傾きと位置と順番が少しずつかわる
  function places(seed){
    const R = rng(seed), P = [], x0 = 196, dx = 229, y0 = 384, dy = 212;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) P.push({ x:x0 + c * dx + (R() - .5) * 34 + (r % 2 ? 10 : -10), y:y0 + r * dy + (R() - .5) * 26, a:(R() - .5) * .62 });
    if (seed !== 1) for (let i = P.length - 1; i > 0; i--){ const j = Math.floor(R() * (i + 1)); [P[i], P[j]] = [P[j], P[i]]; }
    return P;
  }

  // 日本語の折り返し（、。などを行の頭に置かない）
  function lines(x, t, w, max){
    const a = fold(x, t, w, max), z = a[a.length - 1] || "";
    return a.length > 1 && z.length < 4 ? fold(x, t, w - 64, max) : a;   // 最後の行が1〜3文字だけになるときは、少し早めに折り返す
  }
  function fold(x, t, w, max){
    const out = []; let l = "";
    for (const ch of t){ if (x.measureText(l + ch).width > w && !/[、。！？」』）ーっゃゅょッャュョ]/.test(ch)){ const o = /[「『（]$/.test(l) ? l.slice(-1) : ""; out.push(o ? l.slice(0, -1) : l); l = o + ch; } else l += ch; }
    if (l) out.push(l);
    if (out.length > max){ out.length = max; out[max - 1] = out[max - 1].slice(0, -1) + "…"; }
    return out;
  }
  const T = (x, t, X, Y, size, col, align = "left") => { x.font = `700 ${size}px ${FONT}`; x.fillStyle = col; x.textAlign = align; x.textBaseline = "alphabetic"; x.fillText(t, X, Y); };

  /* o: { paper, seed, stamps:[BOOTHSの要素], omikuji, logo:Image, sample, press:(押す動きの途中) 番号→0〜1 } */
  function draw(cv, o){
    if (cv.width !== W){ cv.width = W; cv.height = H; }
    const x = cv.getContext("2d"), c = PAPERS[o.paper] || PAPERS.sakura, got = o.stamps, all = got.length === BOOTHS.length, R = rng(9);
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
    x.fillStyle = c.out; x.fillRect(0, 0, W, H);
    // 外がわの切り紙もよう（木の葉）か星
    x.fillStyle = c.out2;
    for (let i = 0; i < 90; i++){ const X = R() * W, Y = R() * H, a = R() * 6.28, s = 12 + R() * 14; x.save(); x.translate(X, Y); x.rotate(a);
      if (o.paper === "yoru"){ x.fillStyle = "#ffe8a3"; x.globalAlpha = .35 + R() * .6; x.beginPath(); x.arc(0, 0, 1.5 + R() * 3.5, 0, 7); x.fill(); }
      else { x.beginPath(); x.moveTo(-s, 0); x.quadraticCurveTo(0, -s * .8, s, 0); x.quadraticCurveTo(0, s * .8, -s, 0); x.fill(); } x.restore(); }
    // 紙（ふちは切手のような波）
    const scal = (oy) => { const m = 44, n = 26, k = 34, sx = (W - 2 * m) / n, sy = (H - 2 * m) / k, q = .5; x.beginPath(); x.moveTo(m, m + oy);
      for (let i = 0; i < n; i++) x.arc(m + sx * (i + .5), m + oy, sx * q * .5, Math.PI, 0, true); for (let i = 0; i < k; i++) x.arc(W - m, m + oy + sy * (i + .5), sy * q * .5, -Math.PI / 2, Math.PI / 2, true);
      for (let i = n - 1; i >= 0; i--) x.arc(m + sx * (i + .5), H - m + oy, sx * q * .5, 0, Math.PI, true); for (let i = k - 1; i >= 0; i--) x.arc(m, m + oy + sy * (i + .5), sy * q * .5, Math.PI / 2, -Math.PI / 2, true); x.closePath(); };
    x.fillStyle = "rgba(60,25,10,.18)"; scal(8); x.fill(); x.fillStyle = c.in; scal(0); x.fill();
    x.fillStyle = c.dot; for (let i = 0; i < 9; i++) for (let j = 0; j < 12; j++){ x.beginPath(); x.arc(120 + i * 105 + (j % 2 ? 52 : 0), 120 + j * 101, 5, 0, 7); if (120 + i * 105 + (j % 2 ? 52 : 0) < W - 90) x.fill(); }

    // 上：ロゴと日付
    if (o.logo && o.logo.naturalWidth){ const lw = 186, lh = lw * o.logo.naturalHeight / o.logo.naturalWidth; if (o.paper === "yoru"){ x.fillStyle = "#e4b8b3"; rr(x, 88, 76, lw + 24, lh + 12, 22); x.fill(); } x.drawImage(o.logo, 100, 82, lw, lh); }
    T(x, "2027年1月17日（日）", 322, 142, 38, c.ink); T(x, "福昌寺（大野木）", 322, 194, 30, c.sub);
    if (all){ x.fillStyle = "#e0a82e"; rr(x, 712, 176, 262, 60, 30); x.fill(); T(x, "コンプリート！", 843, 217, 32, "#fff", "center"); }
    else { T(x, "まわったブース", 830, 224, 26, c.sub, "right"); T(x, got.length, 916, 230, 62, c.ink, "right"); T(x, "/ " + BOOTHS.length, 926, 228, 28, c.sub); }

    // スタンプ
    const P = places(o.seed || 1), D = 206;
    BOOTHS.forEach((b, i) => {
      const p = P[i], on = got.includes(b), k = o.press ? (o.press[b.no] ?? 0) : 1;
      if (!on || k <= 0){ x.save(); x.translate(p.x, p.y); x.strokeStyle = c.empty; x.lineWidth = 4; x.setLineDash([10, 12]); x.beginPath(); x.arc(0, 0, D * .4, 0, 7); x.stroke(); x.setLineDash([]); T(x, b.no, 0, 16, 44, c.empty, "center"); x.restore(); }
      if (on && k > 0){ const s = k >= 1 ? 1 : 1 + (1 - k) * (1 - k) * 1.3; x.save(); x.translate(p.x, p.y); x.rotate(p.a + (1 - k) * -.4); x.scale(s, s); x.globalAlpha = Math.min(1, k * 2); if (o.paper !== "yoru") x.globalCompositeOperation = "multiply"; const h = hanko(b, D); x.drawImage(h, -h.width / 2, -h.height / 2); x.restore(); }
    });

    // 下：おみくじの紙
    const y = 958, m = o.omikuji;
    x.save(); x.translate(W / 2, y + 150); x.rotate(-.012); x.translate(-W / 2, -(y + 150));
    x.fillStyle = "rgba(60,25,10,.14)"; rr(x, 96, y + 8, W - 192, 292, 10); x.fill(); x.fillStyle = "#fffdf4"; rr(x, 96, y, W - 192, 292, 10); x.fill(); x.strokeStyle = "#e3d3b8"; x.lineWidth = 4; rr(x, 108, y + 12, W - 216, 268, 6); x.stroke();
    if (m){
      x.fillStyle = "#b5413a"; rr(x, 128, y + 32, 176, 228, 10); x.fill();
      const r = [...String(m.rank)], fs = r.length > 2 ? 62 : 92; r.forEach((ch, i) => T(x, ch, 216, y + 146 + (i - (r.length - 1) / 2) * fs * 1.06 + fs * .37, fs, "#fff", "center"));
      T(x, "きょうの運勢", 336, y + 62, 25, "#8a5f4e"); x.font = `700 32px ${FONT}`;
      const L = lines(x, String(m.msg || ""), 606, 3); L.forEach((t, i) => T(x, t, 336, y + 110 + i * 46, 32, INK));
      const tag = (t, X, w) => { x.fillStyle = "#fbeee0"; rr(x, X, y + 218, w, 44, 22); x.fill(); T(x, t, X + w / 2, y + 249, 24, "#7a5240", "center"); };
      if (m.play) tag("あそび " + m.play, 336, 292); if (m.color) tag("色 " + m.color, 642, 292);
    } else {
      T(x, "大野木みんまちフェスに", W / 2, y + 108, 42, INK, "center"); T(x, got.length ? "行ってきたよ！" : "行ってきます！", W / 2, y + 168, 42, INK, "center");
      T(x, "おみくじを引くと、ここに運勢が入ります", W / 2, y + 232, 26, "#8a5f4e", "center");
    }
    x.restore();
    T(x, o.sample ? "お試しの見本です" : "みんなでまわった一日の記念に", W / 2, 1290, 24, c.sub, "center");
    if (o.sample){ x.save(); x.translate(912, 122); x.rotate(.1); x.strokeStyle = x.fillStyle = "#c0453a"; x.globalAlpha = .85; x.lineWidth = 5; rr(x, -62, -32, 124, 60, 10); x.stroke(); T(x, "見本", 0, 13, 38, "#c0453a", "center"); x.restore(); }
  }
  return { draw, PAPERS, W, H };
})();
