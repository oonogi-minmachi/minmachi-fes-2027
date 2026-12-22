/* LINEなど、アプリの中のブラウザで開かれたときの対策（来場者が見る全ページ共通。body のいちばん先に読みこむ）
   - スタンプなどの記録は「ブラウザごと」にたまる。アプリの中と、いつものブラウザ（Safari/Chrome）とで別々になってしまう。
   - LINEの中 … URLに openExternalBrowser=1 を付けて開きなおす。LINEが、スマホのいつものブラウザで開いてくれる。
     QRの合言葉（?s= / ?p=）や #1f はそのまま引きつぐ。スタンプは、開いた先のブラウザで1回だけ押される。
   - ほかのアプリの中（Instagram・Facebook・X など）… ページからは切りかえられないので、開き方の案内を出す。
   - 案内が出ているあいだは、QRのスタンプを押さずに待つ（MinmachiInApp.ready）。「このまま」を選んだら、そこで押す。
   - ふつうのブラウザ、ホーム画面から開いたとき、会場の画面（?screen=1）では何もしない。
   - カメラアプリでQRを読んで開いたときは、「次からはページの中のカメラで」と案内する。 */
(function(){
  const ua = navigator.userAgent || "";
  const ios = /iPhone|iPad|iPod/i.test(ua);
  const params = new URLSearchParams(location.search);
  const EXT = "openExternalBrowser", OK = "minmachi-fes-2027-inapp-ok";
  const home = navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
  const app = home || params.get("screen") === "1" ? ""
    : / Line\//i.test(ua) ? "LINE"
    : /Instagram/i.test(ua) ? "Instagram"
    : /Barcelona/i.test(ua) ? "Threads"
    : /FBAN|FBAV|FB_IAB/i.test(ua) ? "Facebook"
    : /Twitter/i.test(ua) ? "X"
    : /musical_ly|Bytedance|TikTok/i.test(ua) ? "TikTok"
    : /YJApp/i.test(ua) ? "Yahoo! JAPANアプリ"
    : /; wv\)/i.test(ua) || (ios && !/Safari/i.test(ua)) ? "アプリ"
    : "";
  const fromQR = params.has("s") || params.has("p");
  const seen = () => { try { return sessionStorage.getItem(OK) === "1"; } catch(e){ return false; } };
  const waiting = [];
  let held = !!app && !seen();

  window.MinmachiInApp = {
    app,
    // QRで来たときの処理は、これに渡す。ふつうのブラウザならすぐ、アプリの中なら「このまま」を選んだあとに動く
    ready(fn){ if (held) waiting.push(fn); else fn(); }
  };

  // いまのページのアドレス。ext が true なら、いつものブラウザで開く印を付ける。印のないアドレスには付けない
  function address(ext){
    const p = new URLSearchParams(params);
    p.delete(EXT);
    if (ext) p.set(EXT, "1");
    const q = p.toString();
    return location.pathname + (q ? "?" + q : "") + location.hash;
  }

  if (!app){
    // 開きなおしたあとは、アドレスから印を消しておく
    if (params.has(EXT)) history.replaceState(null, "", address(false));
    if (fromQR) tip();
    return;
  }
  if (!held) return;
  if (app === "LINE" && params.get(EXT) !== "1"){
    location.replace(address(true));
    setTimeout(() => sheet(true), 1200);   // 外で開いたあと、LINEにもどってきたときに見える
  } else sheet(false);

  function style(css){ const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st); }

  function sheet(opened){
    style(`
    .ias{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(60,28,12,.55);overflow:auto}
    .ias div{width:100%;max-width:380px;margin:auto;padding:22px 20px 18px;border-radius:20px;background:#fff;color:#55260f;font-size:15.5px;line-height:1.7;text-align:left}
    .ias h2{margin:0 0 8px;font-size:19px;line-height:1.45;text-align:center;color:inherit}
    .ias p{margin:0 0 10px}
    .ias button{display:block;width:100%;margin-top:9px;padding:12px;border:2px solid #d9c7bd;border-radius:999px;background:#fff;color:#55260f;font:inherit;font-weight:700;font-size:16px;cursor:pointer}
    .ias button.main{border-color:#55260f;background:#55260f;color:#fff}
    .ias button.sub{border:none;padding:8px;font-size:14px;text-decoration:underline;color:#7a5240}
    .ias input{width:100%;margin-top:9px;padding:9px;border:1.5px solid #d9c7bd;border-radius:10px;font-size:16px;color:#55260f;background:#fbf6f2}`);
    const how = ios ? "画面のすみにあるメニュー（「…」など）から、「ブラウザで開く」か「Safariで開く」"
                    : "右上の「︙」や「…」から、「ブラウザで開く」か「Chromeで開く」";
    const el = document.createElement("section");
    el.className = "ias";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-labelledby", "ias-t");
    el.innerHTML = `<div><h2 id="ias-t">${opened ? "いつものブラウザで開きました" : "いつものブラウザで開いてください"}</h2>`
      + (opened
        ? `<p>つづきは、開いたほうの画面でどうぞ。こちらはとじて大丈夫です。</p><button type="button" class="main" data-a="again">開かないときは、もう一度</button>`
        : `<p>いまは${app === "アプリ" ? "アプリ" : app}の中で開いています。スタンプなどの記録がばらばらにならないように、${how}を選んでください。</p>`
          + `<p>見つからないときは、アドレスをコピーして、${ios ? "Safari" : "Chrome"}などに貼りつけてください。</p>`)
      + `<button type="button"${opened ? "" : ` class="main"`} data-a="copy">アドレスをコピー</button>`
      + `<button type="button" class="sub" data-a="stay">このまま${app === "アプリ" ? "" : app + "の中で"}つづける</button></div>`;
    el.addEventListener("click", async e => {
      const b = e.target.closest("button"), a = b && b.dataset.a;
      if (a === "again") location.href = address(true);
      if (a === "copy") copy(b);
      if (a === "stay"){
        try { sessionStorage.setItem(OK, "1"); } catch(_){}
        held = false; el.remove();
        waiting.splice(0).forEach(fn => fn());
      }
    });
    document.body.appendChild(el);
    el.querySelector("button").focus({ preventScroll:true });
  }

  async function copy(b){
    const url = location.origin + address(false);
    try { await navigator.clipboard.writeText(url); b.textContent = "コピーしました"; }
    catch(e){
      // コピーできないアプリでは、アドレスを出して長押しでコピーしてもらう
      if (b.nextElementSibling.tagName === "INPUT") return;
      const i = document.createElement("input");
      i.readOnly = true; i.value = url; i.setAttribute("aria-label", "このページのアドレス");
      b.after(i); i.focus(); i.select();
      b.textContent = "下のアドレスを長押しでコピー";
    }
  }

  function tip(){
    const thing = /nazo\.html$/.test(location.pathname) ? "謎解きの記録" : "スタンプ";
    const put = () => {
      const at = document.getElementById("scan");
      if (!at) return;
      style(`
      .ia{margin:14px 0 0;padding:12px 40px 12px 14px;border-radius:14px;font-size:15px;line-height:1.6;text-align:left;position:relative;background:#eef7f2;border:2px solid #3f8f72;color:#244f40}
      .ia b{display:block;font-size:16px;margin-bottom:2px}
      .ia-x{position:absolute;top:6px;right:6px;width:30px;height:30px;border:none;background:none;font:inherit;font-size:20px;line-height:1;color:inherit;cursor:pointer}`);
      const box = document.createElement("div");
      box.className = "ia";
      box.innerHTML = `<b>次のQRからは、このページで読もう</b>`
        + `下の「カメラでQRを読みとる」を使ってください。ほかのアプリで読むとブラウザが変わり、${thing}が別々になってしまうことがあります。`
        + `<button class="ia-x" type="button" aria-label="とじる">×</button>`;
      box.querySelector(".ia-x").addEventListener("click", () => box.remove());
      at.parentNode.insertBefore(box, at);
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", put); else put();
  }
})();
