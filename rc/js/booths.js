/* =====================================================================
   ブースの一覧。会場マップ（index.html）の EVENTS と同じ番号・同じ並びにしています（中身は仮）。
   code … QRコードに入れる合言葉（stamp.html?s=合言葉 で開くとスタンプが押される）。
          番号ではなく合言葉にしているのは、URLを書きかえて押せないようにするため。
   color は c1〜c7 のどれか。
   ===================================================================== */
const BOOTHS = [
  { no:1, code:"vrvn", color:"c3", icon:"map",     title:"大野木学区 みんま知図展" },
  { no:2, code:"i5jc", color:"c6", icon:"talk",    title:"知図を囲んでおしゃべり" },
  { no:3, code:"6fw6", color:"c2", icon:"easel",   title:"みんまちプロジェクトの展示" },
  { no:4, code:"mme9", color:"c5", icon:"camera",  title:"写真展" },
  { no:5, code:"tv2k", color:"c7", icon:"candy",   title:"みんまち駄菓子屋さん" },
  { no:6, code:"39q4", color:"c1", icon:"nazo",    title:"謎解き" },
  { no:7, code:"56fm", color:"c1", icon:"koma",    title:"むかしあそび体験" },
  { no:8, code:"zbiw", color:"c2", icon:"boccia",  title:"ボッチャ体験" },
  { no:9, code:"zigx", color:"c5", icon:"cornhole", title:"大野木みんまちコーンホール" },
  { no:10, code:"vjy8", color:"c7", icon:"tag",    title:"がらくた市" },
  { no:11, code:"n9hj", color:"c4", icon:"onigiri", title:"おにぎりとお味噌汁" },
  { no:12, code:"axjn", color:"c6", icon:"daikon", title:"野菜販売" }
];
const STAMP_MARK = "済";   // 絵がないブースのときに真ん中に出す字
/* スタンプの絵（24×24 の線画）。BOOTHS の icon で選ぶ。class="f" はぬりつぶし */
const STAMP_ICONS = {
  map:      '<path d="M3.5 6.5 9 4.5l6 2 5.5-2v13l-5.5 2-6-2-5.5 2z"/><path d="M9 4.5v13M15 6.5v13"/><circle class="f" cx="12" cy="11" r="1.6"/>',
  talk:     '<path d="M3 4.5h10.5a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H8l-3 2.8V12.5H3a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1z"/><path d="M17 8.5h3a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-1v2.8l-3-2.8h-4a1 1 0 0 1-1-1v-1.5"/><circle class="f" cx="6" cy="8.5" r=".9"/><circle class="f" cx="8.5" cy="8.5" r=".9"/><circle class="f" cx="11" cy="8.5" r=".9"/>',
  easel:    '<rect x="4" y="3" width="16" height="11" rx="1"/><path d="M12 14v3M7 21l5-4 5 4"/><path d="M7 10.5l3-3 2.5 2 4-4"/>',
  camera:   '<path d="M4 7.5h3l1.8-2.5h6.4L17 7.5h3a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.8"/><circle class="f" cx="17.8" cy="10" r=".9"/>',
  candy:    '<circle cx="12" cy="12" r="4.2"/><path d="M8.3 10 3.5 7v10l4.8-3M15.7 10 20.5 7v10l-4.8-3"/><path d="M10 10.5c1.3.8 2.7.8 4 0M10 13.5c1.3.8 2.7.8 4 0"/>',
  onigiri:  '<path d="M12 3.5c-2.3 0-9 10.3-9 14.2C3 19.5 4.2 20.5 6 20.5h12c1.8 0 3-1 3-2.8 0-3.9-6.7-14.2-9-14.2z"/><rect class="f" x="8.5" y="14" width="7" height="6.5" rx=".5"/><circle class="f" cx="10" cy="10" r=".7"/><circle class="f" cx="13.5" cy="8.5" r=".7"/>',
  nazo:     '<circle cx="10" cy="10" r="6.2"/><path d="m14.6 14.6 5.4 5.4"/><path d="M8.1 8.3a1.9 1.9 0 1 1 2.7 1.8c-.5.2-.8.6-.8 1.1v.3"/><circle class="f" cx="10" cy="13.4" r=".8"/>',
  koma:     '<path d="M12 2.5v3.5"/><path d="M4.5 10.5c0-2.4 3.4-4.5 7.5-4.5s7.5 2.1 7.5 4.5c0 2.6-3.4 6.4-7.5 11-4.1-4.6-7.5-8.4-7.5-11z"/><path d="M4.8 11.3c2.1 1.4 4.6 2 7.2 2s5.1-.6 7.2-2"/><path d="M2 6.5c1-1 2-1.3 3-1M22 6.5c-1-1-2-1.3-3-1"/>',
  boccia:   '<circle cx="7.5" cy="15.5" r="4.3"/><circle cx="17" cy="15" r="3.8"/><circle class="f" cx="12.5" cy="7" r="2.2"/><path d="M5 14c.6-1.2 1.6-1.9 2.8-2"/>',
  cornhole: '<path d="M3 20 7.5 5.5h9L21 20z"/><circle cx="12" cy="9.5" r="2"/><rect class="f" x="13.5" y="14.5" width="4.5" height="3.4" rx=".9" transform="rotate(-15 15.7 16.2)"/>',
  tag:      '<path d="M3 11.5V4h7.5L21 14.5 13.5 22z"/><circle cx="7.3" cy="8.3" r="1.6"/><path d="M11 13.5l2.5 2.5M13 11.5l2.5 2.5"/>',
  daikon:   '<path d="M8.6 10c0 5.4 1.2 9.2 3.4 11.5 2.2-2.3 3.4-6.1 3.4-11.5z"/><path d="M12 10V5M12 7 8.5 3.5M12 7l3.5-3.5M12 5.5 12 2.5"/><path d="M10 14h1.5M12.5 17H14"/>'
};
/* ブースの色（c1〜c7）。各ページの :root と同じ色 */
const BOOTH_COLORS = { c1:"#f2a77e", c2:"#7fb8e0", c3:"#ef8fa6", c4:"#efc84a", c5:"#c99ad0", c6:"#7fc4a8", c7:"#f08f6b" };
/* このスマホにたまったスタンプ（押した順の番号）と、おみくじの結果。木と記念カードで使う */
const MY = {
  stamps(){ try { const a = JSON.parse(localStorage.getItem("minmachi-fes-2027-stamps") || "[]");
    return Array.isArray(a) ? a.map(c => BOOTHS.find(b => b.code === c)).filter(Boolean) : []; } catch(e){ return []; } },
  omikuji(){ try { const r = JSON.parse(localStorage.getItem("minmachi-fes-2027-omikuji") || "null"); return r && r.rank ? r : null; } catch(e){ return null; } },
  /* おみくじ：だれでも1回。ひとことボードに書いたら、もう1回（もらえるのは1回だけ。全部で2回まで）
     used:引いた数  plus:ひとことを書いた  n:今までの全部の数  list:引いた順の結果（リセットしても消えない） */
  KUJI:"minmachi-fes-2027-omikuji-rireki", _k:null,
  kuji(){
    let k = this._k; try { k = JSON.parse(localStorage.getItem(this.KUJI) || "null") || k; } catch(e){}
    let list = k && Array.isArray(k.list) ? k.list.filter(r => r && r.rank) : [];
    if (!k){ const r = this.omikuji(); if (r) list = [r]; }   // 1回だけだったころに引いた分も、1回目として数える
    const n = Math.max(list.length, k && Number(k.n) || 0), used = k && k.used != null ? Number(k.used) || 0 : Math.min(1, n), plus = !!(k && k.plus);
    return { n, list, used, plus, left: Math.max(0, 1 + plus - used) };
  },
  kujiSave(c){ const { n, list, used, plus } = Object.assign(this.kuji(), c); this._k = { n, list, used, plus }; try { localStorage.setItem(this.KUJI, JSON.stringify(this._k)); } catch(e){} },
  kujiAdd(r){ const k = this.kuji(); this.kujiSave({ n:k.n + 1, used:k.used + 1, list:[...k.list, r].slice(-50) }); this.kujiCard(r); },
  kujiPlus(){ if (this.kuji().plus) return false; this.kujiSave({ plus:true }); return true; },   // ひとことが送れたとき。はじめての1回だけ true
  kujiReset(){ this.kujiSave({ used:0, plus:false }); },   // 受付用：最初の状態にもどす（引いた紙は残る）
  kujiCard(r){ try { localStorage.setItem("minmachi-fes-2027-omikuji", JSON.stringify(r)); } catch(e){} },   // 記念カードに入れる1まい
  words(){ try { const a = JSON.parse(localStorage.getItem("minmachi-fes-2027-board-mine") || "[]"); return Array.isArray(a) ? a.filter(m => m && m.t).map(m => String(m.t)) : []; } catch(e){ return []; } }
};
