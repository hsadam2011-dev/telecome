/* Feature dialogs & interactive sections: plan finder, order tracker, callback, calculator, devices, support FAQ… */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const D = window.HUSSAIN_DATA,
    E = window.SadamEngine,
    UI = window.SadamUI;
  const esc = UI.esc;
  const ALLP = Object.entries(D.PLANS).flatMap(([cat, ps]) =>
    ps.map((p) => ({ ...p, cat })),
  );
  const IMGID = {
    hw: "photo-1518770660439-4636190af475",
    desk: "photo-1504384308090-c894fdcc538d",
    phone: "photo-1512941937669-90a1b58e7e9c",
    tech: "photo-1531297484001-80022131f5a1",
  };
  const ART = [
    "tower",
    "globe",
    "circuit",
    "waves",
    "skyline",
    "mesh",
    "dish",
    "fiber",
  ];
  const img = (k, i, w = 700) =>
    `<img loading="lazy" src="https://images.unsplash.com/${IMGID[k]}?w=${w}&q=80" alt="" onerror="this.onerror=null;this.src='img/${ART[i % 8]}.svg'" />`;
  const CAT = {
    fiber: "Home fiber",
    mobile: "5G mobile",
    business: "Business",
  };

  /* ---- API with offline fallback (server optional) ---- */
  const jfetch = async (url, opts) => {
    const r = await fetch(url, opts);
    const d = await r.json();
    return { ok: r.ok && d.ok !== false, ...d };
  };
  const readLocal = (k) => {
    try {
      return JSON.parse(localStorage.getItem("sadam_" + k) || "[]");
    } catch (e) {
      return [];
    }
  };
  const saveLocal = (k, rec) => {
    try {
      const a = readLocal(k);
      a.push(rec);
      localStorage.setItem("sadam_" + k, JSON.stringify(a));
    } catch (e) {}
  };

  async function trackLookup(id) {
    id = String(id || "")
      .trim()
      .toUpperCase();
    if (!/^[A-Z]{2,4}-[A-F0-9]{6}$/.test(id))
      return {
        ok: false,
        error:
          "That doesn't look like a valid reference (example: ORD-1A2B3C).",
      };
    try {
      return await jfetch("/api/orders/" + id);
    } catch (e) {
      const rec = ["orders", "sales", "contacts", "callbacks"]
        .flatMap((k) => readLocal(k))
        .find((r) => r.id === id);
      if (!rec)
        return {
          ok: false,
          error: "No request found with that reference on this device.",
        };
      const st = D.orderStage(rec.at),
        plan = rec.planId && ALLP.find((p) => p.id === rec.planId);
      return {
        ok: true,
        id,
        plan: plan ? plan.name : null,
        created: rec.at,
        stage: st.stage,
        label: st.label,
        stages: st.stages,
      };
    }
  }
  const timeline = (r) =>
    `<div class="track">${r.stages.map((s, i) => `<div class="tk" data-i="${i}">${s}</div>`).join("")}</div>`;
  function animateTimeline(el, stage) {
    $$(".tk", el).forEach(
      (t, i) =>
        i <= stage && setTimeout(() => t.classList.add("done"), 250 + i * 350),
    );
  }

  /* ---- dialogs ---- */
  function track(prefill) {
    const m = UI.modal({
      pill: "ORDER TRACKER",
      title: "Track your order",
      sub: "Enter the reference you received (e.g. <b>ORD-1A2B3C</b>).",
      html: `<form id="trkForm" class="field" style="margin-top:12px"><input id="trkIn" placeholder="ORD-XXXXXX" value="${esc(prefill || "")}" autocomplete="off" aria-label="Reference" /></form><div id="trkOut"></div>`,
      actions: [
        { label: "Track ↗", close: false, onClick: () => run() },
        { label: "Close", kind: "secondary" },
      ],
    });
    const run = async () => {
      const out = $("#trkOut", m.el);
      out.innerHTML = '<p class="muted">Looking it up…</p>';
      const r = await trackLookup($("#trkIn", m.el).value);
      out.innerHTML = r.ok
        ? `<p style="margin:14px 0 0"><b style="color:var(--a)">${esc(r.id)}</b>${r.plan ? " · " + esc(r.plan) : ""} — <b>${esc(r.label)}</b></p>${timeline(r)}<p class="muted" style="font-size:.78rem">Demo progress is simulated from the age of the request.</p>`
        : `<p class="form-status err">${esc(r.error)}</p>`;
      if (r.ok) animateTimeline(out, r.stage);
    };
    $("#trkForm", m.el).onsubmit = (e) => {
      e.preventDefault();
      run();
    };
    if (prefill) run();
  }

  function callback(topic) {
    const m = UI.modal({
      pill: "WE'LL CALL YOU",
      title: "Request a callback",
      sub: "Leave your number and we'll call you back — usually within an hour in opening hours.",
      html: `<form id="cbForm"><div class="field">Your name<input name="name" required autocomplete="name" /></div><div class="field">Phone number<input name="phone" required inputmode="tel" placeholder="0708405090" autocomplete="tel" /></div>
        <div class="field">Best time<select name="time"><option>As soon as possible</option><option>Morning (8–12)</option><option>Afternoon (12–5)</option><option>Evening (5–8)</option></select></div>
        <div class="field">Topic<select name="topic">${["Plans & pricing", "Coverage", "Technical support", "Billing", "Business solutions", "Other"].map((t) => `<option${t === topic ? " selected" : ""}>${t}</option>`).join("")}</select></div>
        <input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px" /><p class="form-status" id="cbSt"></p></form>`,
      actions: [
        { label: "Request callback ↗", close: false, onClick: () => send() },
        { label: "Cancel", kind: "secondary" },
      ],
    });
    const send = async () => {
      const f = $("#cbForm", m.el),
        body = Object.fromEntries(new FormData(f).entries()),
        st = $("#cbSt", m.el);
      if (
        !body.name.trim() ||
        !/^[+\d][\d\s().-]{5,}$/.test(body.phone.trim())
      ) {
        st.className = "form-status err";
        st.textContent = "Please enter your name and a valid phone number.";
        return;
      }
      let d;
      try {
        d = await jfetch("/api/callback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      } catch (e) {
        const id = "CB-" + Math.random().toString(16).slice(2, 8).toUpperCase();
        saveLocal("callbacks", { id, ...body, at: new Date().toISOString() });
        d = {
          ok: true,
          id,
          message:
            "Callback requested. We'll call " +
            body.phone +
            " (" +
            body.time +
            "). Saved on this device — demo mode.",
        };
      }
      if (!d.ok) {
        st.className = "form-status err";
        st.textContent = d.error;
        return;
      }
      UI.success({ title: "We'll call you!", text: d.message, ref: d.id });
    };
    $("#cbForm", m.el).onsubmit = (e) => {
      e.preventDefault();
      send();
    };
  }

  function planModal(id) {
    const p = ALLP.find((x) => x.id === id);
    if (!p) return;
    let yearly = false;
    const html =
      () => `<p>${esc(p.speed)} · ${CAT[p.cat]}</p><div class="price" style="margin:6px 0">$${yearly ? p.yearly : p.monthly}<small>/${yearly ? "year" : "month"}*</small></div>
      <div class="chips" style="margin-bottom:10px"><button class="chip ${yearly ? "" : "on"}" data-b="m">Monthly</button><button class="chip ${yearly ? "on" : ""}" data-b="y">Yearly · 2 months free</button></div>
      <ul class="dl">${p.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul><p class="muted" style="font-size:.78rem;margin-top:12px">*Demo pricing. No contract, free self-install on home plans.</p>`;
    const m = UI.modal({
      pill: p.tag,
      title: p.name,
      html: html(),
      actions: [
        {
          label: "Order this plan ↗",
          href: "plans.html?plan=" + p.id + "#order",
        },
        {
          label: "Ask Hussain",
          kind: "secondary",
          onClick: () =>
            window.SadamAssistant &&
            window.SadamAssistant.open("Tell me about the " + p.name + " plan"),
        },
      ],
    });
    m.el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-b]");
      if (!b) return;
      yearly = b.dataset.b === "y";
      $(".mbody", m.el).innerHTML = html();
    });
  }

  function finder() {
    const a = {};
    let step = 0;
    const Q = [
      {
        q: "What do you need connectivity for?",
        k: "type",
        o: [
          ["fiber", "⌂", "Home internet"],
          ["mobile", "☎", "Mobile / SIM"],
          ["business", "▣", "My business"],
        ],
      },
      {
        q: "How many people will use it?",
        k: "people",
        o: [
          ["1-2", "①", "1–2 people"],
          ["3-5", "③", "3–5 people"],
          ["6+", "⑥", "6 or more"],
        ],
      },
      {
        q: "What matters most?",
        k: "priority",
        o: [
          ["price", "$", "Lowest price"],
          ["value", "★", "Best value"],
          ["speed", "⚡", "Maximum speed"],
        ],
      },
    ];
    const m = UI.modal({
      pill: "PLAN FINDER",
      title: "Find your perfect plan",
      html: "",
    });
    const draw = () => {
      const body = $(".mbody", m.el);
      if (step < Q.length) {
        const q = Q[step];
        body.innerHTML = `<div class="steps-bar"><span style="width:${(step / Q.length) * 100}%"></span></div><p class="muted" style="margin:0;font-size:.8rem">Question ${step + 1} of ${Q.length}</p><h4 style="margin:6px 0 0;font-size:1.2rem">${q.q}</h4><div class="opts">${q.o.map((o) => `<button class="opt" data-v="${o[0]}"><i>${o[1]}</i>${o[2]}</button>`).join("")}</div>`;
        $$(".opt", body).forEach(
          (b) =>
            (b.onclick = () => {
              a[q.k] = b.dataset.v;
              step++;
              draw();
            }),
        );
      } else {
        const p = E.recommend(a);
        body.innerHTML = `<div class="steps-bar"><span style="width:100%"></span></div><p class="muted" style="margin:0">Your best match</p>
          <div class="card glowborder" style="margin-top:12px"><span class="pill">${p.tag}</span><h3>${esc(p.name)} <small class="muted" style="font-size:.8rem">· ${CAT[p.cat]}</small></h3><p style="margin:0">${esc(p.speed)}</p><div class="price" style="margin:8px 0">$${p.monthly}<small>/month*</small></div><ul class="dl">${p.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></div>
          <div class="macts"><a class="btn" href="plans.html?plan=${p.id}#order">Order this plan ↗</a><button class="btn secondary" data-again>Start over</button></div>`;
        $("[data-again]", body).onclick = () => {
          step = 0;
          draw();
        };
        UI.confetti();
      }
    };
    draw();
  }

  window.SadamFeatures = {
    finder,
    track,
    callback,
    planModal,
    trackLookup,
    assistant: () => window.SadamAssistant && window.SadamAssistant.open(),
  };

  /* ---- plan "details" buttons anywhere ---- */
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-details]");
    if (b) {
      e.preventDefault();
      planModal(b.dataset.details);
    }
  });

  /* ---- cost & speed calculator ---- */
  const calc = $("#calc");
  if (calc) {
    const g = (id) => document.getElementById(id);
    const state = { game: true, wfh: true };
    let chart;
    const update = () => {
      const people = +g("cPeople").value,
        devices = +g("cDevices").value,
        stream = +g("cStream").value;
      g("vPeople").textContent = people;
      g("vDevices").textContent = devices;
      g("vStream").textContent = stream + " h";
      const browsing = Math.round(people * 4 + devices * 1.5),
        streaming = Math.round(stream * people * 6),
        gaming = state.game ? 35 : 0,
        work = state.wfh ? 25 : 0;
      const total = Math.max(10, browsing + streaming + gaming + work);
      const p =
        ALLP.filter((x) => x.cat === "fiber").find(
          (x) =>
            total <=
            parseInt(x.speed.replace(/\D/g, "")) *
              (x.speed.includes("Gbps") ? 1000 : 1),
        ) || D.PLANS.fiber[2];
      g("cMbps").textContent = total;
      g("cMeter").style.width =
        Math.min(100, Math.sqrt(total / 1000) * 100) + "%";
      g("cPlan").innerHTML =
        `<b style="color:var(--a)">${esc(p.name)}</b> — ${esc(p.speed)} · <b>$${p.monthly}/mo</b>`;
      g("cLink").href = "plans.html?plan=" + p.id + "#order";
      g("cDetails").dataset.details = p.id;
      const vals = [browsing, streaming, gaming, work];
      if (window.Chart) {
        if (!chart)
          chart = new Chart(g("cChart"), {
            type: "doughnut",
            data: {
              labels: [
                "Browsing & devices",
                "Streaming",
                "Gaming",
                "Work calls",
              ],
              datasets: [
                {
                  data: vals,
                  backgroundColor: [
                    SadamTheme.a,
                    SadamTheme.b,
                    SadamTheme.c,
                    SadamTheme.d,
                  ],
                  borderWidth: 0,
                  hoverOffset: 8,
                },
              ],
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              cutout: "66%",
              animation: { duration: 600 },
              plugins: {
                legend: { position: "bottom", labels: { color: "#c7d4e7" } },
              },
            },
          });
        else {
          chart.data.datasets[0].data = vals;
          chart.update();
        }
      }
    };
    $$("#calc input[type=range]").forEach((r) =>
      r.addEventListener("input", update),
    );
    $$("#calc [data-t]").forEach(
      (b) =>
        (b.onclick = () => {
          state[b.dataset.t] = !state[b.dataset.t];
          b.classList.toggle("on", state[b.dataset.t]);
          update();
        }),
    );
    update();
    setTimeout(update, 900);
  }

  /* ---- devices ---- */
  const dg = $("#deviceGrid");
  if (dg) {
    dg.innerHTML = D.DEVICES.map(
      (d, i) =>
        `<article class="card devcard reveal tilt" data-dev="${d.id}" tabindex="0"><div class="ph">${img(d.img, i)}</div><div class="content"><span class="tag">${d.tag}</span><h3>${esc(d.name)}</h3><p>${esc(d.blurb)}</p><div class="pr">$${d.price}</div><span class="tag">View details ↗</span></div></article>`,
    ).join("");
    const open = (el) => {
      const d = D.DEVICES.find((x) => x.id === el.dataset.dev);
      UI.modal({
        pill: d.tag,
        title: esc(d.name),
        wide: true,
        html: `<div class="split" style="gap:24px;align-items:start"><div class="card" style="padding:0;overflow:hidden;height:240px"><div class="ph" style="height:100%">${img(d.img, 2, 900)}</div></div><div><p>${esc(d.blurb)}</p><div class="price" style="margin:4px 0">$${d.price}<small> one-time*</small></div><ul class="dl">${d.specs.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></div></div><p class="muted" style="font-size:.78rem">*Demo price. Included free with selected plans.</p>`,
        actions: [
          {
            label: "Request this device ↗",
            onClick: () => callback("Plans & pricing"),
            close: false,
          },
          {
            label: "Ask Hussain",
            kind: "secondary",
            onClick: () =>
              window.SadamAssistant &&
              window.SadamAssistant.open("Tell me about the " + d.name),
          },
        ],
      });
    };
    dg.addEventListener("click", (e) => {
      const c = e.target.closest("[data-dev]");
      if (c) open(c);
    });
    dg.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const c = e.target.closest("[data-dev]");
        if (c) open(c);
      }
    });
  }

  /* ---- sustainability rings ---- */
  const rings = $$(".ring[data-pct]");
  if (rings.length) {
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          io.unobserve(e.target);
          const pct = +e.target.dataset.pct,
            fg = $(".fg", e.target),
            n = $("b", e.target),
            t0 = performance.now();
          fg.style.strokeDashoffset = 327 * (1 - pct / 100);
          (function tick(t) {
            const k = Math.min((t - t0) / 1800, 1);
            n.textContent =
              Math.round(pct * (1 - Math.pow(1 - k, 3))) +
              (e.target.dataset.suffix || "%");
            if (k < 1) requestAnimationFrame(tick);
          })(t0);
        }),
      { threshold: 0.4 },
    );
    rings.forEach((r) => io.observe(r));
  }

  /* ---- support: FAQ with search + categories ---- */
  const fl = $("#faqList");
  if (fl) {
    const cats = ["All", ...new Set(D.SUPPORT_FAQ.map((f) => f[0]))];
    let cat = "All",
      q = "";
    $("#faqChips").innerHTML = cats
      .map(
        (c, i) =>
          `<button class="chip ${i ? "" : "on"}" data-c="${c}">${c}</button>`,
      )
      .join("");
    const draw = () => {
      const rows = D.SUPPORT_FAQ.filter(
        (f) =>
          (cat === "All" || f[0] === cat) &&
          (f[1] + " " + f[2]).toLowerCase().includes(q),
      );
      fl.innerHTML = rows.length
        ? rows
            .map(
              (f) =>
                `<div class="faq"><button aria-expanded="false"><span style="color:#fff;transform:none"><span class="pill cat">${f[0]}</span>${esc(f[1])}</span><span>+</span></button><p>${esc(f[2])}</p></div>`,
            )
            .join("")
        : `<p class="muted center">No answers match — <a class="tag" href="#" data-assistant="${esc(q)}">ask Hussain instead ↗</a></p>`;
    };
    $("#faqChips").addEventListener("click", (e) => {
      const b = e.target.closest("[data-c]");
      if (!b) return;
      cat = b.dataset.c;
      $$("#faqChips .chip").forEach((x) => x.classList.toggle("on", x === b));
      draw();
    });
    $("#faqQ").addEventListener("input", (e) => {
      q = e.target.value.toLowerCase().trim();
      draw();
    });
    fl.addEventListener("click", (e) => {
      const b = e.target.closest(".faq button");
      if (b) {
        const it = b.parentElement,
          o = it.classList.toggle("open");
        b.setAttribute("aria-expanded", o);
      }
    });
    draw();
  }

  /* ---- AI section: animated demo conversation + quick ask ---- */
  const demo = $("#demoChat");
  if (demo) {
    const msgs = $$(".msg", demo);
    let timers = [];
    const play = () => {
      timers.forEach(clearTimeout);
      timers = [];
      msgs.forEach((m) => m.classList.remove("in"));
      msgs.forEach((m, i) =>
        timers.push(setTimeout(() => m.classList.add("in"), 500 + i * 1700)),
      );
      timers.push(setTimeout(play, 500 + msgs.length * 1700 + 6000));
    };
    new IntersectionObserver(
      (es, o) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            play();
            o.disconnect();
          }
        }),
      { threshold: 0.3 },
    ).observe(demo);
  }
  const ask = $("#aiAsk");
  if (ask)
    ask.onsubmit = (e) => {
      e.preventDefault();
      const v = $("input", ask).value.trim();
      window.SadamAssistant && window.SadamAssistant.open(v);
      $("input", ask).value = "";
    };
})();
