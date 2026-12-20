/* =====================================================================
   記録の受け口（スタンプラリー・謎解きで共通）。
   Apps Script をウェブアプリとして公開したら、そのURLを下の "" の中に貼ってください。
   "" のままなら何も記録せず、ページは今まで通り動きます。
   ===================================================================== */
const MINMACHI_LOG_URL = "";
/* ===================================================================== */

/* 記録するのは「どのブースか・いつか・スマホごとのランダムな番号」だけ。
   名前や連絡先はとりません。電波が悪いときは、このスマホにためておいて、あとで送ります。 */
(function(){
  const DEV_KEY = "minmachi-fes-2027-device";
  const Q_KEY = "minmachi-fes-2027-logq";
  const URL_ = MINMACHI_LOG_URL.trim();
  const enabled = /^https:\/\//.test(URL_);

  const get = k => { try { return localStorage.getItem(k); } catch(e){ return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch(e){} };

  function newId(){
    const a = new Uint8Array(5);
    (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => a[i] = Math.random() * 256);
    return Array.from(a, b => b.toString(16).padStart(2, "0")).join("");
  }
  function device(){
    let d = get(DEV_KEY);
    if (!d){ d = newId(); set(DEV_KEY, d); }
    return d;
  }
  function renewDevice(){ set(DEV_KEY, newId()); }

  function queue(){ try { const q = JSON.parse(get(Q_KEY) || "[]"); return Array.isArray(q) ? q : []; } catch(e){ return []; } }

  let flushing = false;
  async function flush(){
    if (!enabled || flushing) return;
    flushing = true;
    try {
      let q = queue();
      while (q.length){
        try {
          await fetch(URL_, { method:"POST", mode:"no-cors", body: JSON.stringify(q[0]), keepalive:true });
        } catch(e){ break; }          // 電波がない → あとでもう一度
        q = queue(); q.shift(); set(Q_KEY, JSON.stringify(q));
      }
    } finally { flushing = false; }
  }

  // ev: { game, kind, no, name, level }   test: true なら「テスト」として記録
  function send(ev, test){
    if (!enabled) return;
    const q = queue();
    q.push(Object.assign({ type:"log", device: device(), at: new Date().toISOString(), test: !!test }, ev));
    set(Q_KEY, JSON.stringify(q.slice(-200)));
    flush();
  }

  // 受け取り確認。返り値: { ok:true } / { ok:false, reason:"already", at:"13:05" } / { ok:false, reason:"pass" }
  async function receive(game, pass, test){
    if (!enabled) throw new Error("off");
    const res = await fetch(URL_, { method:"POST", body: JSON.stringify({ type:"receive", game, pass, device: device(), test: !!test }) });
    return await res.json();
  }


  /* ---------- 受け取り確認の部品（全部集めた画面に置く） ---------- */
  const RV_KEY = g => "minmachi-fes-2027-recv-" + g;
  const RV_CSS = `
  .rv{margin-top:12px;border-top:2px dotted rgba(85,38,15,.25);padding-top:10px}
  .rv button{font:inherit;font-weight:700;font-size:14px;color:#55260f;background:#fff;border:2px solid #c98f88;border-radius:999px;padding:7px 14px;cursor:pointer}
  .rv .rv-row{display:flex;gap:6px;justify-content:center;margin-top:8px}
  .rv input{font:inherit;font-size:16px;min-width:0;flex:1;max-width:200px;padding:6px 10px;border:2px solid #55260f;border-radius:10px;color:#55260f}
  .rv .rv-go{background:#55260f;color:#fff;border-color:#55260f}
  .rv .rv-msg{margin:8px 0 0;font-size:14px;font-weight:700}
  .rv .rv-msg.ng{color:#b5536a}
  .rv .rv-ok{display:inline-block;margin:0;font-weight:700;font-size:16px;background:#fff;border:2px solid #3f8f72;color:#3f8f72;border-radius:12px;padding:6px 14px}`;
  let rvCss = false;
  const hhmm = d => { const t = new Date(d); return isNaN(t) ? "" : String(t.getHours()).padStart(2, "0") + ":" + String(t.getMinutes()).padStart(2, "0"); };

  function mountReceive(el, game, test){
    if (!el) return;
    if (!enabled){ el.innerHTML = ""; el.hidden = true; return; }
    el.hidden = false;
    if (!rvCss){ const st = document.createElement("style"); st.textContent = RV_CSS; document.head.appendChild(st); rvCss = true; }
    el.classList.add("rv");
    const done = get(RV_KEY(game));
    if (done){ el.innerHTML = `<p class="rv-ok">受け取り済み（${hhmm(done)}）</p>`; return; }
    el.innerHTML =
      `<button type="button" class="rv-open">受け取り（スタッフが押します）</button>` +
      `<div class="rv-form" hidden><div class="rv-row"><input type="password" class="rv-pass" placeholder="スタッフの合言葉" autocomplete="off">` +
      `<button type="button" class="rv-go">受け取り済みにする</button></div></div><p class="rv-msg"></p>`;
    const msg = el.querySelector(".rv-msg"), form = el.querySelector(".rv-form"), pass = el.querySelector(".rv-pass"), go = el.querySelector(".rv-go");
    el.querySelector(".rv-open").addEventListener("click", e => { e.target.hidden = true; form.hidden = false; pass.focus(); });
    pass.addEventListener("keydown", e => { if (e.key === "Enter") go.click(); });
    go.addEventListener("click", async () => {
      if (!pass.value.trim()){ msg.className = "rv-msg ng"; msg.textContent = "合言葉を入れてください"; return; }
      go.disabled = true; msg.className = "rv-msg"; msg.textContent = "確認しています…";
      try {
        const r = await receive(game, pass.value.trim(), test);
        if (r && r.ok){ set(RV_KEY(game), new Date().toISOString()); mountReceive(el, game, test); return; }
        msg.className = "rv-msg ng";
        if (r && r.reason === "already"){
          set(RV_KEY(game), new Date().toISOString());
          msg.textContent = `このスマホはもう受け取り済みです（${r.at || ""}）`;
          form.hidden = true;
        } else if (r && r.reason === "pass") msg.textContent = "合言葉がちがいます";
        else msg.textContent = "うまく記録できませんでした。もう一度おしてください";
      } catch(e){
        msg.className = "rv-msg ng"; msg.textContent = "送れませんでした。電波のいいところでもう一度おしてください";
      }
      go.disabled = false;
    });
  }
  function clearReceived(game){ try { localStorage.removeItem(RV_KEY(game)); } catch(e){} }
  function mountNote(el){ if (el && enabled){ el.hidden = false; el.textContent = "人数を数えるため、個人がわからない形で記録します（名前や連絡先はとりません）。"; } }

  window.addEventListener("online", flush);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) flush(); });
  setTimeout(flush, 1500);

  window.MinmachiLog = { enabled, send, receive, device, renewDevice, flush, mountReceive, clearReceived, mountNote };
})();
