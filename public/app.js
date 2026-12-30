/* HUSSAIN common behaviours. Every block only runs if its elements exist on the page. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const D = window.HUSSAIN_DATA || {
    STATS: {},
    PLANS: {},
    CITIES: [],
    REGIONS: [],
  };
  const OFFLINE =
    "Demo mode: the Node server isn't running, so this uses built-in sample data.";
  window.__demo = false;

  /* live-stat random walk used when the server is not running */
  const liveSim = { throughput: 640, latency: 12, users: 18400 };
  const simLive = () => {
    liveSim.throughput = Math.max(
      380,
      Math.min(980, liveSim.throughput + (Math.random() - 0.5) * 70),
    );
    liveSim.latency = Math.max(
      6,
      Math.min(26, liveSim.latency + (Math.random() - 0.5) * 3),
    );
    liveSim.users = Math.max(
      12000,
      Math.min(26000, liveSim.users + Math.round((Math.random() - 0.5) * 600)),
    );
    return { ok: true, ...liveSim, time: Date.now() };
  };
  const refId = (p) =>
    p + "-" + Math.random().toString(16).slice(2, 8).toUpperCase();
  const saveLocal = (key, rec) => {
    try {
      const a = JSON.parse(localStorage.getItem("sadam_" + key) || "[]");
      a.push(rec);
      localStorage.setItem("sadam_" + key, JSON.stringify(a));
    } catch (e) {}
  };

  /* what each endpoint returns without a server */
  function offline(url, opts) {
    window.__demo = true;
    const u = new URL(url, location.href),
      p = u.pathname.replace(/^.*\/api\//, "/api/");
    if (!opts || !opts.method || opts.method === "GET") {
      if (p === "/api/plans") return { ok: true, plans: D.PLANS };
      if (p === "/api/stats") return { ok: true, stats: D.STATS };
      if (p === "/api/stats/live") return simLive();
      if (p === "/api/status")
        return {
          ok: true,
          overall: D.REGIONS.some((r) => r.status !== "operational")
            ? "partial"
            : "operational",
          regions: D.REGIONS,
        };
      if (p === "/api/coverage") {
        const q = (u.searchParams.get("q") || "").toLowerCase();
        return {
          ok: true,
          results: q
            ? D.CITIES.filter((c) =>
                (c.city + " " + c.country).toLowerCase().includes(q),
              )
            : D.CITIES,
        };
      }
      return { ok: false, error: "Not available in demo mode" };
    }
    let b = {};
    try {
      b = JSON.parse(opts.body || "{}");
    } catch (e) {}
    const em = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v || "");
    const note = " (Saved on this device — demo mode.)";
    if (p === "/api/contact") {
      if (!b.name || !em(b.email) || !b.message)
        return {
          ok: false,
          error: "Please provide your name, a valid email and a message.",
        };
      const id = refId("MSG");
      saveLocal("contacts", { id, ...b, at: new Date().toISOString() });
      return {
        ok: true,
        id,
        message:
          "Thanks " +
          String(b.name).split(" ")[0] +
          "! Your message was received. Reference: " +
          id +
          note,
      };
    }
    if (p === "/api/sales") {
      if (!b.name || !em(b.email) || !b.company)
        return {
          ok: false,
          error: "Please provide your name, work email and company.",
        };
      const id = refId("LEAD");
      saveLocal("sales", { id, ...b, at: new Date().toISOString() });
      return {
        ok: true,
        id,
        message:
          "Thanks! A solutions specialist will contact you. Reference: " +
          id +
          note,
      };
    }
    if (p === "/api/newsletter") {
      if (!em(b.email))
        return { ok: false, error: "Please enter a valid email address." };
      saveLocal("newsletter", { email: b.email, at: new Date().toISOString() });
      return {
        ok: true,
        message: "You're subscribed. Welcome to the connected world!" + note,
      };
    }
    if (p === "/api/orders") {
      const plan = Object.values(D.PLANS)
        .flat()
        .find((x) => x.id === b.planId);
      if (!plan) return { ok: false, error: "Please choose a valid plan." };
      if (!b.name || !em(b.email) || !b.address)
        return {
          ok: false,
          error: "Please provide your name, email and address.",
        };
      const id = refId("ORD");
      saveLocal("orders", { id, ...b, at: new Date().toISOString() });
      return {
        ok: true,
        id,
        message:
          "Order request received for " +
          plan.name +
          " (" +
          (b.billing || "monthly") +
          "). Reference: " +
          id +
          ". Demo only — no payment was taken." +
          note,
      };
    }
    return { ok: false, error: "Not available in demo mode" };
  }

  /* try the real server first; if it isn't there (file://, Live Server, no npm), use demo data */
  const api = async (url, opts) => {
    try {
      const r = await fetch(url, opts);
      const d = await r.json();
      return { ok: r.ok && d.ok !== false, ...d };
    } catch (e) {
      return offline(url, opts);
    }
  };

  /* ---------- reveal on scroll (+ stagger, progress bars, counters) ---------- */
  const countUp = (el) => {
    const end = parseFloat(el.dataset.count),
      dec = (el.dataset.count.split(".")[1] || "").length;
    const suffix = el.dataset.suffix || "",
      t0 = performance.now(),
      dur = 1600;
    const tick = (t) => {
      const k = Math.min((t - t0) / dur, 1),
        e = 1 - Math.pow(1 - k, 3);
      el.textContent = (end * e).toFixed(dec) + suffix;
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        const sibs = el.parentElement
          ? [...el.parentElement.children].filter((c) =>
              c.classList.contains("reveal"),
            )
          : [];
        el.style.transitionDelay = Math.min(sibs.indexOf(el), 5) * 90 + "ms";
        el.classList.add("visible");
        $$("[data-count]", el).forEach(countUp);
        $$(".progress span[data-w]", el).forEach(
          (s) => (s.style.width = s.dataset.w + "%"),
        );
        io.unobserve(el);
      }),
    { threshold: 0.12 },
  );
  $$(".reveal").forEach((el) => io.observe(el));
  $$("[data-count]").forEach((el) => {
    if (!el.closest(".reveal")) countUp(el);
  });
  $$(".progress span[data-w]").forEach((s) => {
    if (!s.closest(".reveal")) s.style.width = s.dataset.w + "%";
  });

  /* ---------- FAQ ---------- */
  $$(".faq button").forEach((b) => {
    b.onclick = () => {
      const item = b.parentElement;
      const open = item.classList.toggle("open");
      b.setAttribute("aria-expanded", open);
    };
  });

  /* ---------- hero particle network ---------- */
  const cv = $("#heroCanvas");
  if (cv && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const ctx = cv.getContext("2d");
    let w,
      h,
      pts = [];
    const mouse = { x: -999, y: -999 };
    const size = () => {
      w = cv.width = cv.offsetWidth;
      h = cv.height = cv.offsetHeight;
      const n = Math.min(90, Math.floor((w * h) / 18000));
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
      }));
    };
    size();
    addEventListener("resize", size);
    cv.parentElement.addEventListener("mousemove", (e) => {
      const r = cv.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    });
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      pts.forEach((p, i) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2, 0, 7);
        ctx.fillStyle = SadamTheme.a + "cc";
        ctx.fill();
        for (let j = i + 1; j < pts.length; j++) {
          const q = pts[j],
            d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < 130) {
            ctx.strokeStyle = `rgba(${SadamTheme.rgbs("a")},${0.22 * (1 - d / 130)})`;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
        const dm = Math.hypot(p.x - mouse.x, p.y - mouse.y);
        if (dm < 170) {
          ctx.strokeStyle = `rgba(${SadamTheme.rgbs("b")},${0.5 * (1 - dm / 170)})`;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      });
      requestAnimationFrame(draw);
    };
    draw();
  }

  /* ---------- network status pill ---------- */
  const pill = $("#statusPill");
  if (pill) {
    api("/api/status").then((d) => {
      const good = d.overall === "operational";
      pill.classList.add(good ? "ok" : "warn");
      pill.lastElementChild.textContent =
        (good
          ? "All systems operational"
          : "Partial service disruption in one region") +
        (window.__demo ? " · demo data" : "");
    });
  }

  /* ---------- forms → backend ---------- */
  $$("form[data-endpoint]").forEach((form) => {
    const status =
      $(".form-status", form) ||
      (form.closest(".newsletter") || form.parentElement).querySelector(
        ".form-status",
      );
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = $("button[type=submit]", form),
        label = btn.innerHTML;
      const body = Object.fromEntries(new FormData(form).entries());
      if (form.dataset.fixed)
        Object.assign(body, JSON.parse(form.dataset.fixed));
      btn.disabled = true;
      btn.textContent = "Sending…";
      if (status) {
        status.className = "form-status";
        status.textContent = "";
      }
      try {
        const d = form.dataset.endpoint === "/api/contact"
          ? body.website ? { ok: false, error: "Message not sent." } : await sendMail((delete body.website, body))
          : await api(form.dataset.endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        if (status) {
          status.className = "form-status " + (d.ok ? "ok" : "err");
          status.textContent = d.ok ? d.message : d.error;
        }
        if (d.ok) {
          form.reset();
          const ep = form.dataset.endpoint;
          if (window.SadamUI && /orders|sales|contact/.test(ep))
            SadamUI.success({
              title: ep.includes("orders")
                ? "Order request received!"
                : ep.includes("sales")
                  ? "We'll be in touch!"
                  : "Message sent!",
              text: d.message.replace(/\s*Reference:.*$/, "").trim(),
              ref: d.id || "",
              actions:
                ep.includes("orders") && d.id
                  ? [
                      {
                        label: "Track this order",
                        onClick: () =>
                          window.SadamFeatures && SadamFeatures.track(d.id),
                        close: false,
                      },
                      { label: "Close", kind: "secondary" },
                    ]
                  : [],
            });
          else window.toast && toast(d.message.split(".")[0] + ".");
        }
      } catch {
        if (status) {
          status.className = "form-status err";
          status.textContent = OFFLINE;
        }
      }
      btn.disabled = false;
      btn.innerHTML = label;
    });
  });

  /* ---------- charts ---------- */
  const PAL = [
    SadamTheme.a,
    SadamTheme.b,
    SadamTheme.c,
    SadamTheme.d,
    SadamTheme.e,
    SadamTheme.f,
  ];
  let STATS = null;
  const getStats = () =>
    STATS
      ? Promise.resolve(STATS)
      : api("/api/stats")
          .then((d) => (STATS = d.ok ? d.stats : null))
          .catch(() => null);
  const FALLBACK = D.STATS;
  const CHARTS = {
    growth: (s) => ({
      type: "line",
      data: {
        labels: s.labels,
        datasets: [
          {
            label: "Endpoints (thousands)",
            data: s.values,
            borderColor: PAL[0],
            backgroundColor: SadamTheme.a + "22",
            fill: true,
            tension: 0.4,
            pointRadius: 4,
          },
        ],
      },
    }),
    traffic: (s) => ({
      type: "doughnut",
      data: {
        labels: s.labels,
        datasets: [
          {
            data: s.values,
            backgroundColor: PAL,
            borderWidth: 0,
            hoverOffset: 10,
          },
        ],
      },
      options: {
        cutout: "67%",
        plugins: { legend: { position: "bottom" } },
        scales: {},
      },
    }),
    latency: (s) => ({
      type: "bar",
      data: {
        labels: s.labels,
        datasets: [
          {
            label: "Latency (ms) — lower is better",
            data: s.values,
            backgroundColor: s.labels.map((l) =>
              l.startsWith("Hussain") || l === "Edge" ? PAL[0] : "#3a465d",
            ),
            borderRadius: 10,
          },
        ],
      },
      options: { indexAxis: "y" },
    }),
    speed: (s) => ({
      type: "bar",
      data: {
        labels: s.labels,
        datasets: [
          {
            label: "Typical peak speed (Mbps)",
            data: s.values,
            backgroundColor: s.labels.map((l) =>
              l.startsWith("Hussain") ? PAL[1] : "#3a465d",
            ),
            borderRadius: 10,
          },
        ],
      },
    }),
    uptime: (s) => ({
      type: "line",
      data: {
        labels: s.labels,
        datasets: [
          {
            label: "Uptime %",
            data: s.values,
            borderColor: PAL[2],
            backgroundColor: SadamTheme.c + "22",
            fill: true,
            tension: 0.35,
            pointRadius: 4,
          },
        ],
      },
      options: { scales: { y: { min: 99.8, max: 100 } } },
    }),
    quality: (s) => ({
      type: "radar",
      data: {
        labels: s.labels,
        datasets: [
          {
            label: "Service quality index",
            data: s.values,
            borderColor: PAL[0],
            backgroundColor: SadamTheme.a + "33",
            pointBackgroundColor: PAL[0],
          },
        ],
      },
      options: {
        scales: {
          r: {
            min: 50,
            max: 100,
            grid: { color: "#ffffff18" },
            angleLines: { color: "#ffffff18" },
            pointLabels: { color: "#c7d4e7" },
            ticks: { display: false },
          },
        },
      },
    }),
    devices: (s) => ({
      type: "polarArea",
      data: {
        labels: s.labels,
        datasets: [
          {
            data: s.values,
            backgroundColor: PAL.map((c) => c + "bb"),
            borderWidth: 0,
          },
        ],
      },
      options: {
        scales: {
          r: { grid: { color: "#ffffff18" }, ticks: { display: false } },
        },
        plugins: { legend: { position: "bottom" } },
      },
    }),
  };
  const ser = (s, cols, fill) =>
    s.series.map((x, i) => ({
      label: x.name,
      data: x.values,
      borderColor: cols[i],
      backgroundColor: cols[i] + (fill ? "30" : "cc"),
      fill: !!fill,
      tension: 0.4,
      pointRadius: 3,
      borderRadius: 8,
    }));
  Object.assign(CHARTS, {
    hourly: (s) => ({
      type: "line",
      data: {
        labels: s.labels.map((h) => h + ":00"),
        datasets: ser(s, [PAL[0], PAL[1]], true),
      },
      options: {
        scales: { y: { title: { display: true, text: "Relative load" } } },
      },
    }),
    regions: (s) => ({
      type: "bar",
      data: {
        labels: s.labels,
        datasets: [
          {
            label: "Customers (thousands)",
            data: s.values,
            backgroundColor: s.labels.map((_, i) => PAL[i % PAL.length] + "dd"),
            borderRadius: 10,
          },
        ],
      },
      options: { indexAxis: "y", plugins: { legend: { display: false } } },
    }),
    coverage: (s) => ({
      type: "line",
      data: { labels: s.labels, datasets: ser(s, [PAL[2], PAL[3]], true) },
      options: { scales: { y: { max: 100 } } },
    }),
    satisfaction: (s) => ({
      type: "bar",
      data: {
        labels: s.labels,
        datasets: [
          {
            type: "bar",
            label: "Customer satisfaction %",
            data: s.values,
            backgroundColor: PAL[4] + "cc",
            borderRadius: 10,
          },
          {
            type: "line",
            label: "Target",
            data: s.target,
            borderColor: PAL[2],
            borderDash: [6, 6],
            pointRadius: 0,
            tension: 0.2,
          },
        ],
      },
      options: { scales: { y: { min: 80, max: 100 } } },
    }),
    plansmix: (s) => ({
      type: "bar",
      data: {
        labels: s.labels,
        datasets: ser(s, [PAL[1], PAL[0], PAL[2]], false),
      },
      options: {
        scales: {
          x: { stacked: true },
          y: {
            stacked: true,
            title: { display: true, text: "% of new orders" },
          },
        },
      },
    }),
    bubble: (s) => ({
      type: "bubble",
      data: {
        datasets: [
          {
            label: "Cities (bubble = subscribers)",
            data: s.points.map((p) => ({ x: p.x, y: p.y, r: p.r })),
            backgroundColor: s.points.map((_, i) => PAL[i % PAL.length] + "99"),
            borderColor: s.points.map((_, i) => PAL[i % PAL.length]),
          },
        ],
      },
      options: {
        plugins: {
          tooltip: {
            callbacks: {
              label: (c) =>
                s.points[c.dataIndex].label +
                ": " +
                c.raw.x +
                " ms · " +
                c.raw.y +
                " Mbps",
            },
          },
        },
        scales: {
          x: {
            title: { display: true, text: "Latency (ms) — lower is better" },
          },
          y: { title: { display: true, text: "Typical speed (Mbps)" } },
        },
      },
    }),
  });
  const merge = (a, b) => {
    for (const k in b)
      a[k] =
        b[k] && typeof b[k] === "object" && !Array.isArray(b[k])
          ? merge(a[k] || {}, b[k])
          : b[k];
    return a;
  };

  function build(canvas, cfg) {
    const base = {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 1400, easing: "easeOutQuart" },
      plugins: { legend: { labels: { color: "#c7d4e7", padding: 18 } } },
      scales: { x: { grid: { display: false } }, y: { beginAtZero: true } },
    };
    cfg.options = merge(base, cfg.options || {});
    if (["doughnut", "polarArea", "radar", "pie"].includes(cfg.type)) {
      delete cfg.options.scales.x;
      delete cfg.options.scales.y;
    }
    return new Chart(canvas, cfg);
  }
  if (window.Chart) {
    Chart.defaults.color = "#9daac0";
    Chart.defaults.borderColor = "#ffffff14";
    Chart.defaults.font.family = "DM Sans";
    const lazy = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          lazy.unobserve(e.target);
          const c = e.target;
          if (c.dataset.stat) {
            getStats().then((st) =>
              build(
                c,
                CHARTS[c.dataset.stat]((st || FALLBACK)[c.dataset.stat]),
              ),
            );
          } else if (c.dataset.chart) {
            build(c, JSON.parse(c.dataset.chart));
          }
        }),
      { threshold: 0.2 },
    );
    $$("canvas[data-stat],canvas[data-chart]").forEach((c) => lazy.observe(c));

    /* live chart */
    const lc = $("#liveChart");
    if (lc) {
      const labels = Array(24).fill(""),
        tp = Array(24).fill(null),
        lat = Array(24).fill(null);
      const chart = build(lc, {
        type: "line",
        data: {
          labels,
          datasets: [
            {
              label: "Throughput (Gbps ×0.1)",
              data: tp,
              borderColor: PAL[0],
              backgroundColor: SadamTheme.a + "1c",
              fill: true,
              tension: 0.4,
              pointRadius: 0,
              yAxisID: "y",
            },
            {
              label: "Latency (ms)",
              data: lat,
              borderColor: PAL[2],
              tension: 0.4,
              pointRadius: 0,
              yAxisID: "y1",
            },
          ],
        },
        options: {
          animation: { duration: 600 },
          scales: {
            y: { beginAtZero: false, position: "left" },
            y1: {
              position: "right",
              grid: { display: false },
              beginAtZero: false,
            },
          },
        },
      });
      const set = (id, v) => {
        const el = document.getElementById(id);
        if (el) el.textContent = v;
      };
      const poll = () =>
        api("/api/stats/live")
          .then((d) => {
            if (!d.ok) return;
            const t = new Date().toLocaleTimeString([], {
              minute: "2-digit",
              second: "2-digit",
            });
            [labels, tp, lat].forEach((a) => a.shift());
            labels.push(t);
            tp.push(Math.round(d.throughput / 10));
            lat.push(+d.latency.toFixed(1));
            chart.update();
            set("liveTp", (d.throughput / 1000).toFixed(2) + " Gbps");
            set("liveLat", d.latency.toFixed(1) + " ms");
            set("liveUsers", d.users.toLocaleString());
          })
          .catch(() => {});
      poll();
      setInterval(poll, 2000);
    }
  }

  /* ---------- testimonial slider ---------- */
  const sl = $(".slider");
  if (sl) {
    const track = $(".slides", sl),
      n = track.children.length,
      dots = $(".dots", sl);
    let i = 0,
      timer;
    for (let k = 0; k < n; k++) {
      const b = document.createElement("button");
      b.setAttribute("aria-label", "Slide " + (k + 1));
      b.onclick = () => go(k, true);
      dots.appendChild(b);
    }
    const go = (k, manual) => {
      i = (k + n) % n;
      track.style.transform = `translateX(-${i * 100}%)`;
      [...dots.children].forEach((d, j) => d.classList.toggle("on", j === i));
      if (manual) {
        clearInterval(timer);
        timer = setInterval(() => go(i + 1), 6000);
      }
    };
    go(0);
    timer = setInterval(() => go(i + 1), 6000);
  }

  /* ---------- speed test (measures your connection to this server) ---------- */
  const st = $("#speedStart");
  if (st) {
    const fg = $("#gaugeFg"),
      val = $("#gaugeVal"),
      phase = $("#gaugePhase");
    const setG = (mbps) => {
      val.textContent = mbps.toFixed(mbps < 10 ? 1 : 0);
      fg.style.strokeDashoffset = 691 * (1 - Math.min(mbps / 1000, 1) ** 0.5);
    };
    st.onclick = async () => {
      st.disabled = true;
      st.textContent = "Testing…";
      try {
        phase.textContent = "Latency…";
        const pings = [];
        for (let k = 0; k < 6; k++) {
          const t = performance.now();
          const pr = await fetch("/api/ping?x=" + Math.random(), {
            cache: "no-store",
          });
          if (
            !pr.ok ||
            !(pr.headers.get("content-type") || "").includes("json")
          )
            throw new Error("no api");
          pings.push(performance.now() - t);
        }
        pings.sort((a, b) => a - b);
        $("#rPing").textContent = pings[0].toFixed(0) + " ms";
        $("#rJitter").textContent =
          (pings[pings.length - 2] - pings[0]).toFixed(0) + " ms";

        phase.textContent = "Download…";
        let t0 = performance.now(),
          got = 0;
        const r = await fetch(
          "/api/download?bytes=15000000&x=" + Math.random(),
          { cache: "no-store" },
        );
        if (
          !r.ok ||
          !(r.headers.get("content-type") || "").includes("octet-stream")
        )
          throw new Error("no api");
        const rd = r.body.getReader();
        for (;;) {
          const { done, value } = await rd.read();
          if (done) break;
          got += value.length;
          setG((got * 8) / 1e6 / ((performance.now() - t0) / 1000));
        }
        const down = (got * 8) / 1e6 / ((performance.now() - t0) / 1000);
        $("#rDown").textContent = down.toFixed(0) + " Mbps";
        setG(down);

        phase.textContent = "Upload…";
        const blob = new Blob([new Uint8Array(4e6)]);
        t0 = performance.now();
        await fetch("/api/upload", { method: "POST", body: blob });
        const up = (4e6 * 8) / 1e6 / ((performance.now() - t0) / 1000);
        $("#rUp").textContent = up.toFixed(0) + " Mbps";
        phase.textContent = "Complete";
      } catch {
        /* no server → run a simulated demo test so the widget still works */
        phase.textContent = "Demo mode";
        const down = 380 + Math.random() * 520,
          up = down * (0.45 + Math.random() * 0.3);
        $("#rPing").textContent = (6 + Math.random() * 10).toFixed(0) + " ms";
        $("#rJitter").textContent = (1 + Math.random() * 4).toFixed(0) + " ms";
        await new Promise((res) => {
          let k = 0;
          const t = setInterval(() => {
            k++;
            setG(down * Math.min(1, k / 24) * (0.9 + Math.random() * 0.2));
            if (k >= 28) {
              clearInterval(t);
              res();
            }
          }, 90);
        });
        setG(down);
        $("#rDown").textContent = down.toFixed(0) + " Mbps";
        $("#rUp").textContent = up.toFixed(0) + " Mbps";
        window.toast &&
          toast("Simulated result — start the server for a real measurement.");
      }
      st.disabled = false;
      st.textContent = "Run test again";
    };
  }

  /* ---------- coverage checker ---------- */
  const cc = $("#coverageForm");
  if (cc) {
    const out = $("#coverageOut"),
      input = $("input", cc);
    const bd = (v, name) =>
      `<span class="badge ${v === "5G" || v === "Fiber" ? "ok" : v === "Rolling out" ? "soon" : "plan"}">${name}: ${v}</span>`;
    const render = (list) => {
      out.innerHTML = list.length
        ? list
            .map(
              (c) =>
                `<div class="res"><div><b>${c.city}</b><br><small class="muted">${c.country}</small></div><div>${bd(c["5g"], "5G")}${bd(c.fiber, "Fiber")}</div></div>`,
            )
            .join("")
        : `<div class="res"><span class="muted">No match yet — contact us and we'll check your address.</span><a class="btn sm" href="contact.html">Ask us</a></div>`;
    };
    const run = (q) =>
      api("/api/coverage?q=" + encodeURIComponent(q))
        .then((d) =>
          render(d.ok ? (d.results) : []),
        )
        .catch(
          () => (out.innerHTML = `<p class="form-status err">${OFFLINE}</p>`),
        );
    cc.addEventListener("submit", (e) => {
      e.preventDefault();
      run(input.value.trim());
    });
    let tm;
    input.addEventListener("input", () => {
      clearTimeout(tm);
      tm = setTimeout(() => run(input.value.trim()), 250);
    });
    run("");
  }

  /* ---------- network status page ---------- */
  const reg = $("#regionList");
  if (reg) {
    api("/api/status")
      .then((d) => {
        if (!d.ok)
          return (reg.innerHTML = `<p class="form-status err">${OFFLINE}</p>`);
        reg.innerHTML = d.regions
          .map(
            (r) =>
              `<div class="status-row"><span><i class="dotc ${r.status}"></i>${r.region}</span><span class="muted">${r.latency} ms · <b style="color:${r.status === "operational" ? "var(--a)" : "var(--c)"}">${r.status}</b></span></div>`,
          )
          .join("");
      })
      .catch(
        () => (reg.innerHTML = `<p class="form-status err">${OFFLINE}</p>`),
      );
  }

  /* ---------- plans page: tabs, billing toggle, order form ---------- */
  const pg = $("#planGrid");
  if (pg) {
    let PLANS = null,
      cat = "fiber",
      yearly = false;
    const sw = $("#billing"),
      tabs = $$("#planTabs button"),
      sel = $("#orderPlan");
    const draw = () => {
      pg.innerHTML = PLANS[cat]
        .map(
          (p) => `
        <article class="card ${p.featured ? "featured" : ""}">
          <span class="pill">${p.tag}</span><h3>${p.name}</h3><p>${p.speed}</p>
          <div class="price">$${yearly ? p.yearly : p.monthly}<small>/${yearly ? "year" : "month"}*</small></div>
          <ul class="features">${p.features.map((f) => `<li>${f}</li>`).join("")}</ul>
          <div class="actions" style="margin-top:20px"><button class="btn ${p.featured ? "" : "secondary"}" data-plan="${p.id}">Choose ${p.name} →</button><button class="btn secondary sm" data-details="${p.id}">Details</button></div>
        </article>`,
        )
        .join("");
      $$("[data-plan]", pg).forEach(
        (b) =>
          (b.onclick = () => {
            sel.value = b.dataset.plan;
            document
              .getElementById("order")
              .scrollIntoView({ behavior: "smooth" });
          }),
      );
      const rows = PLANS[cat];
      $("#compareBody").innerHTML = ["speed", "monthly", "yearly"]
        .map(
          (k) =>
            `<tr><td>${{ speed: "Speed / data", monthly: "Monthly price", yearly: "Yearly price" }[k]}</td>${rows.map((p) => `<td>${k === "speed" ? p.speed : "$" + p[k]}</td>`).join("")}</tr>`,
        )
        .join("");
      $("#compareHead").innerHTML =
        `<tr><th></th>${rows.map((p) => `<th>${p.name}</th>`).join("")}</tr>`;
    };
    api("/api/plans")
      .then((d) => {
        if (!d.ok)
          return (pg.innerHTML = `<p class="form-status err">${OFFLINE}</p>`);
        PLANS = d.plans;
        sel.innerHTML = Object.entries(PLANS)
          .map(
            ([c, ps]) =>
              `<optgroup label="${c[0].toUpperCase() + c.slice(1)}">${ps.map((p) => `<option value="${p.id}">${p.name} — ${p.speed}</option>`).join("")}</optgroup>`,
          )
          .join("");
        const q = new URLSearchParams(location.search).get("plan");
        if (q) {
          const c = Object.keys(PLANS).find((k) =>
            PLANS[k].some((p) => p.id === q),
          );
          if (c) {
            cat = c;
            sel.value = q;
          }
        }
        tabs.forEach((t) => t.classList.toggle("on", t.dataset.cat === cat));
        draw();
      })
      .catch(
        () => (pg.innerHTML = `<p class="form-status err">${OFFLINE}</p>`),
      );
    tabs.forEach(
      (t) =>
        (t.onclick = () => {
          cat = t.dataset.cat;
          tabs.forEach((x) => x.classList.toggle("on", x === t));
          if (PLANS) draw();
        }),
    );
    sw.querySelector("button").onclick = () => {
      yearly = !yearly;
      sw.classList.toggle("yearly", yearly);
      $("#billingInput").value = yearly ? "yearly" : "monthly";
      if (PLANS) draw();
    };
  }

  /* ---------- journal filter ---------- */
  const jf = $$("#journalFilter button");
  if (jf.length)
    jf.forEach(
      (b) =>
        (b.onclick = () => {
          jf.forEach((x) => x.classList.toggle("on", x === b));
          $$("[data-cat]", $("#journalGrid")).forEach(
            (c) =>
              (c.style.display =
                b.dataset.f === "all" || c.dataset.cat === b.dataset.f
                  ? ""
                  : "none"),
          );
        }),
    );

  /* ---------- images: swap to a local illustration if a remote photo fails ---------- */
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
  $$("img").forEach((img, i) => {
    const fix = () => {
      if (img.dataset.fb) return;
      img.dataset.fb = 1;
      img.src = "img/" + ART[i % ART.length] + ".svg";
    };
    img.addEventListener("error", fix);
    if (img.complete && img.naturalWidth === 0 && img.src) fix();
  });

  /* ---------- hero rotating word ---------- */
  const rot = $("#rot");
  if (rot) {
    const words = [
      "speed.",
      "reliability.",
      "everyone.",
      "the future.",
      "your business.",
    ];
    let wi = 0;
    setInterval(() => {
      rot.classList.add("out");
      setTimeout(() => {
        wi = (wi + 1) % words.length;
        rot.textContent = words[wi];
        rot.classList.remove("out");
      }, 350);
    }, 2400);
  }

  /* ---------- gallery lightbox ---------- */
  const gal = $$(".gallery figure");
  if (gal.length) {
    const lb = document.createElement("div");
    lb.id = "lightbox";
    lb.innerHTML = '<button aria-label="Close">✕</button><img alt="" /><p></p>';
    document.body.appendChild(lb);
    const close = () => lb.classList.remove("show");
    lb.onclick = close;
    addEventListener("keydown", (e) => e.key === "Escape" && close());
    gal.forEach(
      (f) =>
        (f.onclick = () => {
          const im = $("img", f);
          $("img", lb).src = im.src;
          $("p", lb).textContent = $("figcaption", f).textContent;
          lb.classList.add("show");
        }),
    );
  }

  /* ---------- cursor glow (desktop) ---------- */
  if (
    matchMedia("(hover:hover) and (min-width:900px)").matches &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    const g = document.createElement("div");
    g.id = "glow";
    document.body.appendChild(g);
    addEventListener(
      "mousemove",
      (e) => {
        g.style.transform = `translate(${e.clientX - 200}px,${e.clientY - 200}px)`;
        g.style.opacity = 1;
      },
      { passive: true },
    );
  }

  /* ---------- parallax on hero backgrounds ---------- */
  const px = $$(".hero,.page-hero");
  if (px.length && !matchMedia("(prefers-reduced-motion: reduce)").matches)
    addEventListener(
      "scroll",
      () =>
        px.forEach((h) =>
          h.style.setProperty("--py", Math.min(scrollY, 900) * 0.25 + "px"),
        ),
      { passive: true },
    );

  /* ---------- tilt on cards (desktop) ---------- */
  if (matchMedia("(hover:hover)").matches) {
    $$(".tilt").forEach((c) => {
      c.addEventListener("mousemove", (e) => {
        const r = c.getBoundingClientRect(),
          x = (e.clientX - r.left) / r.width - 0.5,
          y = (e.clientY - r.top) / r.height - 0.5;
        c.style.transform = `perspective(900px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg) translateY(-6px)`;
      });
      c.addEventListener("mouseleave", () => (c.style.transform = ""));
    });
  }
})();
