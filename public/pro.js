(() => {
  const dlg = document.createElement("dialog"); dlg.className = "pro"; document.body.append(dlg);
  const open = (title, body) => {
    dlg.innerHTML = `<button class="x" aria-label="Close">✕</button><h3></h3>${body}`;
    dlg.querySelector("h3").textContent = title; dlg.showModal();
  };
  dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest(".x")) dlg.close(); });
  dlg.addEventListener("close", () => (dlg.innerHTML = ""));
  const save = (row) => new Promise((ok, no) => {
    const r = indexedDB.open("hussain", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("requests", { autoIncrement: true });
    r.onerror = no;
    r.onsuccess = () => { const t = r.result.transaction("requests", "readwrite"); t.objectStore("requests").add(row); t.oncomplete = ok; t.onerror = no; };
  });
  const form = (title, kind, detail = "") => {
    open(title, `<form><input name="name" placeholder="Your name" required><input name="phone" type="tel" placeholder="Phone number" required><textarea name="detail" placeholder="Details"></textarea><button class="btn">Save request</button><small>Demo: saved in this browser only. Nothing is sent or charged.</small></form>`);
    const f = dlg.querySelector("form"); f.detail.value = detail;
    f.onsubmit = async (e) => {
      e.preventDefault();
      try { await save({ kind, ...Object.fromEntries(new FormData(f)), at: Date.now() }); dlg.close(); window.toast("Request saved ✓"); }
      catch { window.toast("Could not save in this browser"); }
    };
  };
  let db;
  const show = async (cat) => {
    const box = document.getElementById("catalog");
    try { db ||= await (await fetch("catalog.json")).json(); }
    catch { box.textContent = "Could not load offers. Refresh the page to try again."; return; }
    box.innerHTML = db[cat].map((x) => `<button class="act" data-buy="${x.name}: ${x.info}"><b>${x.name}</b><span>${x.info}</span><strong>${x.price}</strong></button>`).join("");
    document.querySelectorAll("[data-cat]").forEach((b) => b.classList.toggle("on", b.dataset.cat === cat));
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act],[data-buy],[data-video],[data-img],[data-cat]");
    if (!b) return;
    const d = b.dataset;
    if (d.cat) show(d.cat);
    else if (d.act) form(d.title, d.act);
    else if (d.buy) form("Your selection", "order", d.buy);
    else if (d.video) open(d.title, `<video src="${d.video}" controls autoplay playsinline></video>`);
    else open(d.title, `<img src="${d.img}" alt="">`);
  });
  show("topups");
})();
