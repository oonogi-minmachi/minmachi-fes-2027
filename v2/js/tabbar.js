/* 画面の下のタブ（全ページ共通）。
   タブの名前を変えるときは、下の label を書きかえるだけ。
   pages … そのタブを「いま開いている」と光らせるページのファイル名。
   4つ目のタブは、ときどき使う機能（おみくじなど）をまとめる場所。機能を足しても、タブは増やさない。 */
const APP_TABS = [
  { href:"./",         label:"マップ",     icon:"map",   pages:["", "index.html"] },
  { href:"stamp.html", label:"スタンプ",   icon:"stamp", pages:["stamp.html"] },
  { href:"nazo.html",  label:"謎解き",     icon:"nazo",  pages:["nazo.html"] },
  { href:"extra.html", label:"おたのしみ", icon:"extra", pages:["extra.html", "omikuji.html"] }
];

(function(){
  const ICONS = {
    map:   '<path d="M9 4 3 6.2v13.6L9 18l6 2 6-2.2V4.2L15 6 9 4z"/><path d="M9 4v14M15 6v14"/>',
    stamp: '<path d="M9.5 3.5h5v3.2c0 1-.6 1.8-1 2.6l-.4.9h-2.2l-.4-.9c-.4-.8-1-1.6-1-2.6z"/><rect x="4.5" y="12" width="15" height="4" rx="1"/><path d="M6 19.5h12"/>',
    nazo:  '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/><path d="M8.6 8.9a2 2 0 1 1 2.7 1.8c-.5.2-.8.6-.8 1.1v.4"/><path d="M10.5 14.3v.01"/>',
    extra: '<rect x="3.5" y="9" width="17" height="11.5" rx="1.5"/><path d="M3.5 13h17M12 9v11.5"/><path d="M12 9C10.5 5.2 6.5 4.6 6.5 7c0 1.6 2.6 2 5.5 2zM12 9c1.5-3.8 5.5-4.4 5.5-2 0 1.6-2.6 2-5.5 2z"/>'
  };
  const CSS = `
  @view-transition{navigation:auto}
  body{padding-bottom:calc(78px + env(safe-area-inset-bottom))}
  .appbar{position:fixed;left:0;right:0;bottom:0;z-index:15;background:rgba(255,255,255,.96);
    -webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border-top:1px solid #e8d9d0;
    padding:6px 6px calc(6px + env(safe-area-inset-bottom));view-transition-name:appbar}
  .appbar ul{list-style:none;margin:0 auto;padding:0;max-width:560px;display:grid;grid-template-columns:repeat(4,1fr);gap:2px}
  .appbar a{display:flex;flex-direction:column;align-items:center;gap:2px;padding:5px 0 3px;border-radius:14px;
    color:#9a7a6b;text-decoration:none;font-weight:700;font-size:11.5px;line-height:1.2;-webkit-tap-highlight-color:transparent}
  .appbar svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
  .appbar a[aria-current="page"]{color:#55260f}
  .appbar a[aria-current="page"] .ic{background:#e4b8b3}
  .appbar .ic{display:flex;align-items:center;justify-content:center;width:52px;height:30px;border-radius:999px;transition:background .2s}
  .appbar a:active .ic{background:#f3e2da}`;

  const st = document.createElement("style");
  st.textContent = CSS;
  document.head.appendChild(st);

  const here = location.pathname.split("/").pop();
  const nav = document.createElement("nav");
  nav.className = "appbar";
  nav.setAttribute("aria-label", "ページの切りかえ");
  nav.innerHTML = "<ul>" + APP_TABS.map(t =>
    `<li><a href="${t.href}"${t.pages.includes(here) ? ' aria-current="page"' : ""}>` +
    `<span class="ic"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[t.icon] || ""}</svg></span>${t.label}</a></li>`
  ).join("") + "</ul>";
  document.body.appendChild(nav);

  // ほかのタブのページを先に読みこんでおき、切りかえを速くする（通信が節約モードのときはしない）
  window.addEventListener("load", () => {
    const c = navigator.connection;
    if (c && (c.saveData || /2g/.test(c.effectiveType || ""))) return;
    setTimeout(() => APP_TABS.forEach(t => {
      if (t.pages.includes(here)) return;
      const l = document.createElement("link");
      l.rel = "prefetch"; l.href = t.href;
      document.head.appendChild(l);
    }), 1200);
  });
})();
