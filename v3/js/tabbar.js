/* 画面の下のタブ（全ページ共通）。
   タブの名前を変えるときは、下の label を書きかえるだけ。
   pages … そのタブを「いま開いている」と光らせるページのファイル名。
   4つ目のタブは、ときどき使う機能（おみくじなど）をまとめる場所。機能を足しても、タブは増やさない。 */
const APP_TABS = [
  { href:"./",         label:"マップ",     icon:"map",   pages:["", "index.html"] },
  { href:"stamp.html", label:"スタンプ",   icon:"stamp", pages:["stamp.html"] },
  { href:"nazo.html",  label:"謎解き",     icon:"nazo",  pages:["nazo.html"] },
  { href:"extra.html", label:"おたのしみ", icon:"extra", pages:["extra.html", "omikuji.html", "board.html", "tree.html", "card.html", "mukashi.html"] }
];
const APP_DEMO = true;   // 試作のあいだは true（お知らせ・ひとことボード・管理ページが「テスト」で動く）。本番では false

(function(){
  const ICONS = {
    map:   '<path d="M9 4 3 6.2v13.6L9 18l6 2 6-2.2V4.2L15 6 9 4z"/><path d="M9 4v14M15 6v14"/>',
    stamp: '<path d="M9.5 3.5h5v3.2c0 1-.6 1.8-1 2.6l-.4.9h-2.2l-.4-.9c-.4-.8-1-1.6-1-2.6z"/><rect x="4.5" y="12" width="15" height="4" rx="1"/><path d="M6 19.5h12"/>',
    nazo:  '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/><path d="M8.6 8.9a2 2 0 1 1 2.7 1.8c-.5.2-.8.6-.8 1.1v.4"/><path d="M10.5 14.3v.01"/>',
    extra: '<rect x="3.5" y="9" width="17" height="11.5" rx="1.5"/><path d="M3.5 13h17M12 9v11.5"/><path d="M12 9C10.5 5.2 6.5 4.6 6.5 7c0 1.6 2.6 2 5.5 2zM12 9c1.5-3.8 5.5-4.4 5.5-2 0 1.6-2.6 2-5.5 2z"/>'
  };
  const CSS = `
  @view-transition{navigation:auto}
  /* ページを切りかえるとき、下のタブは動かさない（前のページの位置から動いて見えないように）。
     切りかわるのはタブより上の中身だけ */
  ::view-transition-group(appbar),::view-transition-new(appbar){animation:none}
  ::view-transition-old(appbar){display:none}
  html{scrollbar-gutter:stable}
  body{padding-bottom:calc(78px + env(safe-area-inset-bottom))}
  header{padding-top:calc(18px + env(safe-area-inset-top)) !important}
  .top{padding-top:calc(14px + env(safe-area-inset-top)) !important}
  .v3tag{position:absolute;right:10px;top:calc(4px + env(safe-area-inset-top));z-index:4;font-size:10px;font-weight:700;line-height:1;
    color:#fff;background:#55260f;border-radius:999px;padding:4px 8px;pointer-events:none}
  .appbar{position:fixed;left:0;right:0;bottom:0;z-index:15;background:rgba(255,255,255,.96);
    -webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border-top:1px solid #e8d9d0;
    padding:6px 6px calc(6px + env(safe-area-inset-bottom));view-transition-name:appbar;
    transform:translateZ(0);-webkit-transform:translateZ(0)}
  .appbar ul{list-style:none;margin:0 auto;padding:0;max-width:560px;display:grid;grid-template-columns:repeat(4,1fr);gap:2px}
  .appbar a{display:flex;flex-direction:column;align-items:center;gap:2px;padding:5px 0 3px;border-radius:14px;
    color:#9a7a6b;text-decoration:none;font-weight:700;font-size:11.5px;line-height:1.2;-webkit-tap-highlight-color:transparent}
  .appbar svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
  .appbar a[aria-current="page"]{color:#55260f}
  .appbar a[aria-current="page"] .ic{background:#e4b8b3}
  .appbar .ic{display:flex;align-items:center;justify-content:center;width:52px;height:30px;border-radius:999px;transition:background .2s}
  .appbar a:active .ic{background:#f3e2da}
  .notice-bar{position:fixed;left:8px;right:8px;top:calc(8px + env(safe-area-inset-top));z-index:18;max-width:544px;margin:0 auto;
    display:flex;gap:10px;align-items:flex-start;background:#55260f;color:#fff;border-radius:16px;padding:11px 8px 11px 14px;
    box-shadow:0 6px 20px rgba(85,38,15,.3);font-size:15px;line-height:1.55;animation:nb-in .35s ease-out both}
  @keyframes nb-in{from{transform:translateY(-120%);opacity:0}}
  .notice-bar svg{flex:none;width:22px;height:22px;margin-top:1px;fill:none;stroke:#ffd7c8;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  .notice-bar .nb-t{flex:1;min-width:0;overflow-wrap:anywhere}
  .notice-bar .nb-t small{display:block;font-size:11px;color:#f3c9bb;font-weight:700}
  .notice-bar button{flex:none;width:32px;height:32px;margin:-4px 0;border:none;background:none;color:#fff;font:inherit;font-size:20px;line-height:1;cursor:pointer}
  @media (prefers-reduced-motion: reduce){.notice-bar{animation:none}}`;

  const st = document.createElement("style");
  st.textContent = CSS;
  document.head.appendChild(st);

  // どのページでも、バージョン3のお試しだと分かるように（本番に入れるときはこの3行を消す）
  const tag = document.createElement("div");
  tag.className = "v3tag"; tag.textContent = "バージョン3 お試し";
  document.body.appendChild(tag);

  const here = location.pathname.split("/").pop();
  const nav = document.createElement("nav");
  nav.className = "appbar";
  nav.setAttribute("aria-label", "ページの切りかえ");
  nav.innerHTML = "<ul>" + APP_TABS.map(t =>
    `<li><a href="${t.href}"${t.pages.includes(here) ? ' aria-current="page"' : ""}>` +
    `<span class="ic"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[t.icon] || ""}</svg></span>${t.label}</a></li>`
  ).join("") + "</ul>";
  document.body.appendChild(nav);

  // 一度ひらけば電波が弱くても動くように（sw.js）。ホーム画面から開いたときは全画面のアプリになる（manifest.webmanifest）
  if ("serviceWorker" in navigator && location.protocol === "https:"){
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }

  /* お知らせ：管理ページから送った一言を、画面の上に帯で出す（通知ではない。開いているあいだ60秒ごとに見にいく）
     ひとことボードのページは、ボードといっしょに読む（window.MinmachiFeed.onBoard を使う） */
  const NB_KEY = "minmachi-v3-notice-seen";
  let nb = null;
  function showNotice(n){
    if (!n || !n.id || n.id === localStorage.getItem(NB_KEY)){ if (nb && (!n || nb.dataset.id !== n.id)){ nb.remove(); nb = null; } return; }
    if (nb && nb.dataset.id === n.id) return;
    if (nb) nb.remove();
    nb = document.createElement("div");
    nb.className = "notice-bar"; nb.setAttribute("role", "status"); nb.dataset.id = n.id;
    nb.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h3l6 4V6L7 10z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/></svg>'
      + '<div class="nb-t"><small></small><span></span></div><button type="button" aria-label="とじる">×</button>';
    nb.querySelector("small").textContent = "お知らせ" + (n.at ? "（" + n.at + "）" : "");
    nb.querySelector("span").textContent = n.text;
    nb.querySelector("button").addEventListener("click", () => { try { localStorage.setItem(NB_KEY, n.id); } catch(e){} nb.remove(); nb = null; });
    document.body.appendChild(nb);
  }
  const feed = { onBoard: null, every: 60000 };
  window.MinmachiFeed = feed;
  let ftimer = 0;
  async function poll(){
    clearTimeout(ftimer);
    const url = typeof MINMACHI_LOG_URL === "string" ? MINMACHI_LOG_URL.trim() : "";
    if (!/^https:\/\//.test(url)){ if (feed.onBoard) feed.onBoard(null, "off"); return; }
    if (!document.hidden){
      try {
        const q = "?type=feed&test=" + (APP_DEMO ? "1" : "0") + (feed.onBoard ? "&board=1" : "");
        const r = await (await fetch(url + q, { cache: "no-store" })).json();
        showNotice(r.notice);
        if (feed.onBoard) feed.onBoard(r.board, r.board ? "" : "old");
      } catch(e){ if (feed.onBoard) feed.onBoard(null, "net"); }
    }
    ftimer = setTimeout(poll, feed.every + Math.random() * 5000);   // みんなが同じ瞬間に読みにいかないよう少しずらす
  }
  feed.poll = poll;
  window.addEventListener("load", () => setTimeout(poll, 800));
  document.addEventListener("visibilitychange", () => { if (!document.hidden) poll(); });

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
