/* おみくじの音。音のファイルは使わず、このページの中で作っている（ほかの人の音源は使っていない）。
   - ザーッという雑音は使わず、木の棒が1本ずつ「コッ」とあたる音を、少しずつずらして重ねる
     棒の音 … 細長い棒をたたいたときの高さの並び（1 : 2.76 : 5.40 : 8.93 : 13.3）。高い音ほど早く消える
     箱の音 … 棒があたるたびに、木の箱が低めにひびく
   - 強くふるほど、あたる棒がふえて大きく鳴る。棒が出た瞬間は「コトッ」、そのあと小さな鈴
   - 太い木の棒が、大きな木箱であたる低めの音（ゴトゴト）。ほかの案のガラガラとカラカラは、2621569 の記録に残っている
   - iPhoneは、画面をさわった後でないと音が出ない。ボタンを押したときに ready() で準備する
   - マナーモードでは鳴らないことが多い。音がなくても、動きとふるえで分かるようにしてある
   - 音なしの設定は、このスマホでおぼえておく */
const Oto = {
  KEY:"minmachi-fes-2027-oto", BELL:.13,   // BELL：鈴の大きさ（0にすると鳴らない）
  /* n:あたる棒の数  len:ばらける長さ(秒)  f:棒の高さ  q:棒のひびきの長さ  tc:かたさ(小さいほどかたい)  m:棒の音の強さ
     box:[高さ, 強さ]  bq:箱のひびきの長さ  koto:出た瞬間の2つの音の高さ
     vol・kotoVol:大きさ  push:小さい所を持ちあげる強さ（大きくすると、割れずに大きく聞こえる） */
  OTO:{ n:6, len:.27, f:[430, 580], q:20, tc:.00020, m:[.6, 1, .95, .4], box:[[330, .25], [470, .75], [680, 1], [980, .8], [1450, .4]], bq:18, koto:[640, 430], vol:.76, kotoVol:.72, push:2.2 },
  ac:null, buf:null, out:null, sleep:0, live:new Set(),
  get on(){ try { return localStorage.getItem(this.KEY) !== "off"; } catch(e){ return true; } },
  set on(v){ try { v ? localStorage.removeItem(this.KEY) : localStorage.setItem(this.KEY, "off"); } catch(e){} if (!v && this.ac){ this.halt(); this.ac.suspend().catch(() => {}); } },
  halt(){ for (const s of this.live){ try { s.stop(); } catch(e){} } this.live.clear(); },   // 鳴っている音と、これから鳴る音を止める
  // だんだん消える、1つの高さのひびきを足す
  ring(d, sr, t, f, a, tau){
    if (f > sr * .45 || a < .002) return;
    const w = 2 * Math.PI * f / sr, r = Math.exp(-1 / (tau * sr)), c = 2 * r * Math.cos(w), s = Math.round(t * sr), e = Math.min(d.length, s + Math.round(tau * sr * 7));
    let y1 = 0, y = a * r * Math.sin(w); for (let i = s + 1; i < e; i++){ d[i] += y; const n = c * y - r * r * y1; y1 = y; y = n; }
  },
  // 棒が1本、箱に1回あたる
  hit(d, sr, t, a, f0, K){
    const soft = f => Math.exp(-Math.pow(f * K.tc * 2, 2)), R = (x, y) => x + (y - x) * Math.random();
    [1, 2.756, 5.404, 8.933, 13.34].forEach((x, i) => { if (!K.m[i]) return; const f = f0 * x * R(.985, 1.015); this.ring(d, sr, t, f, a * K.m[i] * R(.45, 1) * soft(f), K.q / (Math.PI * f) * Math.pow(f0 / f, .12)); });
    for (const [f, g] of K.box) this.ring(d, sr, t, f * R(.97, 1.03), a * g * R(.35, .8) * soft(f), K.bq / (Math.PI * f));
  },
  // いちばん大きい所を1にそろえる。k があれば、その前に、とがった所をなだらかにおさえて全体を持ちあげる
  end(d, sr, k = 0){ let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); const f = Math.round(sr * .02), g = v => k ? Math.tanh(v * k) / Math.tanh(k) : v; return d.map((v, i) => g(v / m) * Math.min(1, (d.length - i) / f)); },
  // 1回ふった音：はじめに何本かまとまってあたり、残りがばらばらと続く。power：0〜1
  shake(sr, K, power){
    const d = new Float32Array(Math.round(sr * (K.len + .15))), n = Math.max(3, Math.round(K.n * (.55 + .45 * power))), R = (x, y) => x + (y - x) * Math.random(), first = Math.ceil(n * .3);
    for (let i = 0; i < n; i++){ const u = i < first ? 0 : (i - first + R(.15, .95)) / (n - first), t = i < first ? i * R(.004, .011) : .03 + (K.len - .03) * Math.pow(u, 1.15); this.hit(d, sr, t, (i < first ? R(.75, 1) : R(.35, .9) * (1 - .55 * u)), R(K.f[0], K.f[1]), K); }
    return this.end(d, sr, K.push);
  },
  // 棒が出た瞬間の「コトッ」
  koto(sr, K){
    const d = new Float32Array(Math.round(sr * .32));
    [[0, .62, K.koto[0]], [.078, 1, K.koto[1]]].forEach(([t, a, f]) => { this.ring(d, sr, t, f, a, 24 / (Math.PI * f)); this.ring(d, sr, t, f * 1.62, a * .6, 18 / (Math.PI * f * 1.62)); this.ring(d, sr, t, f * 2.756, a * .6, 16 / (Math.PI * f * 2.756)); this.ring(d, sr, t, f * 5.4, a * .35, 14 / (Math.PI * f * 5.4)); });
    return this.end(d, sr, K.push);
  },
  bell(sr){ const d = new Float32Array(Math.round(sr * 1)); [0, .06].forEach((t, k) => { for (const [f, a, u] of [[2350, .6, .22], [3120, .9, .20], [4180, .8, .15], [5230, .35, .09]]) this.ring(d, sr, t, f * (1 + k * .012), a * (1 - k * .4), u); }); return this.end(d, sr); },
  // 出口。音が重なって大きくなりすぎたら、.7 から上をなだらかにおさえる（どんなに重なっても .97 をこえないので、割れない）
  tame(x){ const a = Math.abs(x); return a <= .7 ? x : Math.sign(x) * (.7 + .27 * Math.tanh((a - .7) / .27)); },
  exit(ac){ const g = ac.createGain(), w = ac.createWaveShaper(), N = 4097, c = new Float32Array(N); for (let i = 0; i < N; i++) c[i] = this.tame((i / (N - 1) * 2 - 1) * 2); g.gain.value = .5; w.curve = c; g.connect(w).connect(ac.destination); return g; },
  ready(){
    if (!this.on) return; clearTimeout(this.sleep);
    try {
      if (!this.ac){
        const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
        if (navigator.audioSession) navigator.audioSession.type = "ambient";   // 聞いている音楽を止めない
        this.ac = new A(); this.out = this.exit(this.ac);
      }
      if (!this.buf){ // 弱・中・強を3つずつ作っておく
        const K = this.OTO, sr = this.ac.sampleRate, mk = d => { const b = this.ac.createBuffer(1, d.length, sr); b.getChannelData(0).set(d); return b; };
        this.buf = { shake:[0, .5, 1].map(p => [0, 1, 2].map(() => mk(this.shake(sr, K, p)))), koto:[mk(this.koto(sr, K))], bell:[mk(this.bell(sr))] };
      }
      if (this.ac.state !== "running") this.ac.resume().catch(() => {});
    } catch(e){ this.ac = this.buf = null; }
  },
  play(L, vol, wait, vary){
    const ac = this.ac; if (!this.on || !ac || !L) return;
    try {
      const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = L[Math.floor(Math.random() * L.length)]; s.playbackRate.value = 1 + (Math.random() - .5) * vary;
      g.gain.value = vol; s.connect(g).connect(this.out); s.start(ac.currentTime + wait); this.live.add(s); s.onended = () => this.live.delete(s);
      clearTimeout(this.sleep); this.sleep = setTimeout(() => ac.state === "running" && ac.suspend().catch(() => {}), 40000);   // 使わないときは休ませる
    } catch(e){}
  },
  // ふった1回ぶん。power：0（弱い）〜1（強い）
  furu(power, wait = 0){ if (!this.buf) return; const p = Math.max(0, Math.min(1, power)); this.play(this.buf.shake[Math.round(p * 2)], this.OTO.vol * (.45 + .55 * p), wait, .1); },
  // 棒が出た
  deta(wait = 0){ if (!this.buf) return; this.play(this.buf.koto, this.OTO.kotoVol, wait, 0); if (this.BELL) this.play(this.buf.bell, this.BELL, wait + .34, 0); }
};
if (typeof module !== "undefined") module.exports = Oto;
