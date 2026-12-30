/* Shared UI helpers: dialogs, confetti, command palette, cookie dialog, micro-interactions */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- dialogs ---------- */
  let root,
    cur = null,
    lastFocus = null;
  function ensureRoot() {
    if (root) return root;
    root = document.createElement("div");
    root.id = "modalRoot";
    root.setAttribute("role", "presentation");
    root.addEventListener("mousedown", (e) => {
      if (e.target === root) close();
    });
    document.body.appendChild(root);
    addEventListener("keydown", (e) => {
      if (!cur) return;
      if (e.key === "Escape") close();
      if (e.key === "Tab") {
        const f = $$(
          "button,a[href],input,select,textarea,[tabindex]:not([tabindex='-1'])",
          cur.el,
        ).filter((x) => !x.disabled && x.offsetParent !== null);
        if (!f.length) return;
        const a = f[0],
          z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          z.focus();
        } else if (!e.shiftKey && document.activeElement === z) {
          e.preventDefault();
          a.focus();
        }
      }
    });
    return root;
  }
  function close() {
    if (!cur) return;
    const c = cur;
    cur = null;
    root.classList.remove("show");
    document.body.style.overflow = "";
    setTimeout(() => {
      c.el.remove();
      if (lastFocus && lastFocus.focus) lastFocus.focus();
      c.onClose && c.onClose();
    }, 320);
  }
  function modal({
    title = "",
    sub = "",
    html = "",
    actions = [],
    wide = false,
    pill = "",
    onClose,
  } = {}) {
    ensureRoot();
    if (cur) {
      cur.el.remove();
      cur = null;
    }
    lastFocus = document.activeElement;
    const el = document.createElement("div");
    el.className = "modal" + (wide ? " wide" : "");
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", title);
    el.innerHTML = `<button class="x" aria-label="Close dialog">✕</button>${pill ? `<span class="pill">${esc(pill)}</span>` : ""}${title ? `<h3>${title}</h3>` : ""}${sub ? `<p style="margin:4px 0 0">${sub}</p>` : ""}<div class="mbody">${html}</div>${actions.length ? '<div class="macts"></div>' : ""}`;
    const bar = $(".macts", el);
    actions.forEach((a) => {
      const b = document.createElement(a.href ? "a" : "button");
      b.className = "btn " + (a.kind || "");
      b.innerHTML = a.label;
      if (a.href) b.href = a.href;
      b.addEventListener("click", (e) => {
        if (a.onClick) a.onClick(e, { close });
        if (a.close !== false && !a.href) close();
      });
      bar.appendChild(b);
    });
    $(".x", el).onclick = close;
    root.innerHTML = "";
    root.appendChild(el);
    cur = { el, onClose };
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => root.classList.add("show"));
    setTimeout(() => {
      const f = $("input,select,textarea,.btn,button:not(.x)", el);
      (f || $(".x", el)).focus();
    }, 120);
    return { el, close };
  }

  function success({
    title = "Done!",
    text = "",
    ref = "",
    actions = [],
  } = {}) {
    const m = modal({
      html: `<svg class="check" viewBox="0 0 90 90"><circle cx="45" cy="45" r="38"/><path d="M28 46l12 12 23-26"/></svg>
        <h3 style="text-align:center;padding:0">${title}</h3><p style="text-align:center">${esc(text)}</p>
        ${ref ? `<div class="refbox"><span>${esc(ref)}</span><button type="button" data-copy>Copy</button></div>` : ""}`,
      actions: actions.length
        ? actions
        : [{ label: "Great, thanks", kind: "" }],
    });
    const cb = $("[data-copy]", m.el);
    if (cb)
      cb.onclick = () => {
        (navigator.clipboard
          ? navigator.clipboard.writeText(ref)
          : Promise.reject()
        )
          .then(() => (cb.textContent = "Copied ✓"))
          .catch(() => (cb.textContent = "Select & copy"));
      };
    confetti();
    return m;
  }

  /* ---------- confetti ---------- */
  function confetti() {
    if (reduce) return;
    const cv = document.createElement("canvas");
    cv.id = "confetti";
    document.body.appendChild(cv);
    const ctx = cv.getContext("2d");
    cv.width = innerWidth;
    cv.height = innerHeight;
    const cols = [
      SadamTheme.a,
      SadamTheme.b,
      SadamTheme.c,
      SadamTheme.d,
      SadamTheme.e,
      "#fff",
    ];
    const ps = Array.from({ length: 140 }, () => ({
      x: innerWidth / 2 + (Math.random() - 0.5) * 200,
      y: innerHeight * 0.45,
      vx: (Math.random() - 0.5) * 16,
      vy: -Math.random() * 15 - 4,
      s: 5 + Math.random() * 6,
      c: cols[(Math.random() * cols.length) | 0],
      r: Math.random() * 6,
      vr: (Math.random() - 0.5) * 0.4,
    }));
    let t = 0;
    (function tick() {
      ctx.clearRect(0, 0, cv.width, cv.height);
      t++;
      ps.forEach((p) => {
        p.vy += 0.42;
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        p.vx *= 0.99;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.fillStyle = p.c;
        ctx.globalAlpha = Math.max(0, 1 - t / 130);
        ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        ctx.restore();
      });
      if (t < 130) requestAnimationFrame(tick);
      else cv.remove();
    })();
  }

  /* ---------- command palette (Ctrl/⌘+K or "/") ---------- */
  const ITEMS = [
    ["Home", "index.html", "⌂", "home start"],
    ["About Hussain", "about.html", "ⓘ", "about company mission vision team"],
    ["Services", "services.html", "▦", "services all"],
    ["5G Mobile Network", "5g.html", "⌁", "5g mobile wireless phone"],
    [
      "Fiber Internet",
      "fiber.html",
      "◉",
      "fiber fibre broadband home internet",
    ],
    ["Business Solutions", "business.html", "▣", "business sd-wan dedicated"],
    ["Cloud Connectivity", "cloud.html", "☁", "cloud connect aws azure"],
    ["Smart IoT", "iot.html", "◎", "iot sensors devices"],
    ["Network Security", "security.html", "◇", "security ddos firewall"],
    ["Plans & Pricing", "plans.html", "$", "plans price pricing order buy"],
    [
      "Coverage checker",
      "coverage.html",
      "⌖",
      "coverage availability city map",
    ],
    [
      "Network status",
      "network.html",
      "∿",
      "network status live uptime outage",
    ],
    ["Enterprise / Sales", "enterprise.html", "▤", "enterprise sales quote"],
    ["Support center", "support.html", "?", "support help faq troubleshoot"],
    [
      "AI Assistant — Hussain",
      "assistant.html",
      "✦",
      "ai assistant chat bot sadi",
    ],
    ["Insights & news", "journal.html", "✎", "news blog articles insights"],
    ["Contact us", "contact.html", "✉", "contact email phone"],
    [
      "Devices (routers, mesh, eSIM)",
      "index.html#devices",
      "▢",
      "devices router mesh hotspot esim shop",
    ],
    ["Speed test", "index.html#speedtest", "⚡", "speed test"],
    [
      "Cost & speed calculator",
      "index.html#calc",
      "∑",
      "calculator calculate bandwidth needs",
    ],
    [
      "Mobile app preview",
      "index.html#app",
      "☎",
      "app mobile preview download",
    ],
  ];
  const ACTS = [
    ["Chat with Hussain (AI)", "assistant", "✦", "ask ai chat help"],
    ["Find my perfect plan", "finder", "◈", "plan finder quiz recommend"],
    ["Track an order", "track", "⌕", "track order status reference"],
    ["Request a callback", "callback", "☎", "callback call me"],
  ];
  let pal,
    palIdx = 0,
    palList = [];
  function openPalette() {
    if (!pal) {
      pal = document.createElement("div");
      pal.id = "palette";
      pal.setAttribute("role", "dialog");
      pal.setAttribute("aria-label", "Search");
      pal.innerHTML =
        '<div class="pal"><input placeholder="Search pages, plans, help… (Esc to close)" aria-label="Search" /><ul></ul></div>';
      document.body.appendChild(pal);
      pal.addEventListener("mousedown", (e) => {
        if (e.target === pal) closePalette();
      });
      const inp = $("input", pal);
      inp.addEventListener("input", () => {
        palIdx = 0;
        renderPal(inp.value);
      });
      inp.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown") {
          palIdx = Math.min(palIdx + 1, palList.length - 1);
          markPal();
          e.preventDefault();
        } else if (e.key === "ArrowUp") {
          palIdx = Math.max(palIdx - 1, 0);
          markPal();
          e.preventDefault();
        } else if (e.key === "Enter") {
          runPal(palList[palIdx]);
        } else if (e.key === "Escape") closePalette();
      });
    }
    renderPal("");
    pal.classList.add("show");
    setTimeout(() => $("input", pal).focus(), 60);
  }
  function closePalette() {
    pal && pal.classList.remove("show");
  }
  function renderPal(q) {
    const t = q.trim().toLowerCase();
    const score = (it) =>
      !t
        ? 1
        : (it[0] + " " + it[3])
              .toLowerCase()
              .split(/\s+/)
              .some((w) => w.startsWith(t.split(" ")[0])) ||
            (it[0] + " " + it[3]).toLowerCase().includes(t)
          ? 1
          : 0;
    palList = [
      ...ACTS.map((a) => ({ a, act: true })),
      ...ITEMS.map((a) => ({ a })),
    ].filter((x) => score(x.a));
    const ul = $("ul", pal);
    ul.innerHTML = palList.length
      ? palList
          .map(
            (x, i) =>
              `<li data-i="${i}"><i>${x.a[2]}</i>${esc(x.a[0])}<small>${x.act ? "action" : x.a[1].replace(".html", "")}</small></li>`,
          )
          .join("")
      : '<div class="empty">No results — try asking Hussain instead.</div>';
    $$("li", ul).forEach(
      (li) => (li.onclick = () => runPal(palList[+li.dataset.i])),
    );
    markPal();
  }
  function markPal() {
    $$("#palette li").forEach((li, i) =>
      li.classList.toggle("on", i === palIdx),
    );
    const on = $("#palette li.on");
    on && on.scrollIntoView({ block: "nearest" });
  }
  function runPal(x) {
    if (!x) return;
    closePalette();
    if (x.act) return act(x.a[1]);
    const a = document.createElement("a");
    a.href = x.a[1];
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  function act(name) {
    if (name === "assistant" && window.SadamAssistant)
      return window.SadamAssistant.open();
    if (window.SadamFeatures && window.SadamFeatures[name])
      return window.SadamFeatures[name]();
  }
  addEventListener("keydown", (e) => {
    const typing =
      /input|textarea|select/i.test(e.target.tagName || "") ||
      e.target.isContentEditable;
    if (
      (e.key === "k" && (e.ctrlKey || e.metaKey)) ||
      (e.key === "/" && !typing && !cur)
    ) {
      e.preventDefault();
      openPalette();
    }
  });
  document.addEventListener("click", (e) => {
    const s = e.target.closest("[data-search]");
    if (s) {
      e.preventDefault();
      openPalette();
    }
    const m = e.target.closest("[data-modal]");
    if (m) {
      e.preventDefault();
      act(m.dataset.modal);
    }
    const a = e.target.closest("[data-assistant]");
    if (a && window.SadamAssistant) {
      e.preventDefault();
      window.SadamAssistant.open(a.dataset.assistant || "");
    }
  });

  /* ---------- cookie dialog ---------- */
  setTimeout(() => {
    let seen = false;
    try {
      seen = localStorage.getItem("sadam_cookie");
    } catch (e) {}
    if (seen) return;
    const c = document.createElement("div");
    c.id = "cookie";
    c.setAttribute("role", "dialog");
    c.setAttribute("aria-label", "Cookie notice");
    c.innerHTML =
      '<h4 style="margin:0">🍪 Cookies &amp; privacy</h4><p>This demo only stores small preferences (like your chat history) on your device. No tracking, no ads.</p><div class="row"><button class="btn sm" data-ok>Accept</button><button class="btn sm secondary" data-no>Decline</button><a class="btn sm secondary" href="privacy.html">Policy</a></div>';
    document.body.appendChild(c);
    setTimeout(() => c.classList.add("show"), 50);
    const done = (v) => {
      try {
        localStorage.setItem("sadam_cookie", v);
      } catch (e) {}
      c.classList.remove("show");
      setTimeout(() => c.remove(), 700);
      window.toast &&
        toast(
          v === "yes"
            ? "Preferences saved ✓"
            : "No problem — only essentials are stored.",
        );
    };
    $("[data-ok]", c).onclick = () => done("yes");
    $("[data-no]", c).onclick = () => done("no");
  }, 2800);

  /* ---------- micro-interactions ---------- */
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".btn");
    if (!b || reduce) return;
    const r = b.getBoundingClientRect(),
      d = Math.max(r.width, r.height),
      s = document.createElement("span");
    s.className = "ripple";
    s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    b.appendChild(s);
    setTimeout(() => s.remove(), 700);
  });
  if (matchMedia("(hover:hover)").matches && !reduce) {
    document.addEventListener("mousemove", (e) => {
      const b = e.target.closest && e.target.closest(".btn:not(.sm)");
      if (!b) return;
      const r = b.getBoundingClientRect();
      b.style.setProperty(
        "--mx",
        ((e.clientX - r.left - r.width / 2) / r.width) * 10 + "px",
      );
      b.style.setProperty(
        "--my",
        ((e.clientY - r.top - r.height / 2) / r.height) * 8 + "px",
      );
    });
    document.addEventListener("mouseout", (e) => {
      const b = e.target.closest && e.target.closest(".btn");
      if (b) {
        b.style.setProperty("--mx", "0px");
        b.style.setProperty("--my", "0px");
      }
    });
  }

  /* split headings into words for a staggered reveal */
  if (!reduce) {
    $$(".reveal h2,h2.reveal,.page-hero h1,.hero h1").forEach((h) => {
      let i = 0;
      const walk = (node) => {
        [...node.childNodes].forEach((n) => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach((w) => {
              if (!w) return;
              if (/^\s+$/.test(w))
                frag.appendChild(document.createTextNode(" "));
              else {
                const s = document.createElement("span");
                s.className = "w";
                s.style.setProperty("--i", i++);
                s.textContent = w;
                frag.appendChild(s);
              }
            });
            node.replaceChild(frag, n);
          } else if (n.nodeType === 1 && n.tagName !== "BR") {
            n.classList.add("w");
            n.style.setProperty("--i", i++);
          }
        });
      };
      walk(h);
      if (!h.closest(".reveal") && !h.classList.contains("reveal"))
        setTimeout(() => h.classList.add("w-on"), 450);
    });
  }

  window.SadamUI = { modal, close, success, confetti, esc, openPalette };
})();
