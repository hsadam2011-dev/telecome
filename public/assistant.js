/* Hussain — customer assistant widget (floating on every page, inline on assistant.html) */
(function () {
  const E = window.SadamEngine,
    UI = window.SadamUI,
    esc = UI.esc;
  if (!E) return;
  const $ = (s, r = document) => r.querySelector(s);
  const KEY = "sadam_chat";
  const mount = document.getElementById("assistantMount");
  const inline = !!mount;

  const md = (s) => {
    const lines = esc(s)
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .split("\n");
    let html = "",
      ul = false;
    lines.forEach((l) => {
      if (/^- /.test(l)) {
        if (!ul) {
          html += "<ul>";
          ul = true;
        }
        html += "<li>" + l.slice(2) + "</li>";
      } else {
        if (ul) {
          html += "</ul>";
          ul = false;
        }
        html += (html && !html.endsWith("</ul>") ? "<br>" : "") + l;
      }
    });
    return html + (ul ? "</ul>" : "");
  };
  const plain = (s) =>
    s
      .replace(/\*\*/g, "")
      .replace(/^- /gm, "")
      .replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, "");

  const load = () => {
    try {
      return (
        JSON.parse(localStorage.getItem(KEY) || "null") || { msgs: [], ctx: {} }
      );
    } catch (e) {
      return { msgs: [], ctx: {} };
    }
  };
  const state = load();
  const persist = () => {
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify({ msgs: state.msgs.slice(-40), ctx: state.ctx }),
      );
    } catch (e) {}
  };

  /* ---------- DOM ---------- */
  const el = document.createElement("section");
  el.className = "sadi " + (inline ? "inline" : "float");
  el.setAttribute("aria-label", "Hussain, Hussain's AI assistant");
  const canSpeak = "speechSynthesis" in window;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  el.innerHTML = `
    <div class="sadi-head"><div class="sadi-av">✦</div><div><b>Hussain</b><small>AI assistant · online</small></div>
      <div class="hb">${canSpeak ? '<button data-snd title="Read replies aloud" aria-label="Read replies aloud">🔊</button>' : ""}<button data-clr title="New chat" aria-label="New chat">↺</button>${inline ? "" : '<button data-x title="Close" aria-label="Close chat">✕</button>'}</div></div>
    <div class="sadi-body" role="log" aria-live="polite"></div>
    <div class="sadi-chips"></div>
    <form class="sadi-in"><input placeholder="Ask about plans, coverage, support…" aria-label="Message Hussain" autocomplete="off" maxlength="500" />${SR ? '<button type="button" class="mic" title="Speak" aria-label="Speak">🎤</button>' : ""}<button type="submit" aria-label="Send">➤</button></form>
    <div class="sadi-foot">Hussain is an AI and can make mistakes. Demo data only.</div>`;
  const body = $(".sadi-body", el),
    chipsEl = $(".sadi-chips", el),
    form = $("form", el),
    input = $("input", el);
  (inline ? mount : document.body).appendChild(el);

  let launcher,
    nudge,
    opened = inline,
    speaking = false,
    busy = false;
  if (!inline) {
    launcher = document.createElement("button");
    launcher.id = "sadiLauncher";
    launcher.setAttribute("aria-label", "Open AI assistant");
    launcher.innerHTML = '✦<span class="dotn">1</span>';
    nudge = document.createElement("div");
    nudge.id = "sadiNudge";
    nudge.innerHTML =
      '👋 Hi, I\'m <b>Hussain</b>! Need help choosing a plan?<button aria-label="Dismiss">✕</button>';
    document.body.append(launcher, nudge);
    launcher.onclick = () => (opened ? close() : open());
    nudge.onclick = (e) => {
      if (e.target.tagName === "BUTTON") {
        nudge.classList.remove("show");
        try {
          sessionStorage.setItem("sadam_nudge", 1);
        } catch (x) {}
      } else open();
    };
    $("[data-x]", el).onclick = close;
    let seen = false;
    try {
      seen = sessionStorage.getItem("sadam_nudge");
    } catch (x) {}
    if (!seen)
      setTimeout(() => {
        if (!opened) {
          nudge.classList.add("show");
          setTimeout(() => nudge.classList.remove("show"), 9000);
        }
      }, 9000);
  }

  /* ---------- rendering ---------- */
  const scroll = () => (body.scrollTop = body.scrollHeight);
  function cardHtml(c) {
    if (c.type === "plan")
      return `<div class="cardx ${c.featured ? "ft" : ""}"><span class="pill">${esc(c.tag)}</span><h4>${esc(c.name)} <small class="muted" style="font-weight:400;font-size:.75rem">${esc({ fiber: "Home fiber", mobile: "5G mobile", business: "Business" }[c.cat] || "")}</small></h4><div class="pr">$${c.monthly}<small>/mo · ${esc(c.speed)}</small></div><ul>${c.features
        .slice(0, 3)
        .map((f) => `<li>${esc(f)}</li>`)
        .join(
          "",
        )}</ul><div class="row"><button class="btn secondary" data-details="${c.id}">Details</button><a class="btn" href="plans.html?plan=${c.id}#order">Choose</a></div></div>`;
    if (c.type === "coverage")
      return `<div class="cardx">${c.rows.map((r) => `<div class="cov"><span><b>${esc(r.city)}</b><br><small class="muted">${esc(r.country)}</small></span><span><span class="badge ${r["5g"] === "5G" ? "ok" : r["5g"] === "Rolling out" ? "soon" : "plan"}">5G: ${esc(r["5g"])}</span> <span class="badge ${r.fiber === "Fiber" ? "ok" : r.fiber === "Rolling out" ? "soon" : "plan"}">Fiber: ${esc(r.fiber)}</span></span></div>`).join("")}</div>`;
    if (c.type === "steps")
      return `<div class="cardx"><h4>${esc(c.title)}</h4><ol class="stp">${c.steps.map((s) => `<li>${md(s)}</li>`).join("")}</ol></div>`;
    if (c.type === "contact")
      return `<div class="cardx"><h4>Contact Hussain</h4><p style="margin:4px 0 0;font-size:.85rem">✉ <a class="inl" href="mailto:${window.HUSSAIN_DATA.CONTACT.email}">${window.HUSSAIN_DATA.CONTACT.email}</a><br>☎ <a class="inl" href="tel:${window.HUSSAIN_DATA.CONTACT.phone}">${window.HUSSAIN_DATA.CONTACT.phone}</a><br>🕗 Phone 8am–8pm · Chat 24/7</p><div class="row"><a class="btn" href="tel:${window.HUSSAIN_DATA.CONTACT.phone}">Call now</a><button class="btn secondary" data-modal="callback">Callback</button></div></div>`;
    if (c.type === "track")
      return `<div class="cardx" data-track="${esc(c.id)}"><h4>${esc(c.id)}</h4><p class="muted" style="margin:0;font-size:.85rem">Looking up…</p></div>`;
    return "";
  }
  function addBubble(m, animate) {
    const d = document.createElement("div");
    d.className = "msg " + (m.role === "user" ? "user" : "bot");
    if (!animate) d.style.animation = "none";
    d.innerHTML =
      m.role === "user"
        ? esc(m.text)
        : md(m.text) +
          '<div class="fb"><button data-up title="Helpful">👍</button><button data-down title="Not helpful">👎</button></div>';
    body.appendChild(d);
    (m.cards || []).forEach((c) => {
      const w = document.createElement("div");
      w.style.display = "contents";
      w.innerHTML = cardHtml(c);
      const node = w.firstElementChild;
      if (!animate && node) node.style.animation = "none";
      if (node) body.appendChild(node);
      if (c.type === "track") fillTrack(node, c.id);
    });
    scroll();
  }
  async function fillTrack(node, id) {
    const F = window.SadamFeatures;
    if (!F) return;
    const r = await F.trackLookup(id);
    node.innerHTML = r.ok
      ? `<h4>${esc(r.id)}${r.plan ? " · " + esc(r.plan) : ""}</h4><p style="margin:2px 0;font-size:.85rem">Status: <b style="color:var(--a)">${esc(r.label)}</b></p><div class="track" style="margin:14px 0 0">${r.stages.map((s) => `<div class="tk${0 <= r.stage ? "" : ""}" style="font-size:.62rem">${esc(s)}</div>`).join("")}</div>`
      : `<h4>${esc(id)}</h4><p style="margin:0;font-size:.85rem;color:#ff8a8a">${esc(r.error)}</p>`;
    if (r.ok)
      [...node.querySelectorAll(".tk")].forEach(
        (t, i) =>
          i <= r.stage &&
          setTimeout(() => t.classList.add("done"), 250 + i * 300),
      );
  }
  function setChips(list) {
    chipsEl.innerHTML = "";
    (list || []).forEach((c, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chipx";
      b.style.animationDelay = i * 60 + "ms";
      const label = typeof c === "string" ? c : c.label;
      b.textContent = label;
      b.onclick = () => {
        if (typeof c === "string") return ask(c);
        if (c.href) {
          const a = document.createElement("a");
          a.href = c.href;
          document.body.appendChild(a);
          a.click();
          a.remove();
        } else if (c.modal && window.SadamFeatures)
          window.SadamFeatures[c.modal]();
      };
      chipsEl.appendChild(b);
    });
  }
  function typing(on) {
    const t = $(".typing", body);
    if (on && !t) {
      const d = document.createElement("div");
      d.className = "typing";
      d.innerHTML = "<i></i><i></i><i></i>";
      body.appendChild(d);
      scroll();
    }
    if (!on && t) t.remove();
  }
  function speak(text) {
    if (!speaking || !canSpeak) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(plain(text));
    u.rate = 1.02;
    speechSynthesis.speak(u);
  }

  /* ---------- conversation ---------- */
  let serverDown = false;
  try {
    serverDown = !!sessionStorage.getItem("sadam_srv_down");
  } catch (e) {}
  async function respond(text) {
    if (!serverDown) {
      try {
        const ctrl = new AbortController();
        const to = setTimeout(() => ctrl.abort(), 9000);
        const r = await fetch("/api/assistant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: ctrl.signal,
          body: JSON.stringify({
            message: text,
            ctx: state.ctx,
            history: state.msgs
              .slice(-8)
              .map((m) => ({ role: m.role, text: m.text })),
          }),
        });
        clearTimeout(to);
        const d = await r.json();
        if (r.ok && d.ok && d.reply) return d.reply;
        throw new Error("bad");
      } catch (e) {
        serverDown = true;
        try {
          sessionStorage.setItem("sadam_srv_down", 1);
        } catch (x) {}
      }
    }
    return E.reply(text, state.ctx);
  }
  async function ask(text) {
    text = String(text || "").trim();
    if (!text || busy) return;
    busy = true;
    speechSynthesis && canSpeak && speechSynthesis.cancel();
    state.msgs.push({ role: "user", text });
    addBubble({ role: "user", text }, true);
    setChips([]);
    persist();
    const t0 = Date.now();
    typing(true);
    const r = await respond(text);
    const wait = Math.max(
      0,
      650 + Math.min(r.text.length * 6, 900) - (Date.now() - t0),
    );
    setTimeout(() => {
      typing(false);
      const m = { role: "bot", text: r.text, cards: r.cards || [] };
      state.msgs.push(m);
      state.ctx = r.ctx || {};
      addBubble(m, true);
      setChips(r.chips);
      persist();
      speak(r.text);
      busy = false;
      if (!opened && launcher) {
        const n = $(".dotn", launcher);
        n && (n.style.display = "grid");
      }
    }, wait);
  }
  function greet() {
    const g = E.greeting();
    const m = { role: "bot", text: g.text, cards: [] };
    typing(true);
    setTimeout(() => {
      typing(false);
      state.msgs.push(m);
      addBubble(m, true);
      setChips(g.chips);
      persist();
    }, 700);
  }
  function restore() {
    state.msgs.forEach((m) => addBubble(m, false));
    const last = [...state.msgs].reverse().find((m) => m.role === "bot");
    setChips(last ? (state.ctx && state.ctx.flow ? [] : E.MAIN_CHIPS) : []);
  }

  form.onsubmit = (e) => {
    e.preventDefault();
    const v = input.value;
    input.value = "";
    ask(v);
  };
  body.addEventListener("click", (e) => {
    const b = e.target.closest(".fb button");
    if (!b) return;
    [...b.parentElement.children].forEach((x) => x.classList.remove("on"));
    b.classList.add("on");
    window.toast &&
      toast(
        b.hasAttribute("data-up")
          ? "Thanks for the feedback 💚"
          : "Thanks — I'll try to do better. You can also ask for a human.",
      );
  });
  $("[data-clr]", el).onclick = () => {
    state.msgs = [];
    state.ctx = {};
    body.innerHTML = "";
    setChips([]);
    persist();
    greet();
  };
  const snd = $("[data-snd]", el);
  if (snd)
    snd.onclick = () => {
      speaking = !speaking;
      snd.classList.toggle("on", speaking);
      if (!speaking) speechSynthesis.cancel();
      else window.toast && toast("Hussain will read replies aloud");
    };
  if (SR) {
    const mic = $(".mic", el);
    let rec = null;
    mic.onclick = () => {
      if (rec) {
        rec.stop();
        return;
      }
      rec = new SR();
      rec.lang = document.documentElement.lang || "en-US";
      rec.interimResults = false;
      rec.onstart = () => mic.classList.add("rec");
      rec.onresult = (ev) => {
        const t = ev.results[0][0].transcript;
        input.value = "";
        ask(t);
      };
      rec.onend = () => {
        mic.classList.remove("rec");
        rec = null;
      };
      rec.onerror = () => {
        mic.classList.remove("rec");
        rec = null;
        window.toast &&
          toast("Couldn't hear that — check microphone permission.");
      };
      rec.start();
    };
  }

  function open(prefill) {
    if (!inline) {
      opened = true;
      el.classList.add("open");
      launcher.innerHTML = "✕";
      nudge.classList.remove("show");
    } else mount.scrollIntoView({ behavior: "smooth", block: "center" });
    if (!state.msgs.length && !busy) greet();
    setTimeout(() => input.focus(), 350);
    if (prefill && String(prefill).trim())
      setTimeout(() => ask(prefill), state.msgs.length ? 100 : 1200);
  }
  function close() {
    opened = false;
    el.classList.remove("open");
    launcher.innerHTML = '✦<span class="dotn" style="display:none">1</span>';
  }
  addEventListener("keydown", (e) => {
    if (
      e.key === "Escape" &&
      opened &&
      !inline &&
      !document.getElementById("modalRoot").classList.contains("show")
    )
      close();
  });

  restore();
  if (inline && !state.msgs.length) greet();
  if (!inline && state.msgs.length) {
    const n = $(".dotn", launcher);
    n && (n.style.display = "none");
  }
  window.SadamAssistant = { open, close, ask };
  if (new URLSearchParams(location.search).get("chat") !== null)
    setTimeout(() => open(), 600);
})();
