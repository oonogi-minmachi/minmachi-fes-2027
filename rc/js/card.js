/* 記念カードの絵。1080×1350 の1枚に、スタンプとおみくじの結果をまとめる。
   絵柄は3つ：まつり（大きな運勢のまわりにスタンプ）・わたしの木（スタンプが実る）・号外（新聞の一面）
   まわった数とおみくじで、見出しや色が変わる。絵柄は木（切り絵）と同じ：1つの形は1色だけで、ふちどりや影は入れない
   絵はこのスマホの中で描く。名前や写真を入れる所は作らない（子どもの名前や顔がのらないように）。 */
const CardArt = (() => {
  const W = 1080, H = 1350, INK = "#5a2a18", FONT = '"Hiragino Maru Gothic ProN","Hiragino Maru Gothic Pro","Zen Maru Gothic","BIZ UDPGothic","Hiragino Sans","Noto Sans JP",sans-serif';
  const PAPERS = { matsuri:{ name:"まつり", out:"#f4a9b8" }, ki:{ name:"わたしの木", out:"#c2dfb6" }, shinbun:{ name:"号外", out:"#f6ecd9" } };
  const RED = "#c0453a", GOLD = "#efc84a", COL = ["#ef8fa6", "#7fb8e0", "#efc84a", "#7fc4a8", "#c99ad0", "#f2a77e"];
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

  // 判子1つ（べたぬりの丸に、白い点線と絵）
  const cache = {};
  function hanko(b, D){
    const k = b.no + "/" + D; if (cache[k]) return cache[k];
    const c = document.createElement("canvas"); c.width = c.height = D + 24; const x = c.getContext("2d"), r = D / 2;
    x.translate(c.width / 2, c.height / 2);
    x.fillStyle = BOOTH_COLORS[b.color]; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill();
    x.strokeStyle = "#fff"; x.lineWidth = D * .02; x.setLineDash([D * .045, D * .035]); x.beginPath(); x.arc(0, 0, r * .86, 0, 7); x.stroke(); x.setLineDash([]);
    x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `700 ${D * .15}px ${FONT}`; x.fillText(b.no, 0, -r * .54);
    x.save(); x.translate(0, D * .07); icon(x, b.icon, D * .52, "#fff"); x.restore();
    return cache[k] = c;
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

  // ふちどりの太い字（題字）
  function big(x, t, X, Y, size, fill, w = size * .16, edge = INK, align = "center"){ x.font = `900 ${size}px ${FONT}`; x.textAlign = align; x.textBaseline = "alphabetic"; x.lineJoin = "round"; x.strokeStyle = edge; x.lineWidth = w; x.strokeText(t, X, Y); x.fillStyle = fill; x.fillText(t, X, Y); }
  const fit = (x, t, w, size) => { x.font = `900 ${size}px ${FONT}`; const m = x.measureText(t).width; return m > w ? Math.floor(size * w / m) : size; };
  const box = (x, a, b, w, h, r, fill, lw = 6) => { rr(x, a, b, w, h, r); x.fillStyle = fill; x.fill(); };
  const shape = (x, fill, f, lw = 6) => { x.beginPath(); f(); x.fillStyle = fill; x.fill(); };
  const star = (x, X, Y, r, q, n, a = 0) => { for (let i = 0; i <= n * 2; i++){ const d = i % 2 ? r * q : r, t = a + i * Math.PI / n; x.lineTo(X + Math.sin(t) * d, Y - Math.cos(t) * d); } x.closePath(); };
  function rays(x, X, Y, n, a, b, turn = 0){ x.fillStyle = a; x.fillRect(0, 0, W, H); x.fillStyle = b; for (let i = 0; i < n; i++){ const t = turn + i * 6.2832 / n, u = t + Math.PI / n; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(t) * 1700, Y + Math.sin(t) * 1700); x.lineTo(X + Math.cos(u) * 1700, Y + Math.sin(u) * 1700); x.closePath(); x.fill(); } }
  function flags(x, y, sag, n, lantern){ const Y = t => y + sag * 4 * t * (1 - t); x.strokeStyle = INK; x.lineWidth = 4; x.beginPath(); for (let i = 0; i <= 40; i++) x.lineTo(W * i / 40, Y(i / 40)); x.stroke();
    for (let i = 0; i < n; i++){ const t = (i + .5) / n, X = W * t, v = Y(t); if (lantern && i % 2 === 0){ shape(x, "#e8765a", () => x.ellipse(X, v + 42, 27, 32, 0, 0, 7), 5); x.fillStyle = INK; x.fillRect(X - 14, v + 6, 28, 9); x.fillRect(X - 14, v + 70, 28, 9); } else shape(x, COL[i % 6], () => { x.moveTo(X - 28, v); x.lineTo(X + 28, v); x.lineTo(X, v + 54); x.closePath(); }, 5); } }
  function person(x, X, Y, s, col, up){ x.save(); x.translate(X, Y); x.scale(s * .9, s * .9); x.fillStyle = "#fbe6d6"; if (up) [-1, 1].forEach(d => { x.save(); x.translate(d * 7, -40); x.rotate(d * .62); x.fillStyle = col; x.fillRect(-4.5, -30, 9, 32); x.fillStyle = "#fbe6d6"; x.beginPath(); x.arc(0, -32, 6, 0, 7); x.fill(); x.restore(); });
    x.fillStyle = col; x.beginPath(); x.moveTo(-9, -46); x.lineTo(9, -46); x.lineTo(19, 0); x.lineTo(-19, 0); x.closePath(); x.fill(); x.fillStyle = INK; x.beginPath(); x.arc(0, -58, 15, 0, 7); x.fill(); x.fillStyle = "#fbe6d6"; x.beginPath(); x.arc(0, -55, 11, 0, 7); x.fill(); x.restore(); }
  function house(x, X, Y, w, col = "#efe0cd"){ const h = w * .62; x.fillStyle = col; x.beginPath(); x.moveTo(X, Y); x.lineTo(X, Y - h); x.lineTo(X - w * .1, Y - h); x.lineTo(X + w / 2, Y - h - w * .42); x.lineTo(X + w * 1.1, Y - h); x.lineTo(X + w, Y - h); x.lineTo(X + w, Y); x.fill(); }
  function temple(x, X, Y, w, col = "#efe0cd", wall){ const h = w * .7; x.fillStyle = wall || col; x.fillRect(X - w * .7, Y - h, w * 1.4, h); if (wall){ x.fillStyle = "#f3d9c4"; for (let i = -1; i <= 1; i++) x.fillRect(X + i * w * .44 - w * .13, Y - h * .7, w * .26, h * .7); }
    x.fillStyle = col; x.beginPath(); x.moveTo(X - w * 1.2, Y - h * .88); x.quadraticCurveTo(X - w * .62, Y - h * 1.15, X - w * .42, Y - h * 1.95); x.lineTo(X + w * .42, Y - h * 1.95); x.quadraticCurveTo(X + w * .62, Y - h * 1.15, X + w * 1.2, Y - h * .88); x.closePath(); x.fill(); }
  function confetti(x, n, y0, y1, seed){ const R = rng(seed); for (let i = 0; i < n; i++){ x.save(); x.translate(R() * W, y0 + R() * (y1 - y0)); x.rotate(R() * 6.28); x.fillStyle = COL[i % 6]; x.fillRect(-13, -6, 26, 12); x.restore(); } }
  const putLogo = (x, o, X, Y, w) => { if (o.logo && o.logo.naturalWidth) x.drawImage(o.logo, X, Y, w, w * o.logo.naturalHeight / o.logo.naturalWidth); };
  // スタンプ1つ。まだの所は点線の丸
  function stamp(x, o, b, X, Y, D, a, empty = "#fff"){
    const on = o.stamps.includes(b), k = on ? (o.press ? (o.press[b.no] ?? 0) : 1) : 0;
    if (k < 1){ x.beginPath(); x.arc(X, Y, D * .42, 0, 7); x.fillStyle = empty; x.fill(); x.strokeStyle = "#c98f88"; x.lineWidth = 3; x.setLineDash([10, 11]); x.stroke(); x.setLineDash([]); T(x, b.no, X, Y + D * .09, D * .25, "#c98f88", "center"); }
    if (k > 0){ const s = k >= 1 ? 1 : 1 + (1 - k) * (1 - k) * 1.5, h = hanko(b, D); x.save(); x.translate(X, Y); x.rotate(a + (1 - k) * -.5); x.scale(s, s); x.globalAlpha = Math.min(1, k * 2); x.drawImage(h, -h.width / 2, -h.height / 2); x.restore(); }
  }
  // 数とおみくじで変わる見出し
  const cheer = n => n >= 12 ? "全ブース制覇！" : n >= 9 ? "あとちょっと！" : n >= 5 ? "いい調子！" : n >= 1 ? "はじめの一歩！" : "行ってきます！";
  const fortune = (x, m, X, Y, w, size, col, max, align = "left") => { x.font = `700 ${size}px ${FONT}`; const L = lines(x, String(m.msg || ""), w, max); L.forEach((t, i) => T(x, t, align === "center" ? X + w / 2 : X, Y + i * size * 1.42, size, col, align)); return L.length; };
  const lucky = (x, m, X, Y, w) => { [["あそび", m.play, "#fbd9c4"], ["色", m.color, "#dcebd6"]].forEach(([a, b, c], i) => { if (!b) return; const q = (w - 16) / 2; box(x, X + i * (q + 16), Y, q, 50, 25, c, 0); T(x, a + "  " + b, X + i * (q + 16) + q / 2, Y + 34, 25, INK, "center"); }); };

  const ART = {
    // まつり：大きな運勢を、スタンプが輪になってかこむ
    matsuri(x, o, n, all, z){
      const m = o.omikuji, cx = 540, cy = 612, R = rng(o.seed * 7);
      all ? rays(x, cx, cy, 16, "#f7dd86", GOLD, .1) : m && m.rank === "大吉" ? rays(x, cx, cy, 16, "#f7b3a4", "#f0917c", .1) : rays(x, cx, cy, 16, "#fbd3d8", "#f4a9b8", .1);
      confetti(x, all ? 90 : 34, 40, 1110, 4);
      flags(x, -34, 34, 13, true);
      BOOTHS.forEach((b, i) => { const t = (i + (o.seed - 1)) % 12 / 12 * 6.2832; stamp(x, o, b, cx + Math.sin(t) * 374, cy - Math.cos(t) * 374, 170, (R() - .5) * .4); });
      x.save(); x.translate(cx, cy); const s = 1 + (1 - z) * (1 - z) * 1.2; x.scale(s, s); x.rotate((1 - z) * -.25); x.globalAlpha = Math.min(1, z * 2 + .001);
      shape(x, all ? "#fff" : GOLD, () => star(x, 0, 0, 278, .9, 24), 7); shape(x, "#fff", () => x.arc(0, 0, 224, 0, 7), 6);
      if (m){ const r = String(m.rank), f = Math.min(200, 384 / r.length); T(x, "きょうの運勢", 0, -112, 34, "#7a5240", "center"); big(x, r, 0, f * .36 + 4, f, RED, f * .045, RED); box(x, -130, 118, 260, 62, 31, INK, 0); T(x, n + " / 12 ブース", 0, 160, 34, "#fff", "center"); }
      else { T(x, "まわったブース", 0, -106, 34, "#7a5240", "center"); big(x, String(n), 0, 84, 240, RED, 10, RED); T(x, "/ 12", 0, 158, 44, INK, "center"); }
      x.restore();
      putLogo(x, o, 36, 84, 186);
      box(x, 846, 92, 204, 92, 18, "#fff", 5); T(x, "2027.1.17", 948, 132, 34, INK, "center"); T(x, "福昌寺", 948, 168, 26, "#7a5240", "center");
      // 見出しの帯
      const Y = 1078; shape(x, "#96352d", () => { x.moveTo(60, Y + 26); x.lineTo(210, Y + 26); x.lineTo(210, Y + 130); x.lineTo(60, Y + 130); x.lineTo(96, Y + 78); x.closePath(); x.moveTo(1020, Y + 26); x.lineTo(870, Y + 26); x.lineTo(870, Y + 130); x.lineTo(1020, Y + 130); x.lineTo(984, Y + 78); x.closePath(); });
      box(x, 140, Y, 800, 112, 14, RED); big(x, cheer(n), 540, Y + 82, 76, "#fff", 0.01, RED);
      box(x, 60, Y + 130, 960, 118, 18, "#fff"); if (m) fortune(x, m, 92, Y + 178, 896, 31, INK, 2, "center"); else T(x, "大野木みんまちフェスに 行ってきたよ！", 540, Y + 203, 38, INK, "center");
    },
    // わたしの木：まわったブースが、木に実る
    ki(x, o, n, all, z){
      const m = o.omikuji, gy = 984, leaf = all ? "#f6d98a" : n >= 9 ? "#f3b3bd" : n >= 5 ? "#8fc6a9" : "#b9dcc4";
      x.fillStyle = "#fbf6ea"; x.fillRect(0, 0, W, H);
      if (all) ["#ef8fa6", "#f2a77e", "#efc84a", "#7fc4a8", "#7fb8e0", "#c99ad0"].forEach((c, i) => { x.strokeStyle = c; x.globalAlpha = .55; x.lineWidth = 26; x.beginPath(); x.arc(540, gy, 760 - i * 26, Math.PI, 0); x.stroke(); x.globalAlpha = 1; });
      x.fillStyle = "#f6d98a"; x.beginPath(); x.arc(948, 128, 76, 0, 7); x.fill();
      [[20, 100], [168, 84], [800, 92]].forEach(([X, w]) => house(x, X, gy, w)); temple(x, 966, gy, 84);
      x.fillStyle = "#80b9a0"; x.fillRect(0, gy, W, H - gy);
      const P = [[540,236],[366,304],[716,304],[540,410],[214,452],[866,452],[372,480],[708,480],[540,586],[250,630],[830,630],[404,672]].map((p, i, a) => a[(i + o.seed - 1) % 12]);
      const C = [[540,300,196],[340,360,176],[740,360,176],[222,520,176],[858,520,176],[282,650,150],[798,650,150],[430,680,160],[650,680,160],[540,520,260]];
      x.fillStyle = INK; x.beginPath(); x.moveTo(400, gy); x.quadraticCurveTo(474, 900, 476, 700); x.lineTo(604, 700); x.quadraticCurveTo(606, 900, 680, gy); x.closePath(); x.fill();
      x.fillStyle = leaf; x.beginPath(); C.forEach(([X, Y, r]) => { x.moveTo(X + r, Y); x.arc(X, Y, r, 0, 7); }); x.fill();
      if (all) confetti(x, 46, 190, 980, 8);
      BOOTHS.forEach((b, i) => stamp(x, o, b, P[i][0], P[i][1], 158, ((i * 37) % 10 - 5) * .05, "#fffdf6"));
      const pn = Math.max(2, Math.min(8, Math.ceil(n * .7))); for (let i = 0; i < pn; i++) person(x, 540 + (i % 2 ? 1 : -1) * (170 + Math.floor(i / 2) * 82), gy + 70 + (i * 7 % 3) * 9, i % 3 === 1 ? 1.15 : 1.5, COL[i % 6], n >= 5);
      putLogo(x, o, 34, 34, 206); T(x, "2027.1.17", 256, 92, 36, INK); T(x, "福昌寺", 256, 134, 28, "#7a5240");
      // おみくじは、枝に結んだ札
      if (m){ x.save(); x.translate(690, 686); x.rotate(.04 + (1 - z) * .5); x.globalAlpha = Math.min(1, z * 2 + .001); x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.moveTo(0, -40); x.lineTo(0, 0); x.stroke(); const r = [...String(m.rank)]; box(x, -62, 0, 124, 236, 10, "#fff"); box(x, -46, 16, 92, 204, 6, RED, 0); const f = r.length > 2 ? 58 : 82; r.forEach((c, i) => T(x, c, 0, 118 + (i - (r.length - 1) / 2) * f * 1.08 + f * .36, f, "#fff", "center")); x.restore(); }
      box(x, 50, 1118, 980, 196, 20, "#fff"); const h = all ? "ぜんぶ実った！" : n ? n + "こ実った！" : "これから育つ！"; box(x, 90, 1082, 420, 76, 38, INK, 0); T(x, h, 300, 1136, 46, "#fff", "center");
      if (m){ fortune(x, m, 92, 1204, 896, 33, INK, 2); T(x, "ラッキーあそび " + (m.play || "") + "　ラッキーカラー " + (m.color || ""), 92, 1290, 25, "#7a5240"); } else T(x, "おみくじを引くと、枝に札が結ばれます", 540, 1240, 34, INK, "center");
    },
    // 号外：わたしが主役の一面記事
    shinbun(x, o, n, all, z){
      const m = o.omikuji; x.fillStyle = "#fbf3e4"; x.fillRect(0, 0, W, H); x.strokeStyle = INK; x.lineWidth = 8; x.strokeRect(30, 30, W - 60, H - 60);
      // 題字
      box(x, 846, 64, 170, 640, 0, INK, 0); [..."みんまち新聞"].forEach((c, i) => T(x, c, 931, 158 + i * 100, 88, "#fff", "center"));
      const H1 = all ? ["全ブース", "制覇！"] : m && m.rank === "大吉" ? ["大吉、", "出た！"] : n >= 9 ? [n + "ブース", "めぐる！"] : n >= 1 ? ["みんまちに", "参上！"] : ["いよいよ", "出発！"];
      x.save(); x.beginPath(); x.rect(64, 64, 764, 640); x.clip(); x.translate(446, 470); x.translate(-540, -700 + 230);
      x.save(); rays(x, 540, 470, 18, all ? "#f7dd86" : "#fbd3d8", all ? GOLD : "#f4a9b8", .05); x.restore(); confetti(x, all ? 60 : 26, 120, 700, 3);
      x.restore();
      x.save(); x.beginPath(); x.rect(64, 64, 764, 640); x.clip();
      x.fillStyle = "#80b9a0"; x.fillRect(64, 600, 764, 110); temple(x, 446, 602, 150, "#7fae9f", "#fffaf0");
      [[130,680,2.1,1],[232,664,1.6,1],[318,690,1.35,0],[592,686,1.7,1]].forEach(([X, Y, s, u], i) => person(x, X, Y, s, COL[i], u || n >= 5));
      x.restore();
      x.save(); x.translate(446, 240); const s = 1 + (1 - z) * (1 - z) * 1.4; x.scale(s, s); x.rotate(-.05); x.globalAlpha = Math.min(1, z * 2 + .001);
      H1.forEach((t, i) => { const f = fit(x, t, 700, 168), Y = i * 166 + 6; big(x, t, i ? 30 : -14, Y, f, i ? "#ffe08a" : "#fff", f * .24, RED); }); x.restore();
      shape(x, RED, () => star(x, 752, 632, 100, .8, 16, .1), 6); x.save(); x.translate(752, 632); x.rotate(.12); T(x, "号外", 0, 24, 66, "#fff", "center"); x.restore();
      // スタンプの記録
      BOOTHS.forEach((b, i) => stamp(x, o, b, 138 + i % 6 * 161, 800 + Math.floor(i / 6) * 150, 138, ((i * 37 + o.seed) % 10 - 5) * .03));
      x.strokeStyle = INK; x.lineWidth = 3; x.beginPath(); x.moveTo(64, 1040); x.lineTo(1016, 1040); x.stroke();
      // 記事
      putLogo(x, o, 82, 1058, 186); T(x, "2027年1月17日", 177, 1290, 25, "#7a5240", "center");
      const A = n ? `福昌寺で開かれた大野木みんまちフェスで、12のブースのうち${all ? "すべて" : n + "つ"}をまわった。` + (n > 1 ? `「${o.stamps[0].title}」「${o.stamps[1].title}」${n > 2 ? "など" : ""}を楽しんだ。` : "") : "福昌寺で開かれる大野木みんまちフェスへ、いま出発する。"; x.font = `700 27px ${FONT}`; lines(x, A, m ? 330 : 690, 6).forEach((t, i) => T(x, t, 312, 1086 + i * 40, 27, INK));
      if (m){ box(x, 664, 1056, 352, 246, 0, "#fff", 4); box(x, 664, 1056, 352, 62, 0, RED, 0); T(x, "運勢　" + m.rank, 840, 1100, 38, "#fff", "center"); fortune(x, m, 682, 1152, 318, 27, INK, 4); }
    }
  };
  /* o: { paper, seed, stamps:[BOOTHSの要素], omikuji, logo:Image, sample, press:(押す動きの途中) 番号→0〜1, hero:(主役が出る動き) 0〜1 } */
  function draw(cv, o){
    if (cv.width !== W){ cv.width = W; cv.height = H; }
    const x = cv.getContext("2d"), n = o.stamps.length; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
    o.seed = o.seed || 1; (ART[o.paper] || ART.matsuri)(x, o, n, n === BOOTHS.length, o.hero ?? 1);
    if (o.sample){ x.save(); x.translate(...{ matsuri:[948, 218], ki:[420, 180], shinbun:[128, 104] }[o.paper] || [948, 212]); box(x, -52, -24, 104, 48, 10, "#fff", 4); T(x, "見本", 0, 12, 32, RED, "center"); x.restore(); }
  }
  return { draw, PAPERS, W, H };
})();
