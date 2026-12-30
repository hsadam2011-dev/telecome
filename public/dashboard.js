/* Customer dashboard — renders everything from SadamAuth.dashboard() and saves changes through SadamAuth.action() */
(function () {
  const Auth = window.SadamAuth,
    UI = window.SadamUI,
    D = window.HUSSAIN_DATA;
  const $ = (s, r = document) => r.querySelector(s),
    $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = UI.esc,
    root = $("#dash");
  const PAL = [
    SadamTheme.a,
    SadamTheme.b,
    SadamTheme.c,
    SadamTheme.d,
    SadamTheme.e,
    SadamTheme.f,
  ];
  const IMGID = {
    city: "photo-1480714378408-67cf0d13bc1b",
    desk: "photo-1504384308090-c894fdcc538d",
    phone: "photo-1512941937669-90a1b58e7e9c",
    team2: "photo-1522071820081-009f0129c71c",
    sec: "photo-1550751827-4bd374c3f58b",
    earth: "photo-1451187580459-43490279c0fa",
    immersive: "photo-1535223289827-42f1e9919769",
    work: "photo-1516321318423-f06f85e504b3",
    hw: "photo-1518770660439-4636190af475",
    tech: "photo-1531297484001-80022131f5a1",
    dash: "photo-1551288049-bebda4e38f71",
    serverroom: "photo-1544197150-b99a580bb7a8",
    meet2: "photo-1556761175-5973dc0f32e7",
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
  const img = (k, i = 0, w = 700) =>
    `<img loading="lazy" src="https://images.unsplash.com/${IMGID[k]}?w=${w}&q=80" alt="" onerror="this.onerror=null;this.src='img/${ART[i % 8]}.svg'" />`;
  const VIDEOS = [
    {
      id: "welcome",
      title: "Welcome to Hussain",
      len: "0:12",
      desc: "A quick tour of what your Hussain network can do for you.",
      cat: "Getting started",
    },
    {
      id: "router-setup",
      title: "Set up your router in 4 steps",
      len: "0:16",
      desc: "Power, fiber, green light, Wi-Fi — you're online in minutes.",
      cat: "How-to",
    },
    {
      id: "usage-tips",
      title: "Understand your usage",
      len: "0:14",
      desc: "See when you use the most data and how to save it.",
      cat: "Tips",
    },
    {
      id: "stay-safe",
      title: "Stay safe online",
      len: "0:14",
      desc: "Four simple habits that keep your home network secure.",
      cat: "Security",
    },
  ];
  const TIPS = [
    [
      "desk",
      "Place your router centrally",
      "Open, central and elevated spots give the strongest signal in every room.",
    ],
    [
      "hw",
      "Use the 5 GHz band",
      "Faster speeds for streaming and gaming when you're close to the router.",
    ],
    [
      "sec",
      "Turn on Hussain Shield",
      "Block malware and phishing sites for every device on your network.",
    ],
    [
      "phone",
      "Try Wi-Fi calling",
      "Stay reachable in basements and thick-walled buildings.",
    ],
    [
      "team2",
      "Set up guest Wi-Fi",
      "Give visitors internet without sharing your main password.",
    ],
    [
      "dash",
      "Check usage weekly",
      "Spot unusual spikes early and avoid surprises on your bill.",
    ],
  ];
  const ICON = {
    phone: "📱",
    tv: "📺",
    laptop: "💻",
    console: "🎮",
    speaker: "🔊",
    tablet: "📱",
    camera: "📷",
    printer: "🖨️",
    thermo: "🌡️",
  };
  const NI = {
    offer: "★",
    bill: "$",
    network: "∿",
    speed: "⚡",
    tip: "💡",
    plan: "◈",
    account: "☺",
  };
  const TABS = [
    ["overview", "▦", "Overview"],
    ["usage", "∿", "Usage"],
    ["plan", "◈", "Plan & add-ons"],
    ["billing", "$", "Billing"],
    ["offers", "★", "Offers & rewards"],
    ["rewards", "🎁", "Daily rewards"],
    ["media", "▶", "Videos & guides"],
    ["devices", "⌁", "Devices & Wi-Fi"],
    ["support", "?", "Support"],
    ["settings", "⚙", "Settings"],
  ];

  let data = null,
    user = null,
    tab = "overview",
    planCat = null,
    vid = 0;
  const charts = {},
    dirty = new Set();
  const money = (n) => "$" + Number(n).toFixed(2);
  const dfmt = (x) =>
    new Date(x).toLocaleDateString("en", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  const daysLeft = (x) =>
    Math.max(0, Math.ceil((new Date(x) - Date.now()) / 86400000));
  const ago = (x) => {
    const m = Math.round((Date.now() - new Date(x)) / 60000);
    return m < 1
      ? "just now"
      : m < 60
        ? m + " min ago"
        : m < 1440
          ? Math.round(m / 60) + " h ago"
          : Math.round(m / 1440) + " d ago";
  };
  const gb = (n) => (n >= 1000 ? (n / 1000).toFixed(2) + " TB" : n + " GB");
  const spark = (vals, c = SadamTheme.a) => {
    const mx = Math.max(...vals),
      mn = Math.min(...vals),
      w = 120,
      h = 34;
    const pts = vals
      .map(
        (v, i) =>
          `${(i / (vals.length - 1)) * w},${h - 3 - ((v - mn) / (mx - mn || 1)) * (h - 8)}`,
      )
      .join(" ");
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><polyline points="0,${h} ${pts} ${w},${h}" fill="${c}22" stroke="none"/></svg>`;
  };

  /* ---------- charts ---------- */
  function mk(id, cfg) {
    const c = document.getElementById(id);
    if (!c || !window.Chart) return;
    if (charts[id] && charts[id].destroy) charts[id].destroy();
    cfg.options = Object.assign(
      {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 900, easing: "easeOutQuart" },
        plugins: { legend: { labels: { color: "#c7d4e7", padding: 14 } } },
      },
      cfg.options || {},
    );
    if (["doughnut", "radar", "polarArea"].includes(cfg.type)) {
      if (cfg.type === "doughnut") cfg.options.scales = {};
    } else
      cfg.options.scales = Object.assign(
        { x: { grid: { display: false } }, y: { beginAtZero: true } },
        cfg.options.scales || {},
      );
    charts[id] = new Chart(c, cfg);
  }
  if (window.Chart) {
    Chart.defaults.color = "#9daac0";
    Chart.defaults.borderColor = "#ffffff14";
    Chart.defaults.font.family = "DM Sans";
  }

  /* ---------- actions ---------- */
  async function run(type, payload, opts = {}) {
    const r = await Auth.action(type, payload);
    if (r.status === 401) {
      location.href = "signin.html?next=dashboard.html";
      return r;
    }
    if (!r.ok) {
      window.toast && toast(r.error || "Something went wrong.");
      return r;
    }
    data = r.data;
    user = r.user;
    if (!opts.quiet) window.toast && toast(r.message || "Saved ✓");
    TABS.forEach((t) => dirty.add(t[0]));
    renderSide();
    renderBell();
    renderTab(tab);
    return r;
  }
  const confirmDlg = (title, html, label, fn, kind = "") =>
    UI.modal({
      title,
      html,
      actions: [
        { label, kind, onClick: fn },
        { label: "Cancel", kind: "secondary" },
      ],
    });

  /* ---------- shell ---------- */
  function shell() {
    root.innerHTML = `
    <div class="dash-bg" aria-hidden="true"><i></i><i></i><i></i><canvas id="dashParticles"></canvas></div>
    <div class="dash-grid">
      <aside class="dside"><div class="card dprof"><div class="lvwrap"><svg viewBox="0 0 56 56"><circle class="bg" cx="28" cy="28" r="25"/><circle class="fg" id="lvFg" cx="28" cy="28" r="25"/></svg><div class="avatar big" id="sAv"></div><em class="lvtag" id="sLv"></em></div><div><b id="sName"></b><small id="sPlan" class="muted"></small></div></div>
        <nav class="dnav card" aria-label="Dashboard"><span class="navpill"></span>${TABS.map((t) => `<button data-tab="${t[0]}"><i>${t[1]}</i><span>${t[2]}</span><em class="dot" id="nd-${t[0]}" hidden></em></button>`).join("")}</nav>
        <div class="card dhelp"><b>Need a hand?</b><p>Hussain, our AI assistant, can answer most questions instantly.</p><div class="actions" style="margin:0"><button class="btn sm" data-assistant>Ask Hussain ✦</button><button class="btn sm secondary" data-act="tour">Take a tour</button></div></div>
        <button class="btn secondary sm" data-act="signout" style="width:100%;justify-content:center">⎋ Sign out</button></aside>
      <div class="dmain"><header class="dtop"><div><span class="eyebrow" id="tEye">DASHBOARD</span><h1 id="tTitle"></h1></div>
        <div class="dtools"><button class="btn sm secondary" data-act="speed">⚡ Speed test</button><div class="bellwrap"><button class="iconbtn bell" data-act="bell" aria-label="Notifications">🔔<b id="bellN" hidden></b></button><div class="bellpanel" id="bellP"></div></div></div></header>
        ${TABS.map((t) => `<section class="dsec" id="t-${t[0]}" hidden></section>`).join("")}</div></div>`;
    particles();
    window.addEventListener("resize", movePill);
  }
  function renderSide() {
    $("#sAv").textContent = user.initials;
    $("#sName").textContent = data.profile.name;
    $("#sLv").textContent = "Lv " + data.level;
    $("#lvFg").style.strokeDashoffset = 157 * (1 - data.levelPct / 100);
    $("#sPlan").innerHTML =
      `${esc(data.plan.name)} · <span style="color:var(--a)">${data.profile.tier}</span>`;
    $("#nd-billing").hidden = !(data.billing.balance > 0);
    $("#nd-support").hidden = !data.tickets.some((t) => t.status === "Open");
    $("#nd-rewards").hidden = !(!data.checkin.done || data.spin.available);
  }
  function renderBell() {
    const n = data.summary.unread,
      b = $("#bellN");
    b.hidden = !n;
    b.textContent = n;
    $("#bellP").innerHTML =
      `<div class="bp-h"><b>Notifications</b><button class="tag" data-act="readall" style="background:none;border:0">Mark all read</button></div>` +
      data.notifications
        .slice(0, 7)
        .map(
          (x) =>
            `<button class="nitem ${x.read ? "" : "unread"}" data-act="read" data-id="${x.id}"><i>${NI[x.type] || "•"}</i><span><b>${esc(x.title)}</b><small>${esc(x.text)}</small><em>${ago(x.at)}</em></span></button>`,
        )
        .join("");
  }
  function setTab(t, push) {
    if (!TABS.some((x) => x[0] === t)) t = "overview";
    tab = t;
    $$(".dnav button").forEach((b) =>
      b.classList.toggle("on", b.dataset.tab === t),
    );
    $$(".dsec").forEach((s) => (s.hidden = s.id !== "t-" + t));
    const T = TABS.find((x) => x[0] === t);
    $("#tTitle").textContent = T[2];
    $("#tEye").textContent = t === "overview" ? greeting() : "DASHBOARD";
    if (push) history.replaceState(null, "", "#" + t);
    stopLive();
    renderTab(t);
    movePill();
    $("#t-" + t).classList.remove("in");
    void $("#t-" + t).offsetWidth;
    $("#t-" + t).classList.add("in");
    if (push) scrollTo({ top: 0, behavior: "smooth" });
  }
  const greetWord = () => {
    const h = new Date().getHours();
    return h < 5
      ? "Good night"
      : h < 12
        ? "Good morning"
        : h < 18
          ? "Good afternoon"
          : "Good evening";
  };
  const greeting = () => {
    const h = new Date().getHours();
    return (
      (h < 5
        ? "Good night"
        : h < 12
          ? "Good morning"
          : h < 18
            ? "Good afternoon"
            : "Good evening"
      ).toUpperCase() +
      ", " +
      data.profile.name.split(" ")[0].toUpperCase()
    );
  };

  /* ---------- tabs ---------- */
  const R = {};
  const cu = (v, o = {}) =>
    `<span class="cu" data-v="${v}" data-dec="${o.dec || 0}" data-suf="${esc(o.suf || "")}" data-pre="${esc(o.pre || "")}">${esc(o.pre || "")}0${esc(o.suf || "")}</span>`;
  const cuGB = (n) =>
    n >= 1000
      ? cu(n / 1000, { dec: 2, suf: " TB" })
      : cu(n, { dec: 1, suf: " GB" });
  const inDays = (x) => {
    const d = Math.ceil((new Date(x) - Date.now()) / 86400000);
    return d <= 0 ? "today" : d === 1 ? "tomorrow" : "in " + d + " days";
  };
  R.overview = () => {
    const u = data.usage,
      p = data.plan,
      b = data.billing,
      last = data.speed[data.speed.length - 1],
      pct = u.cap ? Math.round((u.used / u.cap) * 100) : null;
    const top = data.offers.filter((o) => !o.redeemed).slice(0, 3),
      first = esc(data.profile.name.split(" ")[0]);
    const icons = u.devices.slice(0, 5).map((d) => ICON[d.type] || "•");
    const reward = !data.checkin.done || data.spin.available;
    return `
    <div class="dbanner aurora reveal-in"><div class="bn-text"><span class="pill">${esc(p.name)} · ${p.status}</span><h2><span id="typed" data-text="${greetWord()}, ${first}">${greetWord()}, ${first}</span><span class="caret">|</span> <span class="wavehand">👋</span></h2>
      <p>${b.balance > 0 ? `You have <b style="color:var(--c)">${money(b.balance)}</b> due on ${dfmt(b.dueDate)}.` : "You're all paid up and your network is healthy."} ${data.summary.devicesOnline} of ${data.summary.devicesTotal} devices are online.</p>
      <div class="actions" style="margin-top:14px">${b.balance > 0 ? `<button class="btn" data-act="pay">Pay ${money(b.balance)}</button>` : `<button class="btn" data-tab-go="offers">See your offers ★</button>`}<button class="btn secondary" data-act="speed">⚡ Run speed test</button><button class="btn secondary" data-assistant>✦ Ask Hussain</button></div></div>
      <div class="orbit" aria-hidden="true"><div class="core"><b>⌁</b><small id="orbSpeed">${last.down}</small><em>Mbps</em></div>
        <div class="orb-ring r1">${icons
          .slice(0, 2)
          .map((ic, i) => `<s style="--a:${i * 180}deg"><i>${ic}</i></s>`)
          .join("")}</div>
        <div class="orb-ring r2">${icons
          .slice(2)
          .map((ic, i) => `<s style="--a:${i * 120 + 30}deg"><i>${ic}</i></s>`)
          .join("")}</div></div></div>
    ${reward ? `<div class="card dailystrip rise"><span class="gift">🎁</span><div><b>Your daily reward is waiting</b><small class="muted">${!data.checkin.done ? "Check in for +" + data.checkin.reward + " points" : ""}${!data.checkin.done && data.spin.available ? " · " : ""}${data.spin.available ? "spin the lucky wheel" : ""}</small></div><button class="btn sm" data-tab-go="rewards">Claim now ↗</button></div>` : ""}
    <div class="kpis">
      <div class="card kpi"><small>Data used this month</small><div class="kv">${cuGB(u.used)}</div><div class="meter"><span style="width:${pct ?? 22}%"></span></div><small class="muted">${u.cap ? pct + "% of " + gb(u.cap) : "Unlimited plan"}</small></div>
      <div class="card kpi"><small>Latest speed</small><div class="kv">${cu(last.down)}<span> Mbps</span></div>${spark(
        data.speed.map((s) => s.down),
        SadamTheme.b,
      )}<small class="muted">↑ ${last.up} Mbps · ${last.ping} ms ping</small></div>
      <div class="card kpi"><small>${b.balance > 0 ? "Amount due" : "Next bill"}</small><div class="kv">${cu(b.balance > 0 ? b.balance : b.monthlyTotal, { dec: 2, pre: "$" })}</div><small class="muted">${b.balance > 0 ? "Due " + dfmt(b.dueDate) : "On " + dfmt(b.dueDate)} · ${b.autopay ? "Autopay on" : "Autopay off"}</small></div>
      <div class="card kpi"><small>Level ${data.level} · ${data.profile.tier}</small><div class="kv">${cu(data.profile.points)}<span> pts</span></div><div class="meter"><span style="width:${data.levelPct}%"></span></div><small class="muted">${500 - (data.profile.points % 500)} pts to level ${data.level + 1}</small></div>
    </div>
    <div class="grid g2" style="margin-top:20px"><div class="card panel live"><div class="ph"><h3><i class="livedot"></i> Live bandwidth</h3><small id="lvPing">— ms</small></div><div class="livenums"><div><small>Download</small><b id="lvDown">0</b><em>Mbps</em></div><div><small>Upload</small><b id="lvUp">0</b><em>Mbps</em></div><div><small>Devices</small><b>${data.summary.devicesOnline}</b><em>online</em></div></div><canvas id="lvCanvas" height="150"></canvas></div>
      <div class="card panel"><div class="ph"><h3>Coming up</h3><small>Your calendar</small></div><div class="timeline2">${data.upcoming.map((e) => `<div class="tl2 ${e.kind}"><i>${e.icon}</i><span><b>${esc(e.title)}</b><small>${dfmt(e.at)} · ${inDays(e.at)}</small></span></div>`).join("")}</div></div></div>
    <div class="grid g2" style="margin-top:20px"><div class="card panel"><div class="ph"><h3>Daily usage · last 30 days</h3><small>GB per day</small></div><div class="chartbox"><canvas id="ovDaily"></canvas></div></div>
      <div class="card panel"><div class="ph"><h3>Where your data goes</h3><small>This month</small></div><div class="chartbox"><canvas id="ovCat"></canvas></div></div></div>
    <div class="grid g2" style="margin-top:20px"><div class="card panel"><div class="ph"><h3>Speed tests</h3><small>Download vs upload (Mbps)</small></div><div class="chartbox"><canvas id="ovSpeed"></canvas></div></div>
      <div class="card panel"><div class="ph"><h3>Connection quality</h3><small>Based on your recent tests</small></div><div class="chartbox"><canvas id="ovQuality"></canvas></div></div></div>
    <div class="grid g2" style="margin-top:20px"><div class="card panel"><div class="ph"><h3>Smart insights</h3><small>Just for you</small></div><ul class="insights">${data.insights.map((i) => `<li>💡 ${esc(i)}</li>`).join("")}</ul></div>
      <div class="card panel"><div class="ph"><h3>Recent activity</h3><button class="tag" data-act="bell" style="background:none;border:0">View all ↗</button></div><div class="feed">${data.notifications
        .slice(0, 4)
        .map(
          (x) =>
            `<div class="fi"><i>${NI[x.type] || "•"}</i><span><b>${esc(x.title)}</b><small>${esc(x.text)}</small></span><em>${ago(x.at)}</em></div>`,
        )
        .join("")}</div></div></div>
    <div class="ph" style="margin:34px 0 14px"><h3>Offers picked for you</h3><button class="tag" data-tab-go="offers" style="background:none;border:0">See all ↗</button></div>
    <div class="grid g3">${top.map(offerCard).join("") || '<p class="muted">You\'ve redeemed every available offer — new ones are coming soon!</p>'}</div>
    <div class="grid g2" style="margin-top:34px"><div class="card vspot" data-act="play" data-i="0"><div class="vposter"><img src="video/welcome.jpg" alt="" /><b>▶</b></div><div class="vcap"><span class="tag">VIDEO · 0:12</span><h3>Welcome to Hussain</h3><p>Watch a quick tour of your network.</p></div></div>
      <div class="card vspot" data-act="play" data-i="1"><div class="vposter"><img src="video/router-setup.jpg" alt="" /><b>▶</b></div><div class="vcap"><span class="tag">HOW-TO · 0:16</span><h3>Set up your router in 4 steps</h3><p>Get online in minutes.</p></div></div></div>`;
  };
  R.overview.after = () => {
    const u = data.usage,
      q = quality();
    mk("ovDaily", {
      type: "line",
      data: {
        labels: u.daily.map((d) => d.date.slice(5)),
        datasets: [
          {
            label: "GB",
            data: u.daily.map((d) => d.gb),
            borderColor: PAL[0],
            backgroundColor: SadamTheme.a + "22",
            fill: true,
            tension: 0.4,
            pointRadius: 0,
          },
        ],
      },
      options: { plugins: { legend: { display: false } } },
    });
    mk("ovCat", {
      type: "doughnut",
      data: {
        labels: u.byCat.map((c) => c.label),
        datasets: [
          {
            data: u.byCat.map((c) => c.gb),
            backgroundColor: PAL,
            borderWidth: 0,
            hoverOffset: 8,
          },
        ],
      },
      options: {
        cutout: "64%",
        plugins: {
          legend: { position: "bottom", labels: { color: "#c7d4e7" } },
        },
      },
    });
    mk("ovSpeed", {
      type: "line",
      data: {
        labels: data.speed.map((s) => s.label),
        datasets: [
          {
            label: "Download",
            data: data.speed.map((s) => s.down),
            borderColor: PAL[1],
            backgroundColor: SadamTheme.b + "22",
            fill: true,
            tension: 0.35,
          },
          {
            label: "Upload",
            data: data.speed.map((s) => s.up),
            borderColor: PAL[2],
            tension: 0.35,
          },
        ],
      },
    });
    mk("ovQuality", {
      type: "radar",
      data: {
        labels: q.map((x) => x[0]),
        datasets: [
          {
            label: "Quality",
            data: q.map((x) => x[1]),
            borderColor: PAL[0],
            backgroundColor: SadamTheme.a + "33",
            pointBackgroundColor: PAL[0],
          },
        ],
      },
      options: {
        scales: {
          r: {
            min: 40,
            max: 100,
            grid: { color: "#ffffff18" },
            angleLines: { color: "#ffffff18" },
            pointLabels: { color: "#c7d4e7" },
            ticks: { display: false },
          },
        },
        plugins: { legend: { display: false } },
      },
    });
    typeText($("#typed"));
    startLive();
  };
  function quality() {
    const sp = data.speed,
      avg = sp.reduce((s, x) => s + x.down, 0) / sp.length,
      ping = sp.reduce((s, x) => s + x.ping, 0) / sp.length;
    return [
      ["Speed", Math.min(100, Math.round((avg / data.plan.nominal) * 100))],
      ["Latency", Math.max(40, Math.round(100 - ping * 2))],
      ["Reliability", 97],
      ["Coverage", 90],
      ["Support", data.tickets.some((t) => t.status === "Open") ? 82 : 92],
      [
        "Security",
        data.addons.find((a) => a.id === "ad-security").on ? 96 : 72,
      ],
    ];
  }

  function offerCard(o) {
    const dl = daysLeft(o.expires);
    return `<article class="card ocard"><div class="ph"><span class="obadge">${esc(o.badge)}</span>${img(o.img, o.id.length)}</div><div class="content"><span class="tag">${esc(o.tag)}</span><h3>${esc(o.title)}</h3><p>${esc(o.desc)}</p>
      <div class="ofoot"><span class="left ${dl <= 7 ? "urgent" : ""}">⏳ ${dl} day${dl === 1 ? "" : "s"} left</span>${o.redeemed ? `<button class="btn sm secondary" data-act="code" data-id="${o.id}">✓ Redeemed · ${esc(o.code)}</button>` : `<button class="btn sm" data-act="redeem" data-id="${o.id}">Redeem</button>`}</div></div></article>`;
  }

  R.usage = () => {
    const u = data.usage,
      dom = new Date().getDate(),
      dim = new Date(
        new Date().getFullYear(),
        new Date().getMonth() + 1,
        0,
      ).getDate(),
      proj = Math.round((u.used / dom) * dim * 10) / 10,
      pct = u.cap ? Math.round((u.used / u.cap) * 100) : null;
    const dayN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const tot = u.devices.reduce((s, d) => s + d.gb, 0) || 1;
    return `
    <div class="grid g2"><div class="card panel glowborder"><div class="ph"><h3>This month</h3><small>${new Date().toLocaleDateString("en", { month: "long", year: "numeric" })}</small></div>
      <div class="bignum">${gb(u.used)}</div><div class="meter big"><span style="width:${pct ?? 25}%"></span></div>
      <p class="muted" style="margin:6px 0 0">${u.cap ? `${pct}% of your ${gb(u.cap)} allowance used` : "Unlimited plan — fair use applies"} · projected <b style="color:${u.cap && proj > u.cap ? "var(--c)" : "var(--a)"}">${gb(proj)}</b> by month end</p>
      ${u.cap && proj > u.cap ? '<p class="warn">⚠ At this pace you\'ll pass your allowance. Consider a bigger plan or the Mesh/5G backup add-ons.</p>' : ""}
      <div class="range" style="margin-top:16px"><label>Alert me at <b id="alertV">${data.settings.usageAlert}%</b> of my allowance</label><input type="range" id="alertR" min="50" max="100" step="5" value="${data.settings.usageAlert}" /></div></div>
      <div class="card panel"><div class="ph"><h3>Monthly history</h3><small>Download + upload (GB)</small></div><div class="chartbox"><canvas id="usMonthly"></canvas></div></div></div>
    <div class="card panel goalcard" style="margin-top:20px"><div class="ph"><h3>🎯 Monthly data goal</h3><small>Stay on target</small></div><div class="goalrow"><div class="rbox" data-off="${data.goal.gb ? 327 * (1 - data.goal.pct / 100) : 327}"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="52"/><circle class="fg" cx="60" cy="60" r="52"/></svg><b>${data.goal.gb ? data.goal.pct + "%" : "—"}</b></div>
      <div><p style="margin:0 0 6px">${data.goal.gb ? `You've used <b>${gb(u.used)}</b> of your <b>${data.goal.gb} GB</b> goal.` : "Set a personal data goal and we'll track it for you."}</p><div class="range" style="margin:8px 0"><label>Goal <b id="goalV">${data.goal.gb || Math.max(50, Math.round(u.used * 1.3))} GB</b></label><input type="range" id="goalR" min="10" max="${u.cap || Math.max(2000, Math.round(u.used * 3))}" step="5" value="${data.goal.gb || Math.max(50, Math.round(u.used * 1.3))}" aria-label="Monthly data goal" /></div>
      <div class="actions" style="margin:0"><button class="btn sm" data-act="goal">Save goal</button>${data.goal.gb ? '<button class="btn sm secondary" data-act="goalOff">Remove</button>' : ""}</div></div></div></div>
    <div class="card panel" style="margin-top:20px"><div class="ph"><h3>When you use the internet</h3><small>Busiest hour: <b style="color:var(--a)">${u.peakHour % 12 || 12}${u.peakHour < 12 ? " AM" : " PM"}</b></small></div>
      <div class="heatwrap"><div class="heat"><span></span>${Array.from({ length: 24 }, (_, h) => `<em>${h % 3 === 0 ? h : ""}</em>`).join("")}${u.hourly.map((row, d) => `<b>${dayN[d]}</b>` + row.map((v, h) => `<i style="background:rgba(${SadamTheme.rgbs("a")},${(0.07 + (v / 100) * 0.9).toFixed(2)})" title="${dayN[d]} ${h}:00 — intensity ${v}"></i>`).join("")).join("")}</div></div>
      <div class="legend"><small>Low</small><span class="lg"></span><small>High</small></div></div>
    <div class="grid g2" style="margin-top:20px"><div class="card panel"><div class="ph"><h3>By activity</h3><small>GB this month</small></div>${u.byCat.map((c, i) => `<div class="barrow"><span>${esc(c.label)}</span><div class="progress"><span style="width:${(c.gb / u.used) * 100}%;background:${PAL[i]}"></span></div><b>${c.gb} GB</b></div>`).join("")}</div>
      <div class="card panel"><div class="ph"><h3>Top devices</h3><small>Share of data</small></div>${[
        ...u.devices,
      ]
        .sort((a, b) => b.gb - a.gb)
        .slice(0, 5)
        .map(
          (d, i) =>
            `<div class="barrow"><span>${ICON[d.type] || "•"} ${esc(d.name)}</span><div class="progress"><span style="width:${(d.gb / tot) * 100}%;background:${PAL[i]}"></span></div><b>${d.gb} GB</b></div>`,
        )
        .join("")}</div></div>`;
  };
  R.usage.after = () => {
    const u = data.usage;
    mk("usMonthly", {
      type: "bar",
      data: {
        labels: u.monthly.map((m) => m.label),
        datasets: [
          {
            label: "Download",
            data: u.monthly.map((m) => m.down),
            backgroundColor: PAL[0] + "cc",
            borderRadius: 8,
          },
          {
            label: "Upload",
            data: u.monthly.map((m) => m.up),
            backgroundColor: PAL[1] + "cc",
            borderRadius: 8,
          },
        ],
      },
      options: {
        scales: {
          x: { stacked: true, grid: { display: false } },
          y: { stacked: true },
        },
      },
    });
    const gr = $("#goalR");
    if (gr) gr.oninput = () => ($("#goalV").textContent = gr.value + " GB");
    const r = $("#alertR");
    if (r) {
      r.oninput = () => ($("#alertV").textContent = r.value + "%");
      r.onchange = () => run("updateSettings", { usageAlert: +r.value });
    }
  };

  R.plan = () => {
    const p = data.plan,
      cat = planCat || p.cat,
      names = {
        fiber: "Home fiber",
        mobile: "5G mobile",
        business: "Business",
      };
    return `
    <div class="card panel glowborder"><div class="split" style="gap:30px;align-items:start"><div><span class="pill">${esc(p.tag)} · CURRENT PLAN</span><h2 style="margin:10px 0 4px">${esc(p.name)}</h2><p style="margin:0">${esc(p.speed)} · ${names[p.cat]}</p>
      <div class="price" style="margin:12px 0">${money(data.billing.monthlyTotal)}<small>/month incl. add-ons</small></div><p class="muted" style="margin:0">Status: <b style="color:var(--a)">${p.status}</b> · ${esc(p.renewal)} · Member since ${dfmt(data.profile.memberSince)}</p></div>
      <ul class="dl">${p.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></div></div>
    <div class="ph" style="margin:30px 0 12px"><h3>Change plan</h3><div class="chips">${Object.keys(
      data.plans,
    )
      .map(
        (c) =>
          `<button class="chip ${c === cat ? "on" : ""}" data-pcat="${c}">${names[c]}</button>`,
      )
      .join("")}</div></div>
    <div class="grid g3">${data.plans[cat]
      .map((x) => {
        const cur = x.id === p.id,
          diff = x.monthly - data.plan.monthly;
        return `<article class="card ${x.featured ? "featured" : ""}"><span class="pill">${x.tag}</span><h3>${x.name}</h3><p>${x.speed}</p><div class="price" style="font-size:2.4rem;margin:10px 0">${money(x.monthly)}<small>/mo</small></div><ul class="features">${x.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>${cur ? '<button class="btn secondary" disabled style="width:100%;justify-content:center">✓ Current plan</button>' : `<button class="btn ${diff > 0 ? "" : "secondary"}" data-act="plan" data-id="${x.id}" style="width:100%;justify-content:center">${diff > 0 ? "Upgrade" : "Switch"} · ${diff >= 0 ? "+" : "−"}${money(Math.abs(diff))}/mo</button>`}</article>`;
      })
      .join("")}</div>
    <div class="ph" style="margin:30px 0 12px"><h3>Add-ons</h3><small>Billed monthly, cancel anytime</small></div>
    <div class="grid g3">${data.addons.map((a) => `<div class="card addon ${a.on ? "on" : ""}"><div><h3>${esc(a.name)}</h3><p style="margin:0">${esc(a.desc)}</p><b style="color:var(--a)">${money(a.price)}/mo</b></div><button class="sw ${a.on ? "on" : ""}" data-act="addon" data-id="${a.id}" role="switch" aria-checked="${a.on}" aria-label="${esc(a.name)}"></button></div>`).join("")}</div>`;
  };

  R.billing = () => {
    const b = data.billing;
    return `
    <div class="grid g2"><div class="card panel ${b.balance > 0 ? "glowborder" : ""}"><div class="ph"><h3>${b.balance > 0 ? "Amount due" : "Account status"}</h3><span class="st ${b.balance > 0 ? "warn" : "ok"}">${b.balance > 0 ? "Payment due" : "All paid"}</span></div>
      <div class="bignum">${money(b.balance > 0 ? b.balance : 0)}</div><p class="muted">${b.balance > 0 ? "Due " + dfmt(b.dueDate) : "Next bill " + money(b.monthlyTotal) + " on " + dfmt(b.dueDate)}${b.credits ? ` · credit ${money(b.credits)} applied` : ""}</p>
      <div class="actions" style="margin-top:12px">${b.balance > 0 ? `<button class="btn" data-act="pay">Pay ${money(b.balance)} now</button>` : ""}<button class="btn secondary" data-act="export">⬇ Download my data</button></div>
      <div class="rowsw"><div><b>Autopay</b><small class="muted">Pay automatically on the due date</small></div><button class="sw ${b.autopay ? "on" : ""}" data-act="autopay" role="switch" aria-checked="${b.autopay}" aria-label="Autopay"></button></div></div>
      <div class="card panel"><div class="ph"><h3>Billing history</h3><small>Last 6 months</small></div><div class="chartbox"><canvas id="blHist"></canvas></div></div></div>
    <div class="grid g2" style="margin-top:20px"><div class="card panel"><div class="ph"><h3>Payment method</h3></div><div class="paycard"><span>VISA</span><b>•••• •••• •••• ${b.card.last4}</b><small>Expires 09/29 · ${esc(data.profile.name)}</small></div><p class="muted" style="font-size:.8rem;margin:10px 0 0">Demo card — no real payment data is stored.</p></div>
      <div class="card panel"><div class="ph"><h3>Need help with a bill?</h3></div><p>Questions about a charge? Hussain can explain it, or you can open a billing ticket.</p><div class="actions"><button class="btn secondary" data-assistant="Billing question">Ask Hussain ✦</button><button class="btn secondary" data-act="newticket" data-cat="Billing">Open ticket</button></div></div></div>
    <div class="card panel" style="margin-top:20px"><div class="ph"><h3>Invoices</h3></div><div class="table-wrap"><table class="tbl"><thead><tr><th>Invoice</th><th>Date</th><th>Plan</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>${b.invoices.map((i) => `<tr><td>${i.id}</td><td>${dfmt(i.date)}</td><td>${esc(i.plan)}</td><td>${money(i.amount)}</td><td><span class="st ${i.status === "Paid" ? "ok" : "warn"}">${i.status}</span></td><td><button class="btn sm secondary" data-act="invoice" data-id="${i.id}">⬇ Download</button></td></tr>`).join("")}</tbody></table></div></div>`;
  };
  R.billing.after = () => {
    const inv = [...data.billing.invoices].reverse();
    mk("blHist", {
      type: "bar",
      data: {
        labels: inv.map((i) =>
          new Date(i.date).toLocaleDateString("en", { month: "short" }),
        ),
        datasets: [
          {
            label: "Amount ($)",
            data: inv.map((i) => i.amount),
            backgroundColor: inv.map((i) =>
              i.status === "Paid" ? PAL[0] + "cc" : PAL[2] + "cc",
            ),
            borderRadius: 10,
          },
        ],
      },
      options: { plugins: { legend: { display: false } } },
    });
  };

  R.offers = () => {
    const p = data.profile,
      nxt = p.nextTierAt,
      near = [...data.offers]
        .filter((o) => !o.redeemed)
        .sort((a, b) => new Date(a.expires) - new Date(b.expires))[0],
      r = data.referral;
    return `
    <div class="dbanner"><div><span class="pill">★ MADE FOR YOU</span><h2>${data.offers.filter((o) => !o.redeemed).length} offers waiting</h2><p>${near ? `Hurry — “${esc(near.title)}” ends in <b style="color:var(--c)">${daysLeft(near.expires)} days</b>.` : "You've redeemed everything — check back soon!"}</p></div><div class="banner-art" aria-hidden="true"><i></i><i></i><i></i><b>★</b></div></div>
    <div class="grid g3" style="margin-top:20px">${data.offers.map(offerCard).join("")}</div>
    <div class="grid g2" style="margin-top:30px"><div class="card panel glowborder"><div class="ph"><h3>Hussain Rewards</h3><span class="st ok">${p.tier}</span></div><div class="bignum">${p.points.toLocaleString()} <small style="font-size:1rem;color:var(--muted)">points</small></div>
      <div class="meter big"><span style="width:${nxt ? Math.min(100, (p.points / nxt) * 100) : 100}%"></span></div><p class="muted">${nxt ? nxt - p.points + " points to " + (p.tier === "Silver" ? "Gold" : "Platinum") : "You're at the top tier — thank you! 🎉"}</p>
      <div class="rewards">${data.rewards.map((w) => `<div class="rw"><i>${w.icon}</i><span><b>${esc(w.title)}</b><small>${w.cost} pts</small></span><button class="btn sm ${w.affordable ? "" : "secondary"}" data-act="reward" data-id="${w.id}" ${w.affordable ? "" : "disabled"}>Claim</button></div>`).join("")}</div></div>
      <div class="card panel"><div class="ph"><h3>Refer a friend</h3><small>You both get $10</small></div><div class="refbox"><span>${r.code}</span><button type="button" data-act="copy" data-v="${r.code}">Copy</button></div>
      <div class="grid g2" style="margin:14px 0"><div class="card" style="padding:16px;text-align:center"><div class="stat gradient" style="font-size:2rem">${r.invited}</div><small class="muted">Friends invited</small></div><div class="card" style="padding:16px;text-align:center"><div class="stat gradient" style="font-size:2rem">${money(r.earned)}</div><small class="muted">Credit earned</small></div></div>
      <form data-form="invite" class="checker"><input type="email" name="email" placeholder="friend@example.com" required aria-label="Friend's email" /><button class="btn" type="submit">Invite</button></form></div></div>`;
  };

  R.rewards = () => {
    const c = data.checkin,
      sp = data.spin,
      ach = data.achievements,
      un = ach.filter((a) => a.unlocked).length,
      p = data.profile;
    return `
    <div class="grid g2"><div class="card panel glowborder wheelcard"><div class="ph"><h3>🎡 Daily lucky wheel</h3><span class="st ${sp.available ? "ok" : "warn"}">${sp.available ? "Spin ready" : "Come back tomorrow"}</span></div>
      <div class="wheelwrap"><canvas id="wheel" width="360" height="360" aria-label="Lucky wheel"></canvas><div class="wpointer"></div></div>
      <button class="btn" id="spinBtn" data-act="spin" ${sp.available ? "" : "disabled"} style="width:100%;justify-content:center;margin-top:14px">${sp.available ? "🎡 Spin the wheel" : "Already spun today"}</button>
      <small class="muted" style="display:block;text-align:center;margin-top:8px">${sp.count} spin${sp.count === 1 ? "" : "s"} so far · win points, bonus data or bill credit</small></div>
      <div class="card panel"><div class="ph"><h3>🔥 Daily check-in</h3><span class="st ${c.done ? "ok" : "warn"}">${c.streak}-day streak</span></div>
        <div class="streak">${c.days.map((d, i) => `<div class="sd ${d.done ? "done" : ""} ${d.today ? "today" : ""}" style="--i:${i}"><i>${d.done ? "🔥" : "○"}</i><small>${d.label}</small></div>`).join("")}</div>
        <button class="btn" data-act="checkin" ${c.done ? "disabled" : ""} style="width:100%;justify-content:center">${c.done ? "✓ Checked in today" : "Check in · +" + c.reward + " pts"}</button>
        <p class="muted" style="font-size:.82rem;margin:8px 0 0">Keep your streak going — every consecutive day pays more (up to +55).</p>
        <div class="lvl"><div class="rbox sm" data-off="${157 * (1 - data.levelPct / 100)}"><svg viewBox="0 0 60 60"><circle class="bg" cx="30" cy="30" r="25"/><circle class="fg" cx="30" cy="30" r="25" style="stroke-dasharray:157"/></svg><b>${data.level}</b></div><div style="flex:1"><b>Level ${data.level} · ${p.points.toLocaleString()} points</b><small class="muted" style="display:block">${500 - (p.points % 500)} points to level ${data.level + 1}</small><div class="meter"><span style="width:${data.levelPct}%"></span></div></div></div></div></div>
    <div class="ph" style="margin:30px 0 12px"><h3>🏆 Achievements</h3><small>${un} of ${ach.length} unlocked</small></div>
    <div class="grid g4">${ach.map((a) => `<div class="card badge ${a.unlocked ? "on" : ""}"><div class="bi">${a.icon}</div><b>${esc(a.title)}</b><small class="muted">${esc(a.desc)}</small>${a.unlocked ? '<span class="st ok">Unlocked</span>' : '<span class="st">🔒 Locked</span>'}</div>`).join("")}</div>
    <div class="card panel" style="margin-top:24px"><div class="ph"><h3>Spend your points</h3><button class="tag" data-tab-go="offers" style="background:none;border:0">Rewards store ↗</button></div><p style="margin:0">Use points on bonus data, bill credit, gift cards and router upgrades in <b>Offers & rewards</b>.</p></div>`;
  };
  R.rewards.after = () => drawWheel(wheelRot);

  R.media = () => {
    const v = VIDEOS[vid];
    return `
    <div class="grid" style="grid-template-columns:1.6fr 1fr;gap:20px" id="vgrid"><div class="card panel" style="padding:18px"><div class="vplayer"><video id="vp" controls preload="metadata" poster="video/${v.id}.jpg" playsinline><source src="video/${v.id}.webm" type="video/webm"><source src="video/${v.id}.mp4" type="video/mp4"></video></div>
      <div style="margin-top:12px"><span class="tag">${esc(v.cat).toUpperCase()} · ${v.len}</span><h3 style="margin:4px 0">${esc(v.title)}</h3><p style="margin:0">${esc(v.desc)}</p></div></div>
      <div class="card panel plist" style="padding:14px"><div class="ph" style="padding:4px 6px"><h3>Playlist</h3><small>${VIDEOS.length} videos</small></div>${VIDEOS.map((x, i) => `<button class="pli ${i === vid ? "on" : ""}" data-act="vid" data-i="${i}"><span class="th"><img src="video/${x.id}.jpg" alt="" /><b>▶</b></span><span><b>${esc(x.title)}</b><small>${x.cat} · ${x.len}</small></span></button>`).join("")}</div></div>
    <div class="ph" style="margin:34px 0 14px"><h3>Tips & guides</h3><small>Click an image to enlarge</small></div>
    <div class="grid g3">${TIPS.map((t, i) => `<article class="card imgcard tipcard" data-act="tip" data-i="${i}" tabindex="0"><div class="ph">${img(t[0], i)}</div><div class="content"><span class="tag">TIP ${i + 1}</span><h3>${esc(t[1])}</h3><p>${esc(t[2])}</p></div></article>`).join("")}</div>
    <div class="ph" style="margin:34px 0 14px"><h3>From the Hussain journal</h3><a class="tag" href="journal.html">All articles ↗</a></div>
    <div class="grid g3">${[
      [
        "article-5g",
        "earth",
        "NETWORKS",
        "How 5G is changing digital experiences",
      ],
      [
        "article-resilient",
        "serverroom",
        "BUSINESS",
        "Why resilient networks matter",
      ],
      [
        "article-smart-cities",
        "city",
        "INNOVATION",
        "The next era of smart cities",
      ],
    ]
      .map(
        (a, i) =>
          `<a class="card imgcard" href="${a[0]}.html"><div class="ph">${img(a[1], i + 3)}</div><div class="content"><span class="tag">${a[2]}</span><h3>${a[3]}</h3><span class="tag">Read ↗</span></div></a>`,
      )
      .join("")}</div>`;
  };
  R.media.after = () => {
    $$(".pli").length;
  };

  R.devices = () => {
    const u = data.usage,
      w = data.wifi,
      bd = data.bedtime,
      sec = data.security;
    return `
    <div class="grid g2"><div class="card panel glowborder"><div class="ph"><h3>Your router</h3><span class="st ok">Online</span></div><div class="routerviz"><div class="rv"><i></i><i></i><i></i><i></i></div><div class="bars"><s></s><s></s><s></s><s></s><s></s></div></div>
      <p class="muted" style="margin:8px 0 0">Wi-Fi 6E · 192.168.1.1 · Signal excellent · Uptime 21 days</p></div>
      <div class="card panel"><div class="ph"><h3>Wi-Fi settings</h3></div><form data-form="wifi"><div class="field">Network name<input name="ssid" value="${esc(w.ssid)}" required minlength="3" maxlength="32" /></div>
      <div class="rowsw" style="border:0;padding:6px 0"><div><b>Guest network</b><small class="muted">Separate network for visitors</small></div><button type="button" class="sw ${w.guest ? "on" : ""}" id="guestSw" role="switch" aria-checked="${w.guest}" aria-label="Guest network"></button></div>
      <button class="btn" type="submit" style="margin-top:12px">Save Wi-Fi settings</button></form></div></div>
    <div class="ph" style="margin:30px 0 12px"><h3>Control center</h3><small>One-tap network tools</small></div>
    <div class="grid g3"><div class="card ctl"><div class="ci">⚡</div><h3>Boost mode</h3><p>30 minutes of priority routing for gaming and calls.</p>${data.boost.active ? `<div class="timer" id="boostT" data-until="${data.boost.until}">--:--</div><small class="muted">Boost is active</small>` : '<button class="btn sm" data-act="boost">Activate boost</button>'}</div>
      <div class="card ctl"><div class="ci">↺</div><h3>Restart router</h3><p>Fix most connection hiccups remotely in under a minute.</p><button class="btn sm secondary" data-act="reboot">Restart now</button></div>
      <div class="card ctl"><div class="ci">🌙</div><h3>Bedtime mode</h3><p>Pause the Wi-Fi at night.</p><div class="rowsw" style="border:0;padding:4px 0"><div class="timesel"><input type="time" id="bedFrom" value="${bd.from}" aria-label="From" /><span>→</span><input type="time" id="bedTo" value="${bd.to}" aria-label="To" /></div><button class="sw ${bd.on ? "on" : ""}" data-act="bedtime" role="switch" aria-checked="${bd.on}" aria-label="Bedtime mode"></button></div></div></div>
    <div class="grid g2" style="margin-top:20px"><div class="card panel"><div class="ph"><h3>🛡️ Security score</h3><span class="st ${sec.score >= 70 ? "ok" : "warn"}">${sec.score >= 85 ? "Excellent" : sec.score >= 70 ? "Good" : "Needs attention"}</span></div>
      <div class="secrow"><div class="rbox big" data-off="${327 * (1 - sec.score / 100)}"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="52"/><circle class="fg" cx="60" cy="60" r="52"/></svg><b>${cu(sec.score)}</b></div>
      <ul class="seclist">${sec.items.map((i) => `<li class="${i.done ? "ok" : ""}"><i>${i.done ? "✓" : "○"}</i><span><b>${esc(i.label)}</b><small>${i.done ? "Done" : esc(i.hint)}</small></span><em>+${i.pts}</em></li>`).join("")}</ul></div></div>
      <div class="card panel"><div class="ph"><h3>Data by device</h3><small>GB this month</small></div><div class="chartbox"><canvas id="dvBar"></canvas></div></div></div>
    <div class="ph" style="margin:30px 0 12px"><h3>Connected devices</h3><small>${data.summary.devicesOnline} online · ${u.devices.length} total</small></div>
    <div class="grid g4">${u.devices.map((d) => `<div class="card dev ${d.online ? "" : "off"}"><div class="di">${ICON[d.type] || "•"}</div><b>${esc(d.name)}</b><small class="muted">${d.paused ? "Paused" : d.online ? "Online" : "Offline"} · ${d.ip}</small><div class="progress" style="margin:10px 0 4px"><span style="width:${Math.min(100, (d.gb / Math.max(...u.devices.map((x) => x.gb))) * 100)}%"></span></div><small>${d.gb} GB this month</small><button class="btn sm ${d.paused ? "" : "secondary"}" data-act="device" data-id="${d.id}" style="margin-top:10px;width:100%;justify-content:center">${d.paused ? "▶ Resume" : "⏸ Pause"}</button></div>`).join("")}</div>`;
  };
  R.devices.after = () => {
    const u = data.usage;
    mk("dvBar", {
      type: "bar",
      data: {
        labels: u.devices.map((d) => d.name),
        datasets: [
          {
            label: "GB",
            data: u.devices.map((d) => d.gb),
            backgroundColor: u.devices.map(
              (_, i) => PAL[i % PAL.length] + "cc",
            ),
            borderRadius: 8,
          },
        ],
      },
      options: { plugins: { legend: { display: false } } },
    });
    const bf = $("#bedFrom"),
      bt = $("#bedTo");
    [bf, bt].forEach(
      (i) =>
        i &&
        (i.onchange = () =>
          run(
            "setBedtime",
            { on: data.bedtime.on, from: bf.value, to: bt.value },
            { quiet: true },
          )),
    );
    const g = $("#guestSw");
    if (g)
      g.onclick = () => {
        g.classList.toggle("on");
        g.setAttribute("aria-checked", g.classList.contains("on"));
      };
  };

  R.support = () => `
    <div class="grid g4"><button class="card hub" data-assistant><div class="icon">✦</div><div><h3>Chat with Hussain</h3><p>Instant AI answers</p></div></button><button class="card hub" data-modal="callback"><div class="icon">☎</div><div><h3>Callback</h3><p>We'll call you</p></div></button><button class="card hub" data-modal="track"><div class="icon">⌕</div><div><h3>Track order</h3><p>Check status</p></div></button><a class="card hub" href="network.html"><div class="icon">∿</div><div><h3>Network status</h3><p>Live health</p></div></a></div>
    <div class="ph" style="margin:30px 0 12px"><h3>Your tickets</h3><button class="btn sm" data-act="newticket">＋ New ticket</button></div>
    <div class="card panel" style="padding:8px">${data.tickets.map((t) => `<button class="tkrow" data-act="ticket" data-id="${t.id}"><span><b>${esc(t.subject)}</b><small class="muted">${t.id} · ${t.cat} · updated ${ago(t.updated)}</small></span><span class="st ${t.status === "Open" ? "warn" : "ok"}">${t.status}</span></button>`).join("")}</div>
    <div class="ph" style="margin:30px 0 12px"><h3>Quick answers</h3><a class="tag" href="support.html#faq">Help center ↗</a></div>
    <div class="card panel">${D.SUPPORT_FAQ.slice(0, 5)
      .map(
        (f) =>
          `<div class="faq"><button aria-expanded="false">${esc(f[1])} <span>+</span></button><p>${esc(f[2])}</p></div>`,
      )
      .join("")}</div>`;

  R.settings = () => {
    const s = data.settings,
      p = data.profile,
      cur = SadamTheme.current(),
      calm = document.documentElement.classList.contains("calm");
    return `
    <div class="grid g2"><div class="card panel"><div class="ph"><h3>Profile</h3></div><form data-form="profile"><div class="field">Full name<input name="name" value="${esc(p.name)}" required minlength="2" maxlength="60" /></div><div class="field">Email<input value="${esc(p.email)}" disabled /></div>
      <div class="field">Phone<input name="phone" value="${esc(p.phone)}" placeholder="0708405090" /></div><div class="field">Address<input name="address" value="${esc(p.address)}" placeholder="Street, city" maxlength="200" /></div><button class="btn" type="submit">Save profile</button></form></div>
      <div class="card panel"><div class="ph"><h3>Notifications</h3></div>${[
        ["emailAlerts", "Email alerts", "Bills, outages and usage alerts"],
        ["smsAlerts", "SMS alerts", "Urgent service messages"],
        ["marketing", "Offers & news", "Occasional promotions"],
      ]
        .map(
          ([k, t, d]) =>
            `<div class="rowsw"><div><b>${t}</b><small class="muted">${d}</small></div><button class="sw ${s[k] ? "on" : ""}" data-act="setting" data-k="${k}" role="switch" aria-checked="${s[k]}" aria-label="${t}"></button></div>`,
        )
        .join("")}</div></div>
    <div class="grid g2" style="margin-top:20px"><div class="card panel"><div class="ph"><h3>🎨 Appearance</h3><small>Make it yours</small></div><div class="themes">${Object.entries(
      SadamTheme.themes,
    )
      .map(
        ([k, v]) =>
          `<button class="themebtn ${k === cur ? "on" : ""}" data-theme="${k}"><i style="background:linear-gradient(135deg,${v.sw[0]},${v.sw[1]})"></i><span>${v.label}</span></button>`,
      )
      .join("")}</div>
      <div class="rowsw"><div><b>Calm mode</b><small class="muted">Turn off background animation</small></div><button class="sw ${calm ? "on" : ""}" data-act="calm" role="switch" aria-checked="${calm}" aria-label="Calm mode"></button></div>
      <div class="rowsw"><div><b>Install the Hussain app</b><small class="muted">Add it to your home screen or desktop</small></div><button class="btn sm secondary" data-act="install">Install</button></div></div>
      <div class="card panel"><div class="ph"><h3>Security</h3></div><form data-form="password"><div class="field">Current password<input type="password" name="current" required autocomplete="current-password" /></div><div class="field">New password<input type="password" name="next" required minlength="8" autocomplete="new-password" /></div><button class="btn" type="submit">Change password</button></form>
      <div class="rowsw"><div><b>Sign out everywhere</b><small class="muted">End all active sessions</small></div><button class="btn sm secondary" data-act="signoutall">Sign out all</button></div></div></div>
    <div class="card panel danger" style="margin-top:20px"><div class="ph"><h3>Your data</h3></div><p>Download everything we hold about your account, or delete your account permanently.</p><div class="actions"><button class="btn secondary" data-act="export">⬇ Download my data</button><button class="btn secondary" data-act="delete" style="border-color:#ff5d73;color:#ff8a8a">Delete account</button></div></div>`;
  };

  /* ---------- effects & helpers ---------- */
  let liveT = null,
    wheelRot = 0,
    timerT = null,
    spinning = false;
  function typeText(el) {
    if (!el) return;
    const t = el.dataset.text;
    el.textContent = "";
    let i = 0;
    (function k() {
      el.textContent = t.slice(0, ++i);
      if (i < t.length) setTimeout(k, 38);
      else {
        const c = el.parentElement.querySelector(".caret");
        c && setTimeout(() => c.remove(), 1200);
      }
    })();
  }
  function animateCounts(scope) {
    $$(".cu", scope).forEach((el) => {
      const v = parseFloat(el.dataset.v),
        dec = +el.dataset.dec,
        pre = el.dataset.pre || "",
        suf = el.dataset.suf || "",
        t0 = performance.now();
      const fmt = (x) =>
        pre + (dec ? x.toFixed(dec) : Math.round(x).toLocaleString()) + suf;
      (function k(t) {
        const p = Math.min((t - t0) / 1300, 1),
          e = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(v * e);
        if (p < 1) requestAnimationFrame(k);
      })(t0);
    });
  }
  function ringsGo(scope) {
    $$(".rbox", scope).forEach((r) => {
      const fg = $(".fg", r);
      if (!fg) return;
      fg.style.strokeDasharray = r.classList.contains("sm") ? 157 : 327;
      fg.style.strokeDashoffset = fg.style.strokeDasharray;
      requestAnimationFrame(() =>
        requestAnimationFrame(
          () => (fg.style.strokeDashoffset = r.dataset.off),
        ),
      );
    });
  }
  function effects(el) {
    $$(".card,.dbanner,.ph", el).forEach((n, i) => {
      n.classList.add("rise");
      n.style.setProperty("--i", Math.min(i, 16));
    });
    animateCounts(el);
    ringsGo(el);
    startTimers();
  }

  /* live bandwidth monitor (simulated) */
  function stopLive() {
    clearInterval(liveT);
    liveT = null;
  }
  function startLive() {
    stopLive();
    const cv = $("#lvCanvas");
    if (!cv) return;
    const ctx = cv.getContext("2d"),
      nom = data.plan.nominal,
      N = 60;
    let dn = Array(N).fill(nom * 0.2),
      up = Array(N).fill(nom * 0.06),
      cur = nom * 0.25;
    const online = data.summary.devicesOnline,
      orb = $("#orbSpeed");
    const draw = () => {
      const W = (cv.width = cv.clientWidth * (devicePixelRatio || 1)),
        H = (cv.height = 150 * (devicePixelRatio || 1)),
        mx = Math.max(...dn, nom * 0.1) * 1.25;
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(255,255,255,.07)";
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(0, (H / 4) * i);
        ctx.lineTo(W, (H / 4) * i);
        ctx.stroke();
      }
      [
        [dn, SadamTheme.a],
        [up, SadamTheme.b],
      ].forEach(([arr, col], k) => {
        const pts = arr.map((v, i) => [
          (i / (N - 1)) * W,
          H - 6 - (v / mx) * (H - 14),
        ]);
        ctx.beginPath();
        pts.forEach((p, i) =>
          i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]),
        );
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.4 * (devicePixelRatio || 1);
        ctx.lineJoin = "round";
        ctx.stroke();
        if (!k) {
          ctx.lineTo(W, H);
          ctx.lineTo(0, H);
          ctx.closePath();
          const g = ctx.createLinearGradient(0, 0, 0, H);
          g.addColorStop(0, col + "55");
          g.addColorStop(1, col + "00");
          ctx.fillStyle = g;
          ctx.fill();
        }
      });
    };
    const step = () => {
      cur += (Math.random() - 0.48) * nom * 0.05 + (online - 5) * 0.2;
      cur = Math.max(
        nom * 0.04,
        Math.min(nom * (data.boost.active ? 0.95 : 0.8), cur),
      );
      dn.push(cur);
      dn.shift();
      up.push(cur * (0.18 + Math.random() * 0.12));
      up.shift();
      $("#lvDown") && ($("#lvDown").textContent = Math.round(cur));
      $("#lvUp") && ($("#lvUp").textContent = Math.round(up[N - 1]));
      $("#lvPing") &&
        ($("#lvPing").textContent = Math.round(6 + Math.random() * 7) + " ms");
      orb && (orb.textContent = Math.round(cur));
      draw();
    };
    for (let i = 0; i < N; i++) step();
    liveT = setInterval(step, 450);
  }

  /* timers (boost countdown) */
  function startTimers() {
    clearInterval(timerT);
    timerT = setInterval(() => {
      const b = $("#boostT");
      if (!b) return;
      const left = Math.round((+b.dataset.until - Date.now()) / 1000);
      if (left <= 0) {
        clearInterval(timerT);
        Auth.dashboard().then((r) => {
          if (r.ok) {
            data = r.data;
            dirty.add("devices");
            renderTab(tab);
          }
        });
        return;
      }
      b.textContent =
        String(Math.floor(left / 60)).padStart(2, "0") +
        ":" +
        String(left % 60).padStart(2, "0");
    }, 1000);
  }

  /* sliding nav pill */
  function movePill() {
    const pill = $(".navpill"),
      on = $(".dnav button.on");
    if (!pill || !on) return;
    pill.style.cssText = `top:${on.offsetTop}px;left:${on.offsetLeft}px;width:${on.offsetWidth}px;height:${on.offsetHeight}px`;
  }

  /* background particles */
  let pRAF = null;
  function particles() {
    const cv = $("#dashParticles");
    if (!cv || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = cv.getContext("2d");
    let W,
      H,
      ps = [];
    const size = () => {
      W = cv.width = innerWidth;
      H = cv.height = innerHeight;
      ps = Array.from(
        { length: Math.min(46, Math.floor((W * H) / 36000)) },
        () => ({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.3,
          vy: (Math.random() - 0.5) * 0.3,
          r: Math.random() * 1.8 + 0.6,
        }),
      );
    };
    size();
    addEventListener("resize", size);
    (function loop() {
      if (
        !document.documentElement.classList.contains("calm") &&
        !document.hidden
      ) {
        ctx.clearRect(0, 0, W, H);
        ps.forEach((p, i) => {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0 || p.x > W) p.vx *= -1;
          if (p.y < 0 || p.y > H) p.vy *= -1;
          ctx.fillStyle = SadamTheme.rgba("a", 0.5);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, 7);
          ctx.fill();
          for (let j = i + 1; j < ps.length; j++) {
            const q = ps[j],
              d = Math.hypot(p.x - q.x, p.y - q.y);
            if (d < 120) {
              ctx.strokeStyle = SadamTheme.rgba("b", 0.14 * (1 - d / 120));
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(q.x, q.y);
              ctx.stroke();
            }
          }
        });
      }
      pRAF = requestAnimationFrame(loop);
    })();
  }

  /* lucky wheel */
  function drawWheel(rot) {
    const cv = $("#wheel");
    if (!cv) return;
    const ctx = cv.getContext("2d"),
      n = data.spin.prizes.length,
      seg = (Math.PI * 2) / n,
      c = 180,
      r = 170;
    ctx.clearRect(0, 0, 360, 360);
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(rot);
    const cols = [SadamTheme.a, SadamTheme.b, SadamTheme.c, SadamTheme.d];
    data.spin.prizes.forEach((label, i) => {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, -Math.PI / 2 + i * seg, -Math.PI / 2 + (i + 1) * seg);
      ctx.closePath();
      ctx.fillStyle = cols[i % 4] + (i % 2 ? "cc" : "ff");
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,.25)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.save();
      ctx.rotate(-Math.PI / 2 + i * seg + seg / 2);
      ctx.textAlign = "right";
      ctx.fillStyle = "#1d0c04";
      ctx.font = "700 15px 'Space Grotesk',sans-serif";
      ctx.fillText(label, r - 14, 5);
      ctx.restore();
    });
    ctx.restore();
    ctx.beginPath();
    ctx.arc(c, c, 30, 0, 7);
    ctx.fillStyle = "#120a22";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = SadamTheme.a;
    ctx.stroke();
    ctx.fillStyle = SadamTheme.a;
    ctx.font = "700 26px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⌁", c, c + 9);
  }
  async function doSpin(btn) {
    if (spinning) return;
    spinning = true;
    btn.disabled = true;
    const r = await Auth.action("spin");
    if (!r.ok) {
      spinning = false;
      btn.disabled = false;
      window.toast && toast(r.error || "Couldn't spin.");
      return;
    }
    const n = data.spin.prizes.length,
      seg = (Math.PI * 2) / n,
      start = wheelRot % (Math.PI * 2),
      target = Math.PI * 2 * 6 - (r.index * seg + seg / 2),
      t0 = performance.now(),
      dur = 5200;
    (function frame(t) {
      const p = Math.min((t - t0) / dur, 1),
        e = 1 - Math.pow(1 - p, 4);
      wheelRot = start + (target - start) * e;
      drawWheel(wheelRot);
      if (p < 1) return requestAnimationFrame(frame);
      spinning = false;
      data = r.data;
      user = r.user;
      TABS.forEach((x) => dirty.add(x[0]));
      wheelRot = wheelRot % (Math.PI * 2);
      renderSide();
      renderBell();
      UI.success({
        title: "You won " + r.prize.label + "!",
        text:
          r.prize.kind === "points"
            ? "Points were added to your balance."
            : "We've added it to your account.",
        actions: [{ label: "Awesome" }],
      });
      renderTab("rewards");
    })(t0);
  }

  /* router restart */
  function reboot() {
    const m = UI.modal({
      pill: "ROUTER",
      title: "Restart your router",
      html: '<p>We\'ll restart it remotely. Your connection drops for about a minute.</p><div class="meter big" style="margin-top:18px"><span id="rbBar" style="width:0;animation:none"></span></div><p class="muted" id="rbTxt" style="margin:8px 0 0">Ready</p>',
      actions: [
        {
          label: "Restart now",
          close: false,
          onClick: (e) => go(e.currentTarget),
        },
        { label: "Cancel", kind: "secondary" },
      ],
    });
    async function go(btn) {
      btn.disabled = true;
      const bar = $("#rbBar", m.el),
        txt = $("#rbTxt", m.el),
        st = [
          [20, "Sending restart command…"],
          [55, "Router restarting…"],
          [85, "Reconnecting to the network…"],
          [100, "Back online ✓"],
        ];
      for (const [w, t] of st) {
        bar.style.width = w + "%";
        txt.textContent = t;
        await new Promise((r) => setTimeout(r, 1100));
      }
      const r = await run("reboot", {}, { quiet: true });
      if (r.ok) {
        UI.close();
        UI.success({
          title: "Router restarted",
          text: "Your router is back online and running normally.",
        });
      }
    }
  }

  /* guided tour */
  function tour() {
    const steps = [
      [
        "overview",
        "Your command center",
        "Live bandwidth, usage charts, upcoming events and smart insights — all on one screen.",
      ],
      [
        "usage",
        "Understand your usage",
        "Heatmaps, monthly history and a personal data goal keep you in control.",
      ],
      [
        "rewards",
        "Daily rewards",
        "Check in, spin the lucky wheel and unlock achievements to earn points.",
      ],
      [
        "devices",
        "Control center",
        "Boost mode, bedtime schedules, router restart and your security score.",
      ],
      [
        "media",
        "Videos & guides",
        "Short how-to videos and tips to get the most from your network.",
      ],
    ];
    let i = 0;
    const show = () => {
      const s = steps[i];
      setTab(s[0], false);
      UI.modal({
        pill: "TOUR · " + (i + 1) + "/" + steps.length,
        title: s[1],
        html: `<p>${s[2]}</p><div class="steps-bar"><span style="width:${((i + 1) / steps.length) * 100}%"></span></div>`,
        actions: [
          {
            label: i === steps.length - 1 ? "Finish ✓" : "Next →",
            close: false,
            onClick: () => {
              i++;
              if (i >= steps.length) {
                UI.close();
                setTab("overview", true);
                UI.confetti();
                try {
                  localStorage.setItem("sadam_tour_" + user.id, 1);
                } catch (e) {}
              } else show();
            },
          },
          {
            label: "Skip",
            kind: "secondary",
            onClick: () => {
              try {
                localStorage.setItem("sadam_tour_" + user.id, 1);
              } catch (e) {}
            },
          },
        ],
      });
    };
    show();
  }
  let installEvt = null;
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installEvt = e;
  });

  function renderTab(t) {
    const el = $("#t-" + t);
    if (!el || !R[t]) return;
    if (el.dataset.ready && !dirty.has(t)) return;
    const y = scrollY;
    el.innerHTML = R[t]();
    el.dataset.ready = 1;
    dirty.delete(t);
    R[t].after && R[t].after();
    effects(el);
    scrollTo(0, y);
    $$(".reveal-in", el).forEach(
      (n, i) => (n.style.animationDelay = i * 70 + "ms"),
    );
  }

  /* ---------- dialogs ---------- */
  function speed() {
    const m = UI.modal({
      pill: "SPEED TEST",
      title: "Test your connection",
      html: `<div class="speed"><div class="gauge"><svg width="240" height="240" viewBox="0 0 240 240"><defs><linearGradient id="gg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color=SadamTheme.a/><stop offset="1" stop-color=SadamTheme.b/></linearGradient></defs><circle class="bg" cx="120" cy="120" r="110"/><circle class="fg" id="dFg" cx="120" cy="120" r="110" style="stroke:url(#gg2)"/></svg><div class="val"><b id="dVal">0</b><small>Mbps · <span id="dPh">Ready</span></small></div></div>
      <div class="speed-stats"><div><b id="dPing">—</b><span>Ping</span></div><div><b id="dDown">—</b><span>Download</span></div><div><b id="dUp">—</b><span>Upload</span></div></div></div>`,
      actions: [
        {
          label: "Start test",
          close: false,
          onClick: (e) => go(e.currentTarget),
        },
        { label: "Close", kind: "secondary" },
      ],
    });
    const setG = (v) => {
      $("#dVal", m.el).textContent = v.toFixed(v < 10 ? 1 : 0);
      $("#dFg", m.el).style.strokeDashoffset =
        691 * (1 - Math.min(v / 1000, 1) ** 0.5);
    };
    async function go(btn) {
      btn.disabled = true;
      btn.textContent = "Testing…";
      const ph = $("#dPh", m.el);
      let ping, down, up;
      try {
        if (Auth.mode() !== "server") throw 0;
        ph.textContent = "Latency…";
        const ps = [];
        for (let k = 0; k < 5; k++) {
          const t = performance.now();
          await fetch("/api/ping?x=" + Math.random(), { cache: "no-store" });
          ps.push(performance.now() - t);
        }
        ping = Math.round(Math.min(...ps));
        ph.textContent = "Download…";
        let t0 = performance.now(),
          got = 0;
        const r = await fetch(
            "/api/download?bytes=12000000&x=" + Math.random(),
            { cache: "no-store" },
          ),
          rd = r.body.getReader();
        for (;;) {
          const { done, value } = await rd.read();
          if (done) break;
          got += value.length;
          setG((got * 8) / 1e6 / ((performance.now() - t0) / 1000));
        }
        down = Math.min(
          data.plan.nominal,
          Math.round((got * 8) / 1e6 / ((performance.now() - t0) / 1000)),
        );
        ph.textContent = "Upload…";
        t0 = performance.now();
        await fetch("/api/upload", {
          method: "POST",
          body: new Blob([new Uint8Array(3e6)]),
        });
        up = Math.min(
          Math.round(down),
          Math.round((3e6 * 8) / 1e6 / ((performance.now() - t0) / 1000)),
        );
      } catch (e) {
        ph.textContent = "Measuring…";
        const nom = data.plan.nominal,
          tgt = nom * (0.8 + Math.random() * 0.15);
        ping = Math.round(6 + Math.random() * 10);
        down = Math.round(tgt);
        up = Math.round(
          tgt *
            (data.plan.cat === "business" ? 0.95 : 0.5 + Math.random() * 0.3),
        );
        await new Promise((res) => {
          let k = 0;
          const t = setInterval(() => {
            k++;
            setG(tgt * Math.min(1, k / 26) * (0.92 + Math.random() * 0.12));
            if (k > 30) {
              clearInterval(t);
              res();
            }
          }, 80);
        });
      }
      setG(down);
      $("#dPing", m.el).textContent = ping + " ms";
      $("#dDown", m.el).textContent = down + " Mbps";
      $("#dUp", m.el).textContent = up + " Mbps";
      ph.textContent = "Complete";
      data.speed.push({ label: "Now", down, up, ping });
      if (data.speed.length > 10) data.speed.shift();
      dirty.add("overview");
      if (tab === "overview") renderTab("overview");
      btn.disabled = false;
      btn.textContent = "Run again";
    }
  }
  function ticketModal(id) {
    const t = data.tickets.find((x) => x.id === id);
    if (!t) return;
    const m = UI.modal({
      pill: t.cat.toUpperCase() + " · " + t.status.toUpperCase(),
      title: esc(t.subject),
      sub: t.id,
      wide: true,
      html: `<div class="convo">${t.messages.map((x) => `<div class="cm ${x.from}"><small>${x.from === "you" ? "You" : "Hussain support"} · ${ago(x.at)}</small>${esc(x.text)}</div>`).join("")}</div>${t.status !== "Resolved" || true ? `<form id="rpl" class="checker" style="margin-top:14px"><input name="text" placeholder="Write a reply…" required aria-label="Reply" /><button class="btn" type="submit">Send</button></form>` : ""}`,
    });
    $("#rpl", m.el).onsubmit = async (e) => {
      e.preventDefault();
      const v = new FormData(e.target).get("text");
      const r = await run("replyTicket", { id, text: v });
      if (r.ok) ticketModal(id);
    };
  }
  function newTicket(cat) {
    const m = UI.modal({
      pill: "SUPPORT",
      title: "New support ticket",
      html: `<form id="ntk"><div class="field">Category<select name="cat">${["Technical", "Billing", "Plans", "Other"].map((c) => `<option${c === cat ? " selected" : ""}>${c}</option>`).join("")}</select></div><div class="field">Subject<input name="subject" required minlength="3" maxlength="120" placeholder="Short summary" /></div><div class="field">How can we help?<textarea name="message" required minlength="5" rows="4" placeholder="Describe the issue…" style="min-height:110px"></textarea></div></form>`,
      actions: [
        {
          label: "Submit ticket ↗",
          close: false,
          onClick: () => $("#ntk", m.el).requestSubmit(),
        },
        { label: "Cancel", kind: "secondary" },
      ],
    });
    $("#ntk", m.el).onsubmit = async (e) => {
      e.preventDefault();
      const r = await run(
        "createTicket",
        Object.fromEntries(new FormData(e.target).entries()),
        { quiet: true },
      );
      if (r.ok)
        UI.success({
          title: "Ticket created",
          text: "An agent will reply within one business day.",
          ref: r.ref,
        });
    };
  }
  const invoiceHtml = (i) =>
    `<!doctype html><meta charset="utf-8"><title>${i.id}</title><body style="font-family:Arial,sans-serif;max-width:640px;margin:40px auto;color:#111"><h1 style="margin:0">HUSSAIN</h1><p style="color:#666;margin-top:4px">Invoice ${i.id}</p><hr><p><b>Billed to:</b> ${esc(data.profile.name)}<br>${esc(data.profile.email)}</p><p><b>Date:</b> ${dfmt(i.date)}<br><b>Due:</b> ${dfmt(i.due)}<br><b>Status:</b> ${i.status}</p><table style="width:100%;border-collapse:collapse"><tr style="background:#eee"><th align="left" style="padding:10px">Description</th><th align="right" style="padding:10px">Amount</th></tr><tr><td style="padding:10px">${esc(i.plan)} plan (monthly)</td><td align="right" style="padding:10px">$${i.amount.toFixed(2)}</td></tr><tr><td style="padding:10px"><b>Total</b></td><td align="right" style="padding:10px"><b>$${i.amount.toFixed(2)}</b></td></tr></table><p style="color:#888;font-size:12px;margin-top:40px">Demo invoice generated by the Hussain concept site.</p></body>`;
  function download(name, text, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ---------- events ---------- */
  root.addEventListener("click", async (e) => {
    const t = e.target.closest("[data-tab]");
    if (t && t.closest(".dnav")) return setTab(t.dataset.tab, true);
    const go = e.target.closest("[data-tab-go]");
    if (go) return setTab(go.dataset.tabGo, true);
    const pc = e.target.closest("[data-pcat]");
    if (pc) {
      planCat = pc.dataset.pcat;
      dirty.add("plan");
      return renderTab("plan");
    }
    const a = e.target.closest("[data-act]");
    if (!a) return;
    const act = a.dataset.act,
      id = a.dataset.id;
    switch (act) {
      case "signout":
        await Auth.logout();
        window.toast && toast("Signed out.");
        setTimeout(() => (location.href = "index.html"), 400);
        break;
      case "signoutall":
        await Auth.logoutAll();
        setTimeout(() => (location.href = "signin.html"), 300);
        break;
      case "bell":
        $("#bellP").classList.toggle("show");
        break;
      case "read":
        run("markRead", { id }, { quiet: true });
        break;
      case "readall":
        run("markRead", { all: true }, { quiet: true });
        break;
      case "speed":
        speed();
        break;
      case "pay": {
        const b = data.billing;
        confirmDlg(
          "Pay your bill",
          `<div class="paycard"><span>VISA</span><b>•••• •••• •••• ${b.card.last4}</b><small>${esc(data.profile.name)}</small></div><p style="margin-top:14px">You'll pay <b style="color:var(--a)">${money(b.balance)}</b> for invoice ${b.invoices[0].id}. <span class="muted">(Demo — no real payment.)</span></p>`,
          "Pay " + money(b.balance),
          async () => {
            const r = await run("payBill", {}, { quiet: true });
            if (r.ok)
              UI.success({
                title: "Payment received",
                text: r.message,
                ref: r.ref,
              });
          },
        );
        break;
      }
      case "autopay":
        run("setAutopay", { on: !data.billing.autopay });
        break;
      case "invoice": {
        const i = data.billing.invoices.find((x) => x.id === id);
        download(id + ".html", invoiceHtml(i), "text/html");
        window.toast && toast("Invoice downloaded");
        break;
      }
      case "export":
        download(
          "sadam-my-data.json",
          JSON.stringify(
            {
              profile: data.profile,
              plan: data.plan.name,
              invoices: data.billing.invoices,
              tickets: data.tickets,
              devices: data.usage.devices,
              settings: data.settings,
            },
            null,
            2,
          ),
          "application/json",
        );
        window.toast && toast("Data exported");
        break;
      case "plan": {
        const np = Object.values(data.plans)
            .flat()
            .find((x) => x.id === id),
          d = np.monthly - data.plan.monthly;
        confirmDlg(
          "Change to " + np.name + "?",
          `<p>${esc(np.speed)} for <b style="color:var(--a)">${money(np.monthly)}/month</b> (${d >= 0 ? "+" : "−"}${money(Math.abs(d))} vs now). The new price applies from your next bill.</p><ul class="dl">${np.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>`,
          "Confirm change",
          () => run("changePlan", { planId: id }),
        );
        break;
      }
      case "addon":
        run("toggleAddon", { id });
        break;
      case "redeem": {
        const o = data.offers.find((x) => x.id === id);
        const r = await run("redeem", { id }, { quiet: true });
        if (r.ok)
          UI.success({
            title: "Offer redeemed!",
            text: o.title + " — use this code if asked:",
            ref: o.code,
          });
        break;
      }
      case "code": {
        const o = data.offers.find((x) => x.id === id);
        UI.success({ title: "Your offer code", text: o.title, ref: o.code });
        break;
      }
      case "reward":
        run("redeemReward", { id });
        break;
      case "copy":
        try {
          await navigator.clipboard.writeText(a.dataset.v);
          a.textContent = "Copied ✓";
        } catch (x) {
          a.textContent = "Select & copy";
        }
        break;
      case "play":
        VIDEOS.length &&
          ((vid = +a.dataset.i),
          dirty.add("media"),
          setTab("media", true),
          setTimeout(() => {
            const v = $("#vp");
            v && v.play().catch(() => {});
          }, 300));
        break;
      case "vid": {
        vid = +a.dataset.i;
        dirty.add("media");
        renderTab("media");
        setTimeout(() => {
          const v = $("#vp");
          v && v.play().catch(() => {});
        }, 200);
        break;
      }
      case "tip": {
        const t2 = TIPS[+a.dataset.i];
        UI.modal({
          title: esc(t2[1]),
          wide: true,
          html: `<div class="card" style="padding:0;overflow:hidden;height:300px"><div class="ph" style="height:100%">${img(t2[0], +a.dataset.i, 1100)}</div></div><p style="margin-top:14px">${esc(t2[2])}</p>`,
          actions: [
            {
              label: "Ask Hussain about this",
              kind: "secondary",
              onClick: () =>
                window.SadamAssistant && SadamAssistant.open(t2[1]),
            },
            { label: "Close" },
          ],
        });
        break;
      }
      case "device":
        run("toggleDevice", { id });
        break;
      case "checkin": {
        const r = await run("checkin", {}, { quiet: true });
        if (r.ok) {
          UI.confetti();
          window.toast && toast("🔥 " + r.message);
        }
        break;
      }
      case "spin":
        doSpin(a);
        break;
      case "goal":
        run("setGoal", { gb: +$("#goalR").value });
        break;
      case "goalOff":
        run("setGoal", { gb: null });
        break;
      case "boost":
        run("boost", {});
        break;
      case "reboot":
        reboot();
        break;
      case "bedtime":
        run("setBedtime", {
          on: !data.bedtime.on,
          from: $("#bedFrom").value,
          to: $("#bedTo").value,
        });
        break;
      case "tour":
        tour();
        break;
      case "calm": {
        const on = document.documentElement.classList.toggle("calm");
        try {
          localStorage.setItem("sadam_calm", on ? 1 : 0);
        } catch (x) {}
        a.classList.toggle("on", on);
        a.setAttribute("aria-checked", on);
        window.toast && toast(on ? "Calm mode on" : "Animations back on ✨");
        break;
      }
      case "install":
        if (installEvt) {
          installEvt.prompt();
        } else
          window.toast &&
            toast("Use your browser menu → Install app / Add to home screen.");
        break;
      case "setting":
        run(
          "updateSettings",
          { [a.dataset.k]: !data.settings[a.dataset.k] },
          { quiet: true },
        );
        break;
      case "ticket":
        ticketModal(id);
        break;
      case "newticket":
        newTicket(a.dataset.cat);
        break;
      case "delete": {
        const m = UI.modal({
          pill: "DANGER ZONE",
          title: "Delete your account?",
          html: `<p>This permanently removes your account and data. Enter your password to confirm.</p><div class="field"><input type="password" id="delPw" placeholder="Password" autocomplete="current-password" /></div><p class="form-status err" id="delSt"></p>`,
          actions: [
            {
              label: "Delete forever",
              kind: "",
              close: false,
              onClick: async () => {
                const r = await Auth.deleteAccount($("#delPw", m.el).value);
                if (!r.ok) return ($("#delSt", m.el).textContent = r.error);
                window.toast && toast("Account deleted.");
                setTimeout(() => (location.href = "index.html"), 600);
              },
            },
            { label: "Cancel", kind: "secondary" },
          ],
        });
        break;
      }
    }
    const f = e.target.closest(".faq button");
    if (f && f.closest("#t-support")) {
      const it = f.parentElement;
      f.setAttribute("aria-expanded", it.classList.toggle("open"));
    }
    const sw = e.target.closest("#guestSw");
    void sw;
  });
  root.addEventListener("submit", async (e) => {
    const f = e.target.closest("[data-form]");
    if (!f) return;
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f).entries());
    switch (f.dataset.form) {
      case "profile":
        run("updateProfile", v);
        break;
      case "wifi":
        run("updateWifi", {
          ssid: v.ssid,
          guest: $("#guestSw").classList.contains("on"),
        });
        break;
      case "invite": {
        const r = await run("invite", v);
        if (r.ok) f.reset();
        break;
      }
      case "password": {
        const r = await Auth.changePassword(v.current, v.next);
        window.toast && toast(r.ok ? r.message : r.error);
        if (r.ok) f.reset();
        break;
      }
    }
  });
  root.addEventListener("mousemove", (e) => {
    const c = e.target.closest(".card");
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty("--sx", e.clientX - r.left + "px");
    c.style.setProperty("--sy", e.clientY - r.top + "px");
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".bellwrap"))
      $("#bellP") && $("#bellP").classList.remove("show");
  });
  addEventListener(
    "hashchange",
    () => data && setTab(location.hash.slice(1), false),
  );

  /* ---------- boot ---------- */
  (async function () {
    const r = await Auth.dashboard();
    if (!r.ok) {
      location.replace(
        "signin.html?next=dashboard.html" + (location.hash || ""),
      );
      return;
    }
    try {
      if (localStorage.getItem("sadam_calm") === "1")
        document.documentElement.classList.add("calm");
    } catch (e) {}
    data = r.data;
    user = r.user;
    shell();
    renderSide();
    renderBell();
    setTab((location.hash || "#overview").slice(1), false);
    window.toast &&
      sessionStorage.getItem("sadam_welcomed") !== user.id &&
      (sessionStorage.setItem("sadam_welcomed", user.id),
      setTimeout(
        () => toast("Welcome back, " + user.name.split(" ")[0] + "! 👋"),
        700,
      ));
    try {
      if (!localStorage.getItem("sadam_tour_" + user.id) && !location.hash)
        setTimeout(
          () =>
            UI.modal({
              pill: "WELCOME",
              title: "Take a 30-second tour?",
              html: "<p>We'll show you the best parts of your new dashboard — live bandwidth, daily rewards and your control center.</p>",
              actions: [
                {
                  label: "Start the tour",
                  onClick: () => setTimeout(tour, 380),
                },
                {
                  label: "Maybe later",
                  kind: "secondary",
                  onClick: () => {
                    try {
                      localStorage.setItem("sadam_tour_" + user.id, 1);
                    } catch (e) {}
                  },
                },
              ],
            }),
          1800,
        );
    } catch (e) {}
  })();
})();
