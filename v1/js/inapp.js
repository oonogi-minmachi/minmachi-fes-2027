/* LINEなどアプリの中のブラウザで開かれたときの対策（stamp.html / nazo.html 共通）
   - スタンプや謎解きの記録は「ブラウザごと」にたまる。LINEの中のブラウザとSafari/Chromeで別々になってしまう。
   - LINEの中で開かれたら、URLに openExternalBrowser=1 を付けて開きなおし、外のブラウザ（Safari/Chrome）で開かせる。
     QRのコード（?s= / ?p=）はそのまま引きつぐので、外のブラウザでスタンプが押される。
   - それでも中のブラウザのままのとき（古いLINEなど）や、Instagram・Facebookの中のときは、上に案内を出す。
   - カメラアプリでQRを読んで開いたときは、「次からはページの中のカメラで」と案内する。 */
(function(){
  const ua = navigator.userAgent || "";
  const app = / Line\//i.test(ua) ? "LINE"
    : /Instagram/i.test(ua) ? "Instagram"
    : /FBAN|FBAV|FB_IAB/i.test(ua) ? "Facebook"
    : "";
  const params = new URLSearchParams(location.search);
  const fromQR = params.has("s") || params.has("p");
  let leaving = false;

  if (app === "LINE" && params.get("openExternalBrowser") !== "1"){
    params.set("openExternalBrowser", "1");
    leaving = true;
    location.replace(location.pathname + "?" + params.toString() + location.hash);
  }
  window.MinmachiInApp = { app, leaving };   // leaving のあいだは、ページ側でスタンプを押さない

  const isNazo = /nazo\.html$/.test(location.pathname);
  const thing = isNazo ? "謎解きの記録" : "スタンプ";
  const css = `
  .ia{margin:14px 0 0;padding:12px 14px;border-radius:14px;font-size:15px;line-height:1.6;text-align:left}
  .ia b{display:block;font-size:16px;margin-bottom:2px}
  .ia-warn{background:#fff4d6;border:2px solid #e0a82e;color:#55260f}
  .ia-tip{background:#eef7f2;border:2px solid #3f8f72;color:#244f40;position:relative;padding-right:40px}
  .ia-x{position:absolute;top:6px;right:6px;width:30px;height:30px;border:none;background:none;font:inherit;font-size:20px;line-height:1;color:inherit;cursor:pointer}`;
  const st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  if (app){
    const how = /iPhone|iPad|iPod/i.test(ua)
      ? "右上（または右下）のメニューから「Safariで開く」"
      : "右上の「︙」から「ブラウザで開く」（「他のアプリで開く」）";
    const box = document.createElement("div");
    box.className = "ia ia-warn";
    box.innerHTML = `<b>${app}の中で開いています</b>`
      + `${thing}はブラウザごとにたまるので、${how}を選んで、いつものブラウザで開いてください。`
      + `${app}の中ではカメラが使えないこともあります。`;
    const at = document.querySelector(".notice");
    if (at) at.parentNode.insertBefore(box, at); else document.body.prepend(box);
  } else if (fromQR){
    const box = document.createElement("div");
    box.className = "ia ia-tip";
    box.innerHTML = `<b>次のQRからは、このページで読もう</b>`
      + `下の「カメラでQRを読みとる」を使ってください。ほかのアプリで読むとブラウザが変わり、${thing}が別々になってしまうことがあります。`
      + `<button class="ia-x" type="button" aria-label="とじる">×</button>`;
    box.querySelector(".ia-x").addEventListener("click", () => box.remove());
    const at = document.getElementById("scan");
    if (at) at.parentNode.insertBefore(box, at); else document.body.prepend(box);
  }
})();
