/* =====================================================================
   記録の受け口（スタンプラリー・謎解きで共通）。
   Apps Script をウェブアプリとして公開したら、そのURLを下の "" の中に貼ってください。
   "" のままなら何も記録せず、ページは今まで通り動きます。
   ===================================================================== */
const MINMACHI_LOG_URL = "https://script.google.com/macros/s/AKfycbxzJK9SAdC3MwpD97S9E0R5pSMz0uNs0w-uVCFMMI0NkzPxVUnZystBF35g4J109DkL/exec";
/* ===================================================================== */

/* 記録するのは「どのブースか・いつか・スマホごとのランダムな番号」だけ。
   名前や連絡先はとりません。電波が悪いときは、このスマホにためておいて、あとで送ります。 */
(function(){
  const DEV_KEY = "minmachi-fes-2027-device";
  const Q_KEY = "minmachi-fes-2027-logq2";
  const OLD_Q_KEY = "minmachi-fes-2027-logq";   // 前の版がためていた所。のこっていたら引きつぐ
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

  // 前の版でたまったままの記録を、番号（id）を付けて引きつぐ。うつせたのを確かめてから、もとを消す
  function takeOld(){
    let o; try { o = JSON.parse(get(OLD_Q_KEY) || "[]"); } catch(e){ return; }
    if (!Array.isArray(o) || !o.length) return;
    const q = o.map(x => Object.assign({ id: newId() + newId() }, x)).concat(queue()), v = JSON.stringify(q);
    set(Q_KEY, v);
    if (get(Q_KEY) === v) set(OLD_Q_KEY, "[]");
  }

  /* 送ったあと、シートの返事（ok）を見てから消す。
     前の版は返事を見ない送り方（no-cors）で、シートが混んで失敗しても「送れた」と思って消していた。
     - ok … 記録できた → 消す
     - bad … 何度送っても受けつけられない中身 → 消す（ためておくと、うしろの記録まで止まるため）
     - それ以外（電波がない・シートが混んでいる）→ 残して、15秒・30秒・1分…と間をあけて送りなおす */
  let flushing = false, wait = 0, timer = 0;
  const drop = id => { const q = queue(), i = q.findIndex(x => x.id === id); if (i >= 0){ q.splice(i, 1); set(Q_KEY, JSON.stringify(q)); } };
  async function sendAll(){
    for (let ev = queue()[0]; ev; ev = queue()[0]){
      let r = null;
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 45000);   // シートは混むと30秒ほど待つことがある
      try { r = await (await fetch(URL_, { method:"POST", body: JSON.stringify(ev), keepalive:true, signal: ctl.signal })).json(); }
      catch(e){} finally { clearTimeout(t); }
      if (r && (r.ok || r.reason === "bad")){ drop(ev.id); wait = 0; continue; }
      return false;
    }
    return true;
  }
  async function flush(){
    if (!enabled || flushing) return;
    takeOld();
    if (!queue().length) return;
    flushing = true; clearTimeout(timer);
    let ok = false;
    try {   // 2つのタブで開いていても、送るのは1つだけ
      ok = navigator.locks ? await navigator.locks.request("minmachi-log", { ifAvailable:true }, l => l ? sendAll() : false) : await sendAll();
    } catch(e){} finally { flushing = false; }
    if (!ok){ wait = Math.min(wait ? wait * 2 : 15000, 240000); timer = setTimeout(flush, wait + Math.random() * 4000); }
  }

  // ev: { game, kind, no, name, level }   test: true なら「テスト」として記録
  function send(ev, test){
    if (!enabled) return;
    const q = queue();
    q.push(Object.assign({ type:"log", id: newId() + newId(), device: device(), at: new Date().toISOString(), test: !!test }, ev));
    set(Q_KEY, JSON.stringify(q.slice(-200)));
    flush();
  }

  // 受け取り確認。返り値: { ok:true } / { ok:false, reason:"already", at:"13:05" } / { ok:false, reason:"pass" }
  async function receive(game, pass, test){
    if (!enabled) throw new Error("off");
    const res = await fetch(URL_, { method:"POST", body: JSON.stringify({ type:"receive", game, pass, device: device(), test: !!test }) });
    return await res.json();
  }


  /* ---------- 景品交換の部品（全部集めた画面に置く） ----------
     記録の受け口URLが空のあいだは、このスマホの中だけで「交換済み」にする（デモ用の合言葉は DEMO_PASS）。
     URLを入れたあとは、合言葉の確認と二重交換のチェックをスプレッドシート側で行う。 */
  const DEMO_PASS = "0117";
  const RV_KEY = g => "minmachi-fes-2027-recv-" + g;
  const RV_CSS = `
  .rv{margin-top:12px}
  .rv-open{font:inherit;font-weight:700;font-size:17px;color:#fff;background:#55260f;border:none;border-radius:999px;padding:11px 22px;cursor:pointer}
  .rv-ok{display:inline-block;margin:0;font-weight:700;font-size:16px;background:#fff;border:2px solid #3f8f72;color:#3f8f72;border-radius:12px;padding:6px 14px}
  .px{position:fixed;inset:0;z-index:45;background:#fbf6f2;display:none;flex-direction:column;align-items:center;justify-content:center;padding:24px 18px;text-align:center;color:#55260f;overflow:auto}
  .px.show{display:flex}
  .px .px-card{width:100%;max-width:380px;background:#fff;border:4px solid #c98f88;border-radius:26px;padding:22px 18px}
  .px .px-for{font-size:14px;font-weight:700;color:#7a5240;margin:0}
  .px .px-game{font-size:20px;font-weight:700;margin:6px 0 0}
  .px .px-big{font-size:34px;font-weight:700;line-height:1.3;margin:10px 0 6px}
  .px .px-meta{font-size:13px;color:#7a5240;margin:0}
  .px .px-staff{margin-top:18px;border-top:2px dotted #d9c7bd;padding-top:14px}
  .px .px-staff p{margin:0 0 8px;font-size:14px;font-weight:700}
  .px .px-row{display:flex;gap:6px;justify-content:center}
  .px input{font:inherit;font-size:18px;min-width:0;flex:1;max-width:170px;padding:8px 10px;border:2px solid #55260f;border-radius:12px;color:#55260f;text-align:center}
  .px .px-go{font:inherit;font-weight:700;font-size:15px;color:#fff;background:#55260f;border:none;border-radius:12px;padding:0 14px;cursor:pointer}
  .px .px-msg{margin:10px 0 0;min-height:1.4em;font-size:14px;font-weight:700;color:#b5536a}
  .px .px-done{display:inline-block;margin:6px 0 4px;font-size:40px;font-weight:700;color:#fff;background:#3f8f72;border-radius:18px;padding:6px 22px}
  .px .px-close{margin-top:16px;font:inherit;font-weight:700;font-size:15px;color:#55260f;background:#fff;border:2px solid #d9c7bd;border-radius:999px;padding:9px 26px;cursor:pointer}`;
  let rvCss = false, px = null;
  const hhmm = d => { const t = new Date(d); return isNaN(t) ? "" : String(t.getHours()).padStart(2, "0") + ":" + String(t.getMinutes()).padStart(2, "0"); };
  const escH = t => String(t).replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]));

  function css(){ if (!rvCss){ const st = document.createElement("style"); st.textContent = RV_CSS; document.head.appendChild(st); rvCss = true; } }

  function showDone(game, at){
    px.querySelector(".px-card").innerHTML =
      `<p class="px-for">${escH(game)}</p><div class="px-done">交換済み</div>` +
      `<p class="px-meta">${hhmm(at)} に交換しました　番号 ${escH(device())}</p>`;
  }

  function openExchange(game, test, onChange){
    css();
    if (!px){
      px = document.createElement("div");
      px.className = "px";
      px.setAttribute("role", "dialog");
      px.setAttribute("aria-modal", "true");
      document.body.appendChild(px);
    }
    px.innerHTML = `<div class="px-card"></div><button type="button" class="px-close">とじる</button>`;
    px.querySelector(".px-close").addEventListener("click", () => { px.classList.remove("show"); onChange(); });
    const done = get(RV_KEY(game));
    if (done){ showDone(game, done); px.classList.add("show"); return; }
    px.querySelector(".px-card").innerHTML =
      `<p class="px-for">この画面をスタッフに見せてください</p>` +
      `<p class="px-game">${escH(game)}</p>` +
      `<div class="px-big">${game === "謎解き" ? "謎解きクリア！" : "全部あつめました！"}<br>景品と交換</div>` +
      `<p class="px-meta">${hhmm(new Date())}　番号 ${escH(device())}</p>` +
      `<div class="px-staff"><p>スタッフの方へ：合言葉を入れて「交換済みにする」</p>` +
      `<div class="px-row"><input type="text" class="px-pass" placeholder="合言葉" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">` +
      `<button type="button" class="px-go">交換済みにする</button></div><p class="px-msg"></p></div>`;
    px.classList.add("show");
    const pass = px.querySelector(".px-pass"), go = px.querySelector(".px-go"), msg = px.querySelector(".px-msg");
    pass.addEventListener("keydown", e => { if (e.key === "Enter") go.click(); });
    go.addEventListener("click", async () => {
      const v = pass.value.normalize("NFKC").trim();   // 全角で入っても半角に直す
      if (!v){ msg.textContent = "合言葉を入れてください"; return; }
      go.disabled = true; msg.textContent = "";
      if (!enabled){   // デモ：このスマホの中だけ
        if (v !== DEMO_PASS){ msg.textContent = "合言葉がちがいます"; go.disabled = false; return; }
        const at = new Date().toISOString(); set(RV_KEY(game), at); showDone(game, at); return;
      }
      msg.style.color = "#7a5240"; msg.textContent = "確認しています…";
      try {
        const r = await receive(game, v, test);
        msg.style.color = "";
        if (r && r.ok){ const at = new Date().toISOString(); set(RV_KEY(game), at); showDone(game, at); return; }
        if (r && r.reason === "already"){
          const at = new Date(); set(RV_KEY(game), at.toISOString());
          px.querySelector(".px-card").innerHTML =
            `<p class="px-for">${escH(game)}</p><div class="px-done">交換済み</div>` +
            `<p class="px-meta">この番号は ${escH(r.at || "")} にもう交換しています</p>`;
          return;
        }
        msg.textContent = r && r.reason === "pass" ? "合言葉がちがいます" : "うまく記録できませんでした。もう一度おしてください";
      } catch(e){
        msg.style.color = ""; msg.textContent = "送れませんでした。電波のいいところでもう一度おしてください";
      }
      go.disabled = false;
    });
  }

  function mountReceive(el, game, test){
    if (!el) return;
    css();
    el.hidden = false;
    el.classList.add("rv");
    const done = get(RV_KEY(game));
    const redraw = () => mountReceive(el, game, test);
    if (done){
      el.innerHTML = `<button type="button" class="rv-ok">景品交換済み（${hhmm(done)}）</button>`;
    } else {
      el.innerHTML = `<button type="button" class="rv-open">景品と交換する</button>`;
    }
    el.querySelector("button").addEventListener("click", () => openExchange(game, test, redraw));
  }
  function clearReceived(game){ try { localStorage.removeItem(RV_KEY(game)); } catch(e){} }
  function mountNote(el){ if (el && enabled){ el.hidden = false; el.textContent = "人数を数えるため、個人がわからない形で記録します（名前や連絡先はとりません）。"; } }

  window.addEventListener("online", () => { wait = 0; flush(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) flush(); });
  setTimeout(flush, 1500);

  window.MinmachiLog = { enabled, send, receive, device, renewDevice, flush, mountReceive, clearReceived, mountNote };
})();
