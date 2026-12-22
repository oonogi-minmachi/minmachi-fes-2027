/* 会場の画面で、みんなのひとことを木の下の帯に流す（スマホの表示では使わない）。
   - 右から左へ、1つずつ間をあけて流れる。同じ文は、画面に1つだけ
   - 新しいひとことは先に、そのあとは、しばらく流れていないものから順にくり返す
   - set() に渡した文だけを流す。「かくす」で外れた文は、流れている途中でもすぐ消える */
class WordFlow {
  static SPEED = 13;   // 1秒に進む長さ（画面の短い辺を100とした数）。大きいほど速い
  static GAP = 11;     // ひとこととひとことの間
  constructor(el){
    this.el = el; this.items = new Map(); this.live = []; this.on = false; this.held = false; this.turn = 0;
    this.still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    addEventListener("resize", () => this.wipe());
    setInterval(() => this.next(), 80);
  }
  get active(){ return this.on && !this.still && this.items.size > 0; }
  // いま出してよいひとこと（新しい順）。返り値は、はじめて見る文
  set(list){
    const ok = new Set(list.filter(Boolean)), fresh = [];
    [...this.items.keys()].forEach(t => { if (!ok.has(t)) this.drop(t); });
    [...ok].reverse().forEach(t => { if (!this.items.has(t)){ this.add(t); fresh.push(t); } });
    return fresh;
  }
  // fresh：いま届いたもの。札で見せるあいだ少し待ってから、つぎに流す
  add(t, fresh){
    if (!t) return;
    const o = this.items.get(t) || { turn:0, seq:0 };
    o.seq = ++this.turn; if (fresh){ o.fresh = true; o.after = performance.now() + 2600; } this.items.set(t, o);
    if (this.items.size > 60 && fresh) this.drop([...this.items].reduce((a, b) => b[1].seq < a[1].seq ? b : a)[0]);
  }
  drop(t){ this.items.delete(t); this.live = this.live.filter(c => { if (c.t !== t) return true; c.a.cancel(); c.e.remove(); return false; }); }
  clear(){ this.items.clear(); this.wipe(); }
  wipe(){ this.live.forEach(c => { c.a.cancel(); c.e.remove(); }); this.live = []; }
  show(on){ this.on = on; if (!on) this.wipe(); }
  hold(h){ if (this.held === h) return; this.held = h; this.live.forEach(c => h ? c.a.pause() : c.a.play()); }   // お知らせの間は、その場で待つ
  pick(){
    const now = performance.now(), up = new Set(this.live.map(c => c.t)); let best = null;
    this.items.forEach((o, t) => {
      if (up.has(t) || o.after > now) return;
      const b = best && best.o; if (!b || (!!o.fresh !== !!b.fresh ? o.fresh : o.fresh ? o.seq < b.seq : o.turn !== b.turn ? o.turn < b.turn : o.seq > b.seq)) best = { t, o };
    });
    return best;
  }
  next(){
    if (!this.active || this.held || document.hidden) return;
    const u = Math.min(innerWidth, innerHeight) / 100, v = WordFlow.SPEED * u, W = this.el.clientWidth, last = this.live[this.live.length - 1];
    const over = last ? v * (last.a.currentTime || 0) / 1000 - last.w - WordFlow.GAP * u : 0;
    if (over < 0) return;
    const p = this.pick(); if (!p) return;
    const e = document.createElement("span"), c = { t:p.t, e }; e.className = "word"; e.appendChild(document.createElement("i")); const s = document.createElement("b"); s.textContent = p.t; e.appendChild(s); this.el.appendChild(e);
    p.o.turn = ++this.turn; p.o.fresh = false; c.w = e.offsetWidth;
    c.a = e.animate([{ transform:`translateX(${W}px)` }, { transform:`translateX(${-c.w}px)` }], { duration:(W + c.w) / v * 1000, fill:"both" });
    if (last && over < v * .2) c.a.currentTime = over / v * 1000;
    c.a.onfinish = () => { e.remove(); this.live = this.live.filter(o => o !== c); };
    this.live.push(c);
  }
}
