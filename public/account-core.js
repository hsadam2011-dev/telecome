/* Account + dashboard logic shared by the browser (demo mode, no server) and server.js.
   Passwords are hashed OUTSIDE this file (scrypt on the server, SHA-256 in the browser demo). */
(function (root) {
  const D =
    typeof module === "object" && module.exports
      ? require("./data.js")
      : root.HUSSAIN_DATA;
  const ALLP = Object.entries(D.PLANS).flatMap(([cat, ps]) =>
    ps.map((p) => ({ ...p, cat })),
  );
  const planById = (id) =>
    ALLP.find((p) => p.id === id) ||
    ALLP.find((p) => p.id === "fiber-accelerate");

  /* ---------- helpers ---------- */
  const hashStr = (s) => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };
  const rng = (seed) => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const r1 = (n) => Math.round(n * 10) / 10,
    r2 = (n) => Math.round(n * 100) / 100;
  const isoDay = (d) => d.toISOString().slice(0, 10);
  const addDays = (d, n) => new Date(d.getTime() + n * 86400000);
  const rid = (p, n = 6) =>
    p +
    "-" +
    Array.from(
      { length: n },
      () => "0123456789ABCDEF"[Math.floor(Math.random() * 16)],
    ).join("");
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  /* ---------- static catalogues ---------- */
  const CAP = {
    "fiber-connect": 300,
    "fiber-accelerate": 800,
    "fiber-unleashed": null,
    "mobile-lite": 10,
    "mobile-plus": 60,
    "mobile-max": null,
    "biz-team": 2000,
    "biz-growth": 5000,
    "biz-enterprise": null,
  };
  const BASE_DAILY = {
    "fiber-connect": 6,
    "fiber-accelerate": 22,
    "fiber-unleashed": 45,
    "mobile-lite": 0.28,
    "mobile-plus": 1.5,
    "mobile-max": 4.2,
    "biz-team": 60,
    "biz-growth": 150,
    "biz-enterprise": 400,
  };
  const NOMINAL = {
    "fiber-connect": 50,
    "fiber-accelerate": 300,
    "fiber-unleashed": 1000,
    "mobile-lite": 300,
    "mobile-plus": 450,
    "mobile-max": 600,
    "biz-team": 500,
    "biz-growth": 2000,
    "biz-enterprise": 10000,
  };
  const ADDONS = [
    {
      id: "ad-mesh",
      name: "Mesh Wi-Fi node",
      price: 6,
      desc: "Extend coverage with a plug-in node.",
    },
    {
      id: "ad-security",
      name: "Hussain Shield",
      price: 4,
      desc: "Secure DNS, malware blocking and parental controls.",
    },
    {
      id: "ad-ip",
      name: "Static IP address",
      price: 5,
      desc: "Host services and remote access.",
    },
    {
      id: "ad-roam",
      name: "Roaming pack (Zone 1)",
      price: 9,
      desc: "10 GB of roaming data per month.",
    },
    {
      id: "ad-backup",
      name: "5G backup connection",
      price: 8,
      desc: "Auto fail-over if your fiber is interrupted.",
    },
  ];
  const OFFERS = [
    {
      id: "of-yearly",
      tag: "BILLING",
      title: "Two months free",
      desc: "Switch to yearly billing and get 2 months on us.",
      badge: "SAVE 17%",
      img: "city",
      days: 21,
      prefix: "YEAR2",
    },
    {
      id: "of-mesh",
      tag: "HARDWARE",
      title: "Free Wi-Fi 6E mesh node",
      desc: "Stay with Hussain for 12 months and we'll send a mesh node free.",
      badge: "FREE GEAR",
      img: "desk",
      days: 34,
      prefix: "MESH",
    },
    {
      id: "of-weekend",
      tag: "MOBILE",
      title: "Double-data weekends",
      desc: "Get 2× 5G data every Saturday and Sunday for 3 months.",
      badge: "2× DATA",
      img: "phone",
      days: 12,
      prefix: "WKND",
    },
    {
      id: "of-refer",
      tag: "REFERRAL",
      title: "Refer a friend, earn $10",
      desc: "You both get a $10 bill credit when they join.",
      badge: "$10 EACH",
      img: "team2",
      days: 60,
      prefix: "FRIEND",
    },
    {
      id: "of-audit",
      tag: "BUSINESS",
      title: "Free security audit",
      desc: "A complimentary network security review for your business.",
      badge: "FREE",
      img: "sec",
      days: 28,
      prefix: "AUDIT",
    },
    {
      id: "of-roam",
      tag: "TRAVEL",
      title: "50% off roaming pack",
      desc: "Travelling soon? Half price on any roaming pack.",
      badge: "50% OFF",
      img: "earth",
      days: 17,
      prefix: "ROAM50",
    },
    {
      id: "of-gaming",
      tag: "GAMING",
      title: "Priority gaming routing",
      desc: "30 days of low-latency routing for consoles and PCs — free.",
      badge: "30 DAYS FREE",
      img: "immersive",
      days: 9,
      prefix: "GAME",
    },
    {
      id: "of-family",
      tag: "FAMILY",
      title: "$5 off each extra eSIM",
      desc: "Add family lines to your account and save every month.",
      badge: "$5 OFF",
      img: "work",
      days: 45,
      prefix: "FAM5",
    },
  ];
  const REWARDS = [
    { id: "rw-data", title: "+10 GB bonus data", cost: 300, icon: "⌁" },
    { id: "rw-coffee", title: "Coffee gift card", cost: 400, icon: "☕" },
    { id: "rw-credit", title: "$5 bill credit", cost: 500, icon: "$" },
    { id: "rw-router", title: "Router upgrade voucher", cost: 1500, icon: "◉" },
  ];
  const DEVICES = [
    ["iPhone 15 Pro", "phone"],
    ["Samsung Smart TV", "tv"],
    ["MacBook Pro", "laptop"],
    ["PlayStation 5", "console"],
    ["Echo Smart Speaker", "speaker"],
    ["iPad Air", "tablet"],
    ["Work Laptop", "laptop"],
    ["Security Camera", "camera"],
    ["Wi-Fi Printer", "printer"],
    ["Smart Thermostat", "thermo"],
  ];

  /* ---------- users ---------- */
  function validateSignup(b) {
    const name = String(b.name || "").trim(),
      email = String(b.email || "")
        .trim()
        .toLowerCase(),
      pw = String(b.password || ""),
      phone = String(b.phone || "").trim();
    if (name.length < 2 || name.length > 60)
      return "Please enter your full name (2–60 characters).";
    if (!EMAIL.test(email) || email.length > 254)
      return "Please enter a valid email address.";
    if (pw.length < 8 || pw.length > 128)
      return "Password must be 8–128 characters.";
    if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw))
      return "Password must contain at least one letter and one number.";
    if (phone && !/^[+\d][\d\s().-]{5,19}$/.test(phone))
      return "Please enter a valid phone number or leave it empty.";
    return null;
  }
  function newUser({ name, email, phone, salt, hash, id, planId }) {
    return {
      id: id || rid("u", 10).toLowerCase(),
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      phone: String(phone || "").trim(),
      address: "",
      createdAt: new Date().toISOString(),
      salt,
      hash,
      ver: 0,
      state: {
        planId: planId || "fiber-accelerate",
        addons: {},
        paused: {},
        autopay: true,
        notifRead: [],
        notifications: [],
        tickets: [],
        redeemed: {},
        rewards: [],
        payments: [],
        invited: 0,
        wifi: null,
        settings: {
          emailAlerts: true,
          smsAlerts: false,
          usageAlert: 80,
          marketing: true,
        },
        bonus: 0,
        checkin: { last: null, streak: 0, days: [] },
        spin: { last: null, count: 0 },
        goalGB: null,
        boostUntil: 0,
        bedtime: { on: false, from: "22:00", to: "06:00" },
      },
    };
  }
  const publicUser = (u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    initials: u.name
      .split(/\s+/)
      .map((w) => w[0])
      .slice(0, 2)
      .join("")
      .toUpperCase(),
    createdAt: u.createdAt,
  });

  /* accounts created by older versions lack the newer fields */
  function ensure(st) {
    if (typeof st.bonus !== "number") st.bonus = 0;
    if (!st.checkin) st.checkin = { last: null, streak: 0, days: [] };
    if (!st.spin) st.spin = { last: null, count: 0 };
    if (!("goalGB" in st)) st.goalGB = null;
    if (!st.boostUntil) st.boostUntil = 0;
    if (!st.bedtime) st.bedtime = { on: false, from: "22:00", to: "06:00" };
    return st;
  }
  const PRIZES = [
    { label: "+50 points", kind: "points", value: 50 },
    { label: "+100 points", kind: "points", value: 100 },
    { label: "+25 points", kind: "points", value: 25 },
    { label: "5 GB bonus data", kind: "data", value: 5 },
    { label: "+200 points", kind: "points", value: 200 },
    { label: "$2 bill credit", kind: "credit", value: 2 },
    { label: "+75 points", kind: "points", value: 75 },
    { label: "+10 points", kind: "points", value: 10 },
  ];

  /* ---------- dashboard (deterministic per user, overlaid with saved state) ---------- */
  function genDashboard(user, now = new Date()) {
    const st = ensure(user.state),
      seed = hashStr(user.id),
      R = rng(seed);
    const plan = planById(st.planId),
      cap = CAP[plan.id],
      nominal = NOMINAL[plan.id],
      base = BASE_DAILY[plan.id];

    /* usage */
    const daily = Array.from({ length: 30 }, (_, i) => {
      const day = addDays(now, i - 29),
        we = [0, 6].includes(day.getDay());
      const v =
        base *
        (0.55 + 0.9 * R()) *
        (we ? 1.35 : 1) *
        (1 + 0.18 * Math.sin(i / 4));
      return { date: isoDay(day), gb: base < 1 ? r2(v) : r1(v) };
    });
    const dom = now.getDate(),
      used = r1(daily.slice(-dom).reduce((s, d) => s + d.gb, 0));
    const catShare = [
      ["Streaming", 0.44],
      ["Browsing & social", 0.2],
      ["Gaming", 0.14],
      ["Work & calls", 0.13],
      ["Other", 0.09],
    ].map(([k, s]) => [k, s * (0.85 + 0.3 * R())]);
    const tot = catShare.reduce((s, c) => s + c[1], 0);
    const byCat = catShare.map(([label, s]) => ({
      label,
      gb: r1((used * s) / tot),
    }));
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const monthly = Array.from({ length: 6 }, (_, i) => {
      const m = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      const down = r1(base * 30 * (0.7 + 0.5 * R()));
      return {
        label: months[m.getMonth()],
        down,
        up: r1(down * (0.12 + 0.08 * R())),
      };
    });
    monthly[5] = {
      label: months[now.getMonth()],
      down: r1(used * 0.88),
      up: r1(used * 0.12),
    };
    const hourly = Array.from({ length: 7 }, (_, d) =>
      Array.from({ length: 24 }, (_, h) => {
        let v =
          10 +
          70 * Math.exp(-Math.pow(h - 21, 2) / 9) +
          28 * Math.exp(-Math.pow(h - 13, 2) / 20) +
          12 * Math.exp(-Math.pow(h - 8, 2) / 6);
        if (d === 0 || d === 6) v *= 1.15;
        return Math.max(2, Math.min(100, Math.round(v * (0.75 + 0.5 * R()))));
      }),
    );
    const nDev = 6 + Math.floor(R() * 4);
    const pick = [...DEVICES].sort(() => R() - 0.5).slice(0, nDev);
    let devTotal = 0;
    const devices = pick
      .map(([name, type], i) => {
        const w = 0.4 + R();
        devTotal += w;
        return {
          id: "dv" + i,
          name,
          type,
          w,
          ip: "192.168.1." + (20 + i * 7 + Math.floor(R() * 5)),
          online: R() > 0.18,
          paused: !!st.paused["dv" + i],
        };
      })
      .map((d) => ({
        id: d.id,
        name: d.name,
        type: d.type,
        ip: d.ip,
        online: d.online && !d.paused,
        paused: d.paused,
        gb: r1((used * d.w) / devTotal),
      }));
    const speed = Array.from({ length: 10 }, (_, i) => {
      const mobile = plan.cat === "mobile",
        down = Math.round(
          nominal * (mobile ? 0.3 + 0.5 * R() : 0.78 + 0.19 * R()),
        );
      return {
        label: addDays(now, i - 9).toLocaleDateString("en", {
          month: "short",
          day: "numeric",
        }),
        down,
        up: Math.round(
          down *
            (mobile ? 0.25 : plan.cat === "business" ? 0.97 : 0.55 + 0.3 * R()),
        ),
        ping: Math.round((mobile ? 14 : 5) + R() * 9),
      };
    });

    /* billing */
    const addonsOn = ADDONS.filter((a) => st.addons[a.id]);
    const monthlyTotal = r2(
      plan.monthly + addonsOn.reduce((s, a) => s + a.price, 0),
    );
    const ym = (d) => d.getFullYear() * 100 + d.getMonth() + 1;
    const invoices = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1),
        id = "INV-" + ym(d) + "-" + String(seed % 10000).padStart(4, "0");
      const paid = i > 0 || st.payments.some((p) => p.invoiceId === id);
      return {
        id,
        date: isoDay(d),
        due: isoDay(
          new Date(
            d.getFullYear(),
            d.getMonth(),
            i === 0
              ? Math.min(
                  new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(),
                  Math.max(12, now.getDate() + 7),
                )
              : 12,
          ),
        ),
        amount: r2(i === 0 ? monthlyTotal : monthlyTotal - (R() > 0.7 ? 4 : 0)),
        status: paid ? "Paid" : "Due",
        plan: plan.name,
      };
    });
    const due = invoices[0].status === "Due" ? invoices[0] : null;
    const billing = {
      balance: due ? due.amount : 0,
      dueDate: due
        ? due.due
        : isoDay(new Date(now.getFullYear(), now.getMonth() + 1, 12)),
      autopay: st.autopay,
      card: { brand: "Visa", last4: String(1000 + (seed % 9000)) },
      invoices,
      monthlyTotal,
      credits: st.rewards.includes("rw-credit") ? 5 : 0,
    };

    /* offers, points, referral */
    const offers = [...OFFERS]
      .sort(
        (a, b) =>
          (hashStr(user.id + a.id) % 97) - (hashStr(user.id + b.id) % 97),
      )
      .map((o) => ({
        ...o,
        expires: isoDay(addDays(now, o.days)),
        code:
          o.prefix +
          "-" +
          (hashStr(user.id + o.id) % 100000)
            .toString(36)
            .toUpperCase()
            .padStart(4, "0"),
        redeemed: !!st.redeemed[o.id],
      }));
    const spent = st.rewards.reduce(
      (s, id) => s + (REWARDS.find((r) => r.id === id) || { cost: 0 }).cost,
      0,
    );
    const monthsMember = Math.max(
      1,
      Math.round((now - new Date(user.createdAt)) / (30 * 86400000)),
    );
    const points = Math.max(
      0,
      900 +
        (seed % 800) +
        monthsMember * 40 +
        st.invited * 100 +
        st.bonus -
        spent,
    );
    const tier =
      points >= 3000 ? "Platinum" : points >= 1500 ? "Gold" : "Silver";
    const next = tier === "Silver" ? 1500 : tier === "Gold" ? 3000 : null;
    const rewards = REWARDS.map((r) => ({
      ...r,
      affordable: points >= r.cost,
    }));
    const referral = {
      code: "HUSSAIN-" + (seed % 1e6).toString(36).toUpperCase().padStart(4, "0"),
      invited: st.invited,
      earned: st.invited * 10,
    };

    /* notifications + tickets */
    const seedN = [
      [
        "offer",
        "New offer for you",
        "“" +
          offers[0].title +
          "” is available until " +
          offers[0].expires +
          ".",
        2,
      ],
      [
        "bill",
        "Your bill is ready",
        "Invoice " +
          invoices[0].id +
          " for $" +
          invoices[0].amount.toFixed(2) +
          " is " +
          (due ? "due on " + due.due : "paid") +
          ".",
        20,
      ],
      [
        "network",
        "Scheduled maintenance",
        "Short maintenance on Sunday 02:00–03:00 may briefly affect service in your area.",
        48,
      ],
      [
        "speed",
        "Speed test improved",
        "Your latest test reached " + speed[9].down + " Mbps download.",
        72,
      ],
      [
        "tip",
        "Tip: secure your Wi-Fi",
        "Enable the guest network for visitors in Settings → Wi-Fi.",
        120,
      ],
    ].map(([type, title, text, hrs], i) => ({
      id: "n" + i,
      type,
      title,
      text,
      at: new Date(now - hrs * 3600000).toISOString(),
    }));
    const notifications = [...st.notifications, ...seedN]
      .sort((a, b) => new Date(b.at) - new Date(a.at))
      .map((n) => ({ ...n, read: st.notifRead.includes(n.id) }));
    const tickets = [
      ...st.tickets,
      {
        id: "TCK-" + (10000 + (seed % 89999)),
        subject: "Wi-Fi drops in the evening",
        cat: "Technical",
        status: "Resolved",
        updated: addDays(now, -12).toISOString(),
        messages: [
          {
            from: "you",
            text: "My Wi-Fi drops every evening around 9pm.",
            at: addDays(now, -13).toISOString(),
          },
          {
            from: "agent",
            text: "We've pushed a firmware update and moved your router to a clearer channel. Please let us know if it returns!",
            at: addDays(now, -12).toISOString(),
          },
        ],
      },
    ];

    /* insights */
    const avgHour = Array.from(
        { length: 24 },
        (_, h) => hourly.reduce((s, row) => s + row[h], 0) / 7,
      ),
      peakH = avgHour.indexOf(Math.max(...avgHour));
    const wk = daily.filter((d) => [0, 6].includes(new Date(d.date).getDay())),
      wd = daily.filter((d) => ![0, 6].includes(new Date(d.date).getDay()));
    const wkx = r1(
      wk.reduce((s, d) => s + d.gb, 0) /
        wk.length /
        (wd.reduce((s, d) => s + d.gb, 0) / wd.length),
    );
    const topDev = [...devices].sort((a, b) => b.gb - a.gb)[0];
    const pct = cap ? used / cap : null;
    const insights = [
      "Your busiest hour is " +
        (peakH % 12 || 12) +
        (peakH < 12 ? " AM" : " PM") +
        " — schedule big downloads and backups overnight.",
      "You use " + wkx + "× more data per day on weekends than on weekdays.",
      topDev.name +
        " is your biggest data user this month (" +
        topDev.gb +
        " GB).",
      cap && pct > 0.85
        ? "You've used " +
          Math.round(pct * 100) +
          "% of your data — consider a bigger plan."
        : cap && pct < 0.2 && dom > 15
          ? "You use under 20% of your allowance — a smaller plan could save money."
          : "Your plan fits your usage well.",
    ];

    const profile = {
      name: user.name,
      email: user.email,
      phone: user.phone,
      address: user.address,
      memberSince: user.createdAt,
      tier,
      points,
      nextTierAt: next,
    };
    const today = isoDay(now),
      yday = isoDay(addDays(now, -1));
    const level = Math.floor(points / 500) + 1,
      levelPct = Math.round(((points % 500) / 500) * 100);
    const ckDays = Array.from({ length: 7 }, (_, i) => {
      const d = isoDay(addDays(now, i - 6));
      return {
        date: d,
        label: new Date(d)
          .toLocaleDateString("en", { weekday: "short" })
          .slice(0, 2),
        done: st.checkin.days.includes(d),
        today: d === today,
      };
    });
    const streak =
      st.checkin.last === today || st.checkin.last === yday
        ? st.checkin.streak
        : 0;
    const checkin = {
      done: st.checkin.last === today,
      streak,
      days: ckDays,
      reward: 25 + Math.min(streak, 6) * 5,
    };
    const spin = {
      available: st.spin.last !== today,
      count: st.spin.count,
      prizes: PRIZES.map((p) => p.label),
    };
    const wifiState = st.wifi || {
      ssid:
        "Hussain-" + (seed % 10000).toString(16).toUpperCase().padStart(4, "0"),
      guest: false,
    };
    const bestSpeed = Math.max(...speed.map((x) => x.down));
    const achievements = [
      {
        id: "ac-welcome",
        icon: "👋",
        title: "Welcome aboard",
        desc: "Create your Hussain account",
        unlocked: true,
      },
      {
        id: "ac-speed",
        icon: "⚡",
        title: "Speed demon",
        desc: "Hit 90% of your plan speed",
        unlocked: bestSpeed >= nominal * 0.9,
      },
      {
        id: "ac-saver",
        icon: "💰",
        title: "Smart saver",
        desc: "Redeem your first offer",
        unlocked: Object.keys(st.redeemed).length > 0,
      },
      {
        id: "ac-friend",
        icon: "🤝",
        title: "Connector",
        desc: "Invite a friend",
        unlocked: st.invited > 0,
      },
      {
        id: "ac-shield",
        icon: "🛡️",
        title: "Fortified",
        desc: "Turn on Hussain Shield",
        unlocked: !!st.addons["ad-security"],
      },
      {
        id: "ac-streak",
        icon: "🔥",
        title: "On a roll",
        desc: "Reach a 3-day check-in streak",
        unlocked: st.checkin.streak >= 3,
      },
      {
        id: "ac-lucky",
        icon: "🎡",
        title: "Lucky spin",
        desc: "Spin the daily wheel",
        unlocked: st.spin.count > 0,
      },
      {
        id: "ac-paid",
        icon: "✅",
        title: "All paid up",
        desc: "Have no balance due",
        unlocked: !due,
      },
    ];
    const secItems = [
      {
        label: "Hussain Shield protection",
        pts: 30,
        done: !!st.addons["ad-security"],
        hint: "Add Hussain Shield in Plan & add-ons",
      },
      {
        label: "5G backup connection",
        pts: 15,
        done: !!st.addons["ad-backup"],
        hint: "Stay online if fiber drops",
      },
      {
        label: "Router firmware up to date",
        pts: 15,
        done: true,
        hint: "Updated automatically",
      },
      {
        label: "Guest Wi-Fi network on",
        pts: 10,
        done: !!wifiState.guest,
        hint: "Keep visitors off your main network",
      },
      {
        label: "Autopay enabled",
        pts: 10,
        done: !!st.autopay,
        hint: "Never miss a payment",
      },
      {
        label: "Email alerts on",
        pts: 10,
        done: !!st.settings.emailAlerts,
        hint: "Get notified about problems",
      },
      {
        label: "Bedtime schedule set",
        pts: 10,
        done: !!st.bedtime.on,
        hint: "Pause the Wi-Fi at night",
      },
    ];
    const security = {
      score: secItems.filter((i) => i.done).reduce((s, i) => s + i.pts, 0),
      items: secItems,
    };
    const sun = addDays(now, (7 - now.getDay()) % 7 || 7);
    sun.setHours(2, 0, 0, 0);
    const soon = [...offers]
      .filter((o) => !o.redeemed)
      .sort((a, b) => new Date(a.expires) - new Date(b.expires))[0];
    const upcoming = [
      {
        at: due ? due.due : billing.dueDate,
        icon: "$",
        title: due
          ? "Bill due · $" + due.amount.toFixed(2)
          : "Next bill · $" + monthlyTotal.toFixed(2),
        kind: "bill",
      },
      {
        at: sun.toISOString(),
        icon: "🛠",
        title: "Network maintenance (02:00–03:00)",
        kind: "network",
      },
      soon && {
        at: soon.expires,
        icon: "★",
        title: "Offer ends: " + soon.title,
        kind: "offer",
      },
      {
        at: new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString(),
        icon: "↺",
        title: "Usage counter resets",
        kind: "usage",
      },
    ]
      .filter(Boolean)
      .sort((a, b) => new Date(a.at) - new Date(b.at));
    const goal = {
      gb: st.goalGB,
      pct: st.goalGB
        ? Math.min(100, Math.round((used / st.goalGB) * 100))
        : null,
    };
    const boost = {
      active: st.boostUntil > now.getTime(),
      until: st.boostUntil,
      secondsLeft: Math.max(
        0,
        Math.round((st.boostUntil - now.getTime()) / 1000),
      ),
    };
    const wifi = st.wifi || {
      ssid:
        "Hussain-" + (seed % 10000).toString(16).toUpperCase().padStart(4, "0"),
      guest: false,
    };
    return {
      generatedAt: now.toISOString(),
      profile,
      plan: {
        ...plan,
        cap,
        nominal,
        status: "Active",
        renewal: "Monthly · rolling",
        features: plan.features,
      },
      usage: {
        cap,
        used,
        daily,
        byCat,
        monthly,
        hourly,
        devices,
        peakHour: peakH,
      },
      speed,
      billing,
      addons: ADDONS.map((a) => ({ ...a, on: !!st.addons[a.id] })),
      offers,
      rewards,
      referral,
      notifications,
      tickets,
      insights,
      wifi,
      settings: st.settings,
      checkin,
      spin,
      achievements,
      security,
      upcoming,
      goal,
      boost,
      bedtime: st.bedtime,
      level,
      levelPct,
      plans: D.PLANS,
      summary: {
        devicesOnline: devices.filter((d) => d.online).length,
        devicesTotal: devices.length,
        unread: notifications.filter((n) => !n.read).length,
      },
    };
  }

  /* ---------- actions (mutate user.state; caller persists) ---------- */
  function act(user, type, p = {}) {
    const st = user.state,
      now = new Date().toISOString(),
      note = (title, text, kind) =>
        st.notifications.unshift({
          id: rid("n", 5),
          type: kind || "account",
          title,
          text,
          at: now,
        });
    switch (type) {
      case "changePlan": {
        const np = ALLP.find((x) => x.id === p.planId);
        if (!np) return { ok: false, error: "Unknown plan." };
        if (np.id === st.planId)
          return { ok: false, error: "You're already on this plan." };
        const old = planById(st.planId);
        st.planId = np.id;
        note(
          "Plan changed",
          "You switched from " +
            old.name +
            " to " +
            np.name +
            ". The new price applies from your next bill.",
          "plan",
        );
        return { ok: true, message: "Plan changed to " + np.name + "." };
      }
      case "toggleAddon": {
        const a = ADDONS.find((x) => x.id === p.id);
        if (!a) return { ok: false, error: "Unknown add-on." };
        st.addons[a.id] = !st.addons[a.id];
        note(
          a.name + (st.addons[a.id] ? " added" : " removed"),
          "$" +
            a.price +
            "/month " +
            (st.addons[a.id] ? "added to" : "removed from") +
            " your bill.",
          "plan",
        );
        return {
          ok: true,
          message: a.name + (st.addons[a.id] ? " added." : " removed."),
        };
      }
      case "toggleDevice": {
        if (!/^dv\d+$/.test(p.id || ""))
          return { ok: false, error: "Unknown device." };
        st.paused[p.id] = !st.paused[p.id];
        return {
          ok: true,
          message: st.paused[p.id] ? "Device paused." : "Device resumed.",
        };
      }
      case "setAutopay":
        st.autopay = !!p.on;
        return {
          ok: true,
          message: "Autopay " + (st.autopay ? "enabled." : "disabled."),
        };
      case "payBill": {
        const d = genDashboard(user),
          due = d.billing.invoices[0];
        if (due.status !== "Due")
          return { ok: false, error: "You have no outstanding balance." };
        st.payments.push({ invoiceId: due.id, at: now, amount: due.amount });
        note(
          "Payment received",
          "Thank you! $" + due.amount.toFixed(2) + " paid for " + due.id + ".",
          "bill",
        );
        return {
          ok: true,
          message: "Payment of $" + due.amount.toFixed(2) + " received.",
          ref: rid("PAY"),
        };
      }
      case "redeem": {
        const o = OFFERS.find((x) => x.id === p.id);
        if (!o) return { ok: false, error: "Unknown offer." };
        st.redeemed[o.id] = now;
        note(
          "Offer redeemed",
          "“" + o.title + "” has been added to your account.",
          "offer",
        );
        return { ok: true, message: "Offer redeemed: " + o.title + "." };
      }
      case "redeemReward": {
        const rw = REWARDS.find((x) => x.id === p.id);
        if (!rw) return { ok: false, error: "Unknown reward." };
        const d = genDashboard(user);
        if (d.profile.points < rw.cost)
          return {
            ok: false,
            error:
              "Not enough points yet — you need " +
              (rw.cost - d.profile.points) +
              " more.",
          };
        st.rewards.push(rw.id);
        note(
          "Reward claimed",
          rw.title + " (" + rw.cost + " points).",
          "offer",
        );
        return { ok: true, message: "Reward claimed: " + rw.title + "." };
      }
      case "markRead": {
        const all = genDashboard(user).notifications;
        (p.all ? all.map((n) => n.id) : [p.id]).forEach(
          (id) => id && !st.notifRead.includes(id) && st.notifRead.push(id),
        );
        return { ok: true };
      }
      case "createTicket": {
        const subject = String(p.subject || "")
            .trim()
            .slice(0, 120),
          msg = String(p.message || "")
            .trim()
            .slice(0, 2000),
          cat = ["Technical", "Billing", "Plans", "Other"].includes(p.cat)
            ? p.cat
            : "Other";
        if (subject.length < 3 || msg.length < 5)
          return {
            ok: false,
            error: "Please add a subject and a short description.",
          };
        const id = rid("TCK", 5);
        st.tickets.unshift({
          id,
          subject,
          cat,
          status: "Open",
          updated: now,
          messages: [
            { from: "you", text: msg, at: now },
            {
              from: "agent",
              text: "Thanks — we've received your request and an agent will reply within one business day.",
              at: now,
            },
          ],
        });
        return { ok: true, message: "Ticket created.", ref: id };
      }
      case "replyTicket": {
        const t = st.tickets.find((x) => x.id === p.id);
        if (!t) return { ok: false, error: "Ticket not found." };
        const text = String(p.text || "")
          .trim()
          .slice(0, 2000);
        if (!text) return { ok: false, error: "Message is empty." };
        t.messages.push({ from: "you", text, at: now });
        t.updated = now;
        t.status = "Open";
        return { ok: true, message: "Reply sent." };
      }
      case "updateProfile": {
        const name = String(p.name || "").trim(),
          phone = String(p.phone || "").trim(),
          address = String(p.address || "")
            .trim()
            .slice(0, 200);
        if (name.length < 2 || name.length > 60)
          return { ok: false, error: "Please enter your full name." };
        if (phone && !/^[+\d][\d\s().-]{5,19}$/.test(phone))
          return { ok: false, error: "Please enter a valid phone number." };
        user.name = name;
        user.phone = phone;
        user.address = address;
        return { ok: true, message: "Profile updated." };
      }
      case "updateSettings": {
        const s = st.settings,
          b = p || {};
        if ("emailAlerts" in b) s.emailAlerts = !!b.emailAlerts;
        if ("smsAlerts" in b) s.smsAlerts = !!b.smsAlerts;
        if ("marketing" in b) s.marketing = !!b.marketing;
        if ("usageAlert" in b)
          s.usageAlert = Math.min(
            100,
            Math.max(50, parseInt(b.usageAlert, 10) || 80),
          );
        return { ok: true, message: "Settings saved." };
      }
      case "updateWifi": {
        const ssid = String(p.ssid || "").trim();
        if (ssid.length < 3 || ssid.length > 32)
          return { ok: false, error: "Wi-Fi name must be 3–32 characters." };
        st.wifi = { ssid, guest: !!p.guest };
        note(
          "Wi-Fi updated",
          "Your Wi-Fi name is now “" +
            ssid +
            "”" +
            (p.guest ? " with the guest network on." : "."),
          "network",
        );
        return { ok: true, message: "Wi-Fi settings saved." };
      }
      case "invite": {
        const em = String(p.email || "")
          .trim()
          .toLowerCase();
        if (!EMAIL.test(em))
          return { ok: false, error: "Enter a valid email address." };
        st.invited += 1;
        note(
          "Invitation sent",
          "We emailed an invitation to " +
            em +
            ". You'll earn $10 when they join.",
          "offer",
        );
        return { ok: true, message: "Invitation sent to " + em + "." };
      }
      case "checkin": {
        const today = isoDay(new Date()),
          yday = isoDay(addDays(new Date(), -1)),
          c = st.checkin;
        if (c.last === today)
          return {
            ok: false,
            error: "You've already checked in today — come back tomorrow!",
          };
        c.streak = c.last === yday ? c.streak + 1 : 1;
        c.last = today;
        c.days = [...c.days.filter((d) => d !== today), today].slice(-30);
        const reward = 25 + Math.min(c.streak - 1, 6) * 5;
        st.bonus += reward;
        note(
          "Daily check-in",
          "+" + reward + " points · " + c.streak + "-day streak 🔥",
          "offer",
        );
        return {
          ok: true,
          message: "+" + reward + " points · " + c.streak + "-day streak!",
          reward,
          streak: c.streak,
        };
      }
      case "spin": {
        const today = isoDay(new Date());
        if (st.spin.last === today)
          return {
            ok: false,
            error: "You've already spun today — come back tomorrow!",
          };
        const w = [18, 12, 22, 8, 4, 8, 14, 14];
        let r = Math.random() * w.reduce((a, b) => a + b, 0),
          idx = 0;
        for (; idx < w.length; idx++) {
          r -= w[idx];
          if (r < 0) break;
        }
        idx = Math.min(idx, PRIZES.length - 1);
        const pr = PRIZES[idx];
        st.spin.last = today;
        st.spin.count += 1;
        if (pr.kind === "points") st.bonus += pr.value;
        note("Daily wheel", "You won " + pr.label + "!", "offer");
        return {
          ok: true,
          message: "You won " + pr.label + "!",
          index: idx,
          prize: pr,
        };
      }
      case "setGoal": {
        const g =
          p.gb === null || p.gb === ""
            ? null
            : Math.min(5000, Math.max(5, parseInt(p.gb, 10) || 0));
        st.goalGB = g;
        return {
          ok: true,
          message: g
            ? "Monthly data goal set to " + g + " GB."
            : "Data goal removed.",
        };
      }
      case "boost": {
        if (st.boostUntil > Date.now())
          return { ok: false, error: "Boost mode is already active." };
        st.boostUntil = Date.now() + 30 * 60000;
        note(
          "Boost mode on",
          "Priority routing is active for 30 minutes.",
          "network",
        );
        return { ok: true, message: "Boost mode on for 30 minutes ⚡" };
      }
      case "reboot":
        note(
          "Router restarted",
          "Your router was restarted remotely and is back online.",
          "network",
        );
        return { ok: true, message: "Router restarted successfully." };
      case "setBedtime": {
        const t = /^([01]\d|2[0-3]):[0-5]\d$/;
        const on = !!p.on,
          from = p.from || st.bedtime.from,
          to = p.to || st.bedtime.to;
        if (!t.test(from) || !t.test(to))
          return { ok: false, error: "Please choose valid times." };
        st.bedtime = { on, from, to };
        return {
          ok: true,
          message: on
            ? "Bedtime mode on (" + from + "–" + to + ")."
            : "Bedtime mode off.",
        };
      }
      default:
        return { ok: false, error: "Unknown action." };
    }
  }

  const API = {
    validateSignup,
    newUser,
    publicUser,
    genDashboard,
    act,
    planById,
    ADDONS,
    OFFERS,
    REWARDS,
    hashStr,
    rid,
  };
  if (typeof module === "object" && module.exports) module.exports = API;
  else root.SadamAccount = API;
})(typeof window !== "undefined" ? window : globalThis);
