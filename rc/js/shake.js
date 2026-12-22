/* スマホを「ふった」かどうかを見分ける。動きのセンサーの値を push に入れると、行ったり来たりの数をかぞえる。
   - 強さが FORCE より小さい動き（歩く、かばんの中のゆれ、机に置く）は数えない
   - 向きが逆になった強い動きだけを1回と数え、NEED 回つづいたら「ふった」とする
   - しばらく止まると、数は少しずつへる */
class ShakeMeter {
  static FORCE = 13; static NEED = 6; static MIN = 70; static MAX = 650;   // 強さ(m/s²)、いる回数、1回ずつの間(ミリ秒)
  constructor(on){ this.on = on; this.reset(); }
  reset(){ this.n = 0; this.last = null; this.t = 0; this.g = null; this.done = false; this.x = 0; }
  // e：DeviceMotionEvent（または同じ形のもの）。t：ミリ秒。使えない値なら false
  push(e, t){
    let a = e.acceleration; if (!a || a.x == null){ // 重力ぬきの値がないスマホでは、ゆっくり変わる分（重力）を引く
      const b = e.accelerationIncludingGravity; if (!b || b.x == null) return false;
      const g = this.g || (this.g = { x:b.x, y:b.y, z:b.z }), k = .1; g.x += (b.x - g.x) * k; g.y += (b.y - g.y) * k; g.z += (b.z - g.z) * k; a = { x:b.x - g.x, y:b.y - g.y, z:b.z - g.z }; }
    this.x = a.x; const p = Math.hypot(a.x, a.y, a.z);
    if (this.n > 0 && t - this.t > ShakeMeter.MAX){ this.n--; this.t = t - ShakeMeter.MAX / 2; this.last = null; this.on(this.n, false); }
    if (this.done || p < ShakeMeter.FORCE) return true;
    const l = this.last, turn = !l || (a.x * l.x + a.y * l.y + a.z * l.z) / (p * l.p) < -.3;   // 前の強い動きと、向きがほぼ逆
    if (!turn){ if (p > l.p) this.last = { x:a.x, y:a.y, z:a.z, p }; return true; }
    if (l && t - this.t < ShakeMeter.MIN) return true;
    this.last = { x:a.x, y:a.y, z:a.z, p }; this.t = t; this.n++; this.done = this.n >= ShakeMeter.NEED; this.on(this.n, this.done);
    return true;
  }
}
if (typeof module !== "undefined") module.exports = ShakeMeter;
