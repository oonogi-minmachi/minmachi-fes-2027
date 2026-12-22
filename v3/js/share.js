/* 絵（画像）を保存する・送る部品。記念カードと木の写真で使う。
   絵はスマホの中だけで作り、どこにも送らない。送る先は、押した人がスマホの共有画面で選ぶ。 */
const SharePic = {
  blob: cv => new Promise((ok, ng) => cv.toBlob(b => b ? ok(b) : ng(new Error("blob")), "image/png")),
  // 返り値: "shared" / "saved" / "cancel" / "hold"（長押しで保存してもらう）
  async go(blob, name, text){
    const file = new File([blob], name, { type:"image/png" });
    if (navigator.canShare && navigator.canShare({ files:[file] }) && matchMedia("(pointer: coarse)").matches){
      try { await navigator.share({ files:[file], text }); return "shared"; }
      catch(e){ if (e && e.name === "AbortError") return "cancel"; }
    }
    if (/iPhone|iPad|iPod/i.test(navigator.userAgent) || (window.MinmachiInApp && MinmachiInApp.app)) return "hold";
    const a = document.createElement("a"), u = URL.createObjectURL(blob);
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 10000);
    return "saved";
  }
};
