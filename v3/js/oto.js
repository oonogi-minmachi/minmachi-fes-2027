/* おみくじの音。音のファイルは使わず、このページの中で作っている（ほかの人の音源は使っていない）。
   - 振るたびに「シャカ」（木の箱の中で、棒がぶつかる音）、棒が出た瞬間に「シャン」（小さな鈴）
   - iPhoneは、画面をさわった後でないと音が出ない。ボタンを押したときに ready() で準備する
   - マナーモードでは鳴らないことが多い。音がなくても、動きとふるえで分かるようにしてある
   - 音なしの設定は、このスマホでおぼえておく */
const Oto = {
  KEY:"minmachi-v3-oto", VOL:{ shaka:.30, shan:.34 },   // 大きさ（1がいちばん大きい）
  ac:null, buf:null, sleep:0,
  get on(){ try { return localStorage.getItem(this.KEY) !== "off"; } catch(e){ return true; } },
  set on(v){ try { v ? localStorage.removeItem(this.KEY) : localStorage.setItem(this.KEY, "off"); } catch(e){} if (!v && this.ac) this.ac.suspend().catch(() => {}); },
  // 波の形を作る。いちばん大きい所が1になるようにそろえる
  wave(sr, sec, hits){
    const d = new Float32Array(Math.round(sr * sec));
    for (const h of hits){ const s = Math.round(h.t * sr); for (let i = s; i < d.length; i++){ const t = (i - s) / sr, e = Math.min(1, t / .0008) * Math.exp(-t / h.d); if (e < .0004 && t > .01) break; d[i] += h.a * e * (h.f ? Math.sin(2 * Math.PI * h.f * t) : Math.random() * 2 - 1); } }
    let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); const f = Math.round(sr * .01); return d.map((v, i) => v / m * Math.min(1, (d.length - i) / f));
  },
  shaka(sr){ // 棒が7本くらい、少しずつずれて箱にあたる
    const H = [], r = (a, b) => a + (b - a) * Math.random();
    for (let k = 0; k < 7; k++){ const t = k ? r(.004, .085) : 0, a = r(.4, 1); H.push({ t, a:a * .8, f:r(850, 1500), d:r(.010, .018) }, { t, a:a * .5, f:r(1900, 3200), d:r(.005, .010) }, { t, a:a * .45, d:.0035 }); }
    return this.wave(sr, .16, H);
  },
  shan(sr){ // 小さな鈴が、いくつか重なって鳴る
    const H = []; [0, .012, .027, .05, .075].forEach((t, k) => { for (const [f, a, d] of [[2350, .5, .30], [3120, .8, .26], [4180, 1, .20], [5230, .7, .14], [6640, .4, .09]]) H.push({ t, a:a * (1 - k * .13), f:f * (1 + (k - 2) * .013), d }); H.push({ t, a:.5, d:.006 }); });
    return this.wave(sr, 1.1, H);
  },
  ready(){
    if (!this.on) return; clearTimeout(this.sleep);
    try {
      if (!this.ac){
        const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
        if (navigator.audioSession) navigator.audioSession.type = "ambient";   // 聞いている音楽を止めない
        this.ac = new A(); const mk = d => { const b = this.ac.createBuffer(1, d.length, this.ac.sampleRate); b.getChannelData(0).set(d); return b; }, sr = this.ac.sampleRate;
        this.buf = { shaka:[0, 1, 2].map(() => mk(this.shaka(sr))), shan:[mk(this.shan(sr))] };
      }
      if (this.ac.state !== "running") this.ac.resume().catch(() => {});
    } catch(e){ this.ac = null; }
  },
  play(name, wait = 0){
    const ac = this.ac; if (!this.on || !ac || !this.buf) return;
    try {
      const s = ac.createBufferSource(), g = ac.createGain(), L = this.buf[name]; s.buffer = L[Math.floor(Math.random() * L.length)];
      if (name === "shaka") s.playbackRate.value = .92 + Math.random() * .18;
      g.gain.value = this.VOL[name]; s.connect(g).connect(ac.destination); s.start(ac.currentTime + wait);
      clearTimeout(this.sleep); this.sleep = setTimeout(() => ac.state === "running" && ac.suspend().catch(() => {}), 40000);   // 使わないときは休ませる
    } catch(e){}
  }
};
if (typeof module !== "undefined") module.exports = Oto;
