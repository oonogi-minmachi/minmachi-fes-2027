/* ページの中でカメラを起動してQRコードを読みとる部品（スタンプラリー・謎解きで共通）。
   使い方: QRScan.open(text => { ...読みとった文字の処理... });
   - BarcodeDetector がある端末（Androidの Chrome など）はそれを使う
   - ない端末（iPhoneの Safari など）は、そのときだけ js/jsQR.min.js を読みこむ
   - カメラが使えないときは「写真をとって読む」と、カメラアプリで読む方法を案内する */
(function(){
  const CSS = `
  .qs{position:fixed;inset:0;z-index:40;background:#1d0f07;display:none;flex-direction:column;color:#fff}
  .qs.show{display:flex}
  .qs .qs-top{display:flex;align-items:center;justify-content:space-between;padding:12px 14px}
  .qs .qs-top b{font-size:17px}
  .qs .qs-x{font:inherit;font-weight:700;font-size:15px;color:#55260f;background:#fff;border:none;border-radius:999px;padding:6px 16px;cursor:pointer}
  .qs .qs-view{position:relative;flex:1;min-height:0;overflow:hidden;background:#000}
  .qs video{width:100%;height:100%;object-fit:cover;display:block}
  .qs .qs-frame{position:absolute;left:50%;top:50%;width:70vmin;height:70vmin;max-width:340px;max-height:340px;transform:translate(-50%,-50%);
    border:3px dashed rgba(255,255,255,.85);border-radius:22px;pointer-events:none}
  .qs .qs-msg{padding:12px 16px 4px;font-size:14px;text-align:center;line-height:1.6}
  .qs .qs-help{display:none;padding:16px;font-size:14px;line-height:1.7;background:#fff;color:#55260f;margin:12px;border-radius:16px}
  .qs .qs-help.show{display:block}
  .qs .qs-help b{display:block;font-size:16px;margin-bottom:6px}
  .qs .qs-help p{margin:0 0 8px}
  .qs .qs-bottom{padding:10px 14px 18px;display:none;gap:8px}
  .qs .qs-bottom.show{display:grid}
  .qs .qs-howto{margin:0;font-size:13px;line-height:1.6;color:#f3e2da;text-align:center}
  .qs .qs-tip{font-size:13px;color:#ffe2d6}
  .qs .qs-photo{font:inherit;font-weight:700;font-size:15px;color:#55260f;background:#ffe2d6;border:none;border-radius:999px;padding:11px;cursor:pointer;width:100%}
  .qs input[type=file]{display:none}`;

  let root, video, msg, help, view, fileIn, bottom, started = 0, tipShown = false, stream = null, timer = 0, detector = null, onDone = null, busy = false;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  function build(){
    if (root) return;
    const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    root = document.createElement("div");
    root.className = "qs";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.innerHTML =
      `<div class="qs-top"><b>QRコードを読みとる</b><button class="qs-x" type="button">やめる</button></div>` +
      `<div class="qs-view"><video playsinline muted autoplay></video><div class="qs-frame"></div></div>` +
      `<div class="qs-help"></div>` +
      `<p class="qs-msg">QRコードをうつしてください（四角は目安です）</p>` +
      `<div class="qs-bottom"><p class="qs-howto">押すとカメラが開きます。QRコードを大きめに写してシャッターを押し、「写真を使用」を押すと自動で読みとります。</p>` +
      `<button class="qs-photo" type="button">写真をとって読む</button>` +
      `<input type="file" accept="image/*" capture="environment"></div>`;
    document.body.appendChild(root);
    video = root.querySelector("video");
    msg = root.querySelector(".qs-msg");
    help = root.querySelector(".qs-help");
    view = root.querySelector(".qs-view");
    fileIn = root.querySelector("input[type=file]");
    bottom = root.querySelector(".qs-bottom");
    root.querySelector(".qs-x").addEventListener("click", close);
    root.querySelector(".qs-photo").addEventListener("click", () => fileIn.click());
    fileIn.addEventListener("change", readPhoto);
    document.addEventListener("visibilitychange", () => { if (document.hidden && stream) close(); });
  }

  function loadJsQR(){
    if (window.jsQR) return Promise.resolve();
    return new Promise((ok, ng) => {
      const s = document.createElement("script");
      s.src = "js/jsQR.min.js"; s.onload = ok; s.onerror = ng;
      document.head.appendChild(s);
    });
  }

  async function getDetector(){
    if (detector !== null) return detector;
    detector = false;
    try {
      if ("BarcodeDetector" in window){
        const f = await BarcodeDetector.getSupportedFormats();
        if (f.includes("qr_code")) detector = new BarcodeDetector({ formats: ["qr_code"] });
      }
    } catch(e){ detector = false; }
    if (!detector) await loadJsQR();
    return detector;
  }

  // 画像の一部（sx,sy,sw,sh）を max px までに縮めて jsQR で読む
  function jsqrPart(src, sx, sy, sw, sh, max, invert){
    const scale = Math.min(1, max / Math.max(sw, sh));
    canvas.width = Math.round(sw * scale); canvas.height = Math.round(sh * scale);
    ctx.drawImage(src, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const r = window.jsQR(img.data, img.width, img.height, { inversionAttempts: invert ? "attemptBoth" : "dontInvert" });
    return r && r.data ? r.data : null;
  }

  // 画像（video / img）から読む。読めたら文字、読めなければ null。
  // 枠の中だけでなく画面全体を見る。小さく写ったQRのために、真ん中を切り出して大きいまま見る回も交互に入れる
  let round = 0;
  async function decode(src, w, h, photo){
    if (detector){
      try { const r = await detector.detect(src); if (r && r.length) return r[0].rawValue; } catch(e){}
      if (!photo) return null;
    }
    if (!window.jsQR){ try { await loadJsQR(); } catch(e){ return null; } }
    const m = Math.min(w, h);
    if (photo){
      return jsqrPart(src, 0, 0, w, h, 1000, true)
          || jsqrPart(src, (w - m * .6) / 2, (h - m * .6) / 2, m * .6, m * .6, 1000, true)
          || jsqrPart(src, 0, 0, w, h, 600, true);
    }
    round++;
    if (round % 3 === 0) return jsqrPart(src, 0, 0, w, h, 900, false);                                        // 全体
    if (round % 3 === 1) return jsqrPart(src, (w - m * .7) / 2, (h - m * .7) / 2, m * .7, m * .7, 800, false); // 真ん中（大きめ）
    return jsqrPart(src, (w - m * .45) / 2, (h - m * .45) / 2, m * .45, m * .45, 700, false);                // 真ん中（遠くのQR用）
  }

  function showHelp(title){
    view.style.display = "none";
    msg.style.display = "none";
    help.innerHTML =
      `<b>${title}</b>` +
      `<p>かわりに、下の「写真をとって読む」が使えます。</p>` +
      `<p>スマホのカメラアプリでQRコードを読みとっても大丈夫です。</p>` +
      `<p>ページの中でカメラを使うには、カメラを許可してください。<br>` +
      `iPhone：画面の「ぁあ」か「設定」から、このサイトのカメラを「許可」<br>` +
      `Android：アドレスバーの左のマークから「権限」→「カメラ」を許可</p>`;
    help.classList.add("show");
    bottom.classList.add("show");
  }

  async function open(cb){
    build();
    onDone = cb;
    busy = false;
    view.style.display = ""; msg.style.display = ""; help.classList.remove("show");
    bottom.classList.remove("show"); msg.classList.remove("qs-tip"); tipShown = false;
    msg.textContent = "カメラを起動しています…";
    root.classList.add("show");
    try { await getDetector(); } catch(e){ /* 読みとり部品が読めなくても写真は試せる */ }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
      showHelp("このページではカメラを起動できませんでした"); return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
    } catch(e){
      stream = null;
      if (e && (e.name === "NotAllowedError" || e.name === "SecurityError")) showHelp("カメラが許可されていません");
      else showHelp("カメラを起動できませんでした");
      return;
    }
    if (!root.classList.contains("show")){ stopStream(); return; }
    video.srcObject = stream;
    try {   // ピントを合わせつづける（できる端末だけ）
      const tr = stream.getVideoTracks()[0], cap = tr.getCapabilities ? tr.getCapabilities() : {};
      if (cap.focusMode && cap.focusMode.includes("continuous")) tr.applyConstraints({ advanced: [{ focusMode: "continuous" }] });
    } catch(e){}
    try { await video.play(); } catch(e){}
    msg.textContent = "QRコードをうつしてください（四角は目安です）";
    started = Date.now();
    tick();
  }

  async function tick(){
    if (!stream) return;
    if (!busy && video.readyState >= 2 && video.videoWidth){
      busy = true;
      let text = null;
      try { text = await decode(video, video.videoWidth, video.videoHeight); } catch(e){}
      busy = false;
      if (text){ finish(text); return; }
    }
    if (!tipShown && Date.now() - started > 7000){
      tipShown = true;
      msg.classList.add("qs-tip");
      msg.textContent = "読みとれないときは、QRコードに少し近づける・明るいところで・スマホを止めて、を試してください。それでもだめなら下の「写真をとって読む」へ。";
      bottom.classList.add("show");
    }
    timer = setTimeout(tick, 60);
  }

  async function readPhoto(){
    const f = fileIn.files && fileIn.files[0];
    fileIn.value = "";
    if (!f) return;
    stopStream();
    view.style.display = "none"; help.classList.remove("show");
    msg.style.display = ""; msg.classList.remove("qs-tip"); msg.textContent = "写真を読みとっています…";
    try {
      await getDetector();
      const url = URL.createObjectURL(f);
      const img = new Image();
      await new Promise((ok, ng) => { img.onload = ok; img.onerror = ng; img.src = url; });
      const text = await decode(img, img.naturalWidth, img.naturalHeight, true);
      URL.revokeObjectURL(url);
      if (text){ finish(text); return; }
    } catch(e){}
    msg.classList.add("qs-tip");
    msg.textContent = "読みとれませんでした。QRコードが画面の半分くらいの大きさになるように近づいて、明るいところでもう一度とってください。";
    bottom.classList.add("show");
  }

  function stopStream(){
    clearTimeout(timer);
    if (stream){ stream.getTracks().forEach(t => t.stop()); stream = null; }
    if (video) video.srcObject = null;
  }

  function close(){
    stopStream();
    if (root) root.classList.remove("show");
  }

  function finish(text){
    close();
    if (navigator.vibrate) { try { navigator.vibrate(60); } catch(e){} }
    if (onDone) onDone(text);
  }

  // 読みとった文字から、このサイトのページ名と合言葉を取り出す
  function parse(text, key){
    const t = String(text).trim();
    try {
      const u = new URL(t, location.href);
      if (u.origin !== location.origin) return { other: true };
      const page = u.pathname.split("/").pop();
      return { page, code: (u.searchParams.get(key) || "").trim().toLowerCase(), url: u.href, other: false };
    } catch(e){ return { other: true }; }
  }

  window.QRScan = { open, close, parse };
})();
