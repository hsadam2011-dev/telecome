/* Hussain — the Hussain customer assistant "brain".
   Runs in the browser (works with NO server) and in Node (server.js uses the same file).
   It is a rule-based assistant with guided flows, tuned to the plans/coverage data in data.js.
   If ANTHROPIC_API_KEY is set, server.js can hand free-form questions to Claude instead (see README). */
(function (root) {
  const D =
    typeof module === "object" && module.exports
      ? require("./data.js")
      : root.HUSSAIN_DATA;
  const C = D.CONTACT;
  const ALL = Object.entries(D.PLANS).flatMap(([cat, ps]) =>
    ps.map((p) => ({ ...p, cat })),
  );

  const norm = (s) =>
    String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9$.\s/-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  const has = (t, re) => re.test(t);
  const catFrom = (t) =>
    has(
      t,
      /\b(business|office|company|enterprise|team|shop|store|startup|sme|employees|staff)\b/,
    )
      ? "business"
      : has(
            t,
            /\b(mobile|phone|sim|esim|5g|roaming|calls?|sms|cell|data plan)\b/,
          )
        ? "mobile"
        : has(
              t,
              /\b(home|house|apartment|fiber|fibre|broadband|wifi|wi-fi|internet|router|family|flat)\b/,
            )
          ? "fiber"
          : null;
  const catName = {
    fiber: "Home fiber",
    mobile: "5G mobile",
    business: "Business",
  };
  const planCard = (p) => ({
    type: "plan",
    id: p.id,
    name: p.name,
    cat: p.cat,
    tag: p.tag,
    speed: p.speed,
    monthly: p.monthly,
    yearly: p.yearly,
    features: p.features,
    featured: !!p.featured,
  });
  const MAIN_CHIPS = [
    "Find me a plan",
    "Check coverage",
    "My internet is slow",
    "Track my order",
    "Talk to a human",
  ];
  const out = (text, extra, ctx) => ({
    text,
    cards: [],
    chips: [],
    ctx: ctx || {},
    ...extra,
  });
  const link = (label, href) => ({ label, href });

  /* ---------- recommendation (also used by the plan-finder dialog) ---------- */
  function recommend({
    type = "fiber",
    people = "3-5",
    priority = "value",
  } = {}) {
    const tiers = D.PLANS[type] || D.PLANS.fiber;
    let i = { price: 0, value: 1, speed: 2 }[priority];
    if (i === undefined) i = 1;
    if (people === "6+")
      i = Math.max(i, priority === "price" ? 1 : i === 1 ? 2 : i);
    if (people === "1-2" && priority === "value" && type !== "business")
      i = type === "mobile" ? 1 : 1;
    return { ...tiers[Math.min(i, tiers.length - 1)], cat: type };
  }

  /* ---------- guided flow: plan finder ---------- */
  const FINDER = [
    {
      q: "What do you need connectivity for?",
      chips: ["Home internet", "Mobile / SIM", "Business"],
    },
    {
      q: "How many people (or devices) will use it?",
      chips: ["1–2 people", "3–5 people", "6 or more"],
    },
    {
      q: "What matters most to you?",
      chips: ["Lowest price", "Best value", "Maximum speed"],
    },
  ];
  function finderStep(raw, t, ctx) {
    const f = { step: 0, a: {}, ...(ctx.finder || {}) };
    if (has(t, /\b(cancel|stop|never mind|start over|restart|quit)\b/)) {
      if (has(t, /start over|restart/)) {
        return out(
          "Sure, let's start again. " + FINDER[0].q,
          { chips: FINDER[0].chips },
          { flow: "finder", finder: { step: 0, a: {} } },
        );
      }
      return out(
        "No problem — I've stopped the plan finder. What else can I help with?",
        { chips: MAIN_CHIPS },
        {},
      );
    }
    if (f.step === 0) {
      const c = catFrom(t);
      if (!c)
        return out(
          "Please choose one:",
          { chips: FINDER[0].chips },
          { flow: "finder", finder: f },
        );
      f.a.type = c;
      f.step = 1;
    } else if (f.step === 1) {
      const n = parseInt((t.match(/\d+/) || [])[0], 10);
      f.a.people =
        has(t, /(6|six|more|many|large|big|lots)/) && !(n && n < 6)
          ? "6+"
          : n
            ? n <= 2
              ? "1-2"
              : n <= 5
                ? "3-5"
                : "6+"
            : has(t, /(just me|alone|one|two|couple|1|2)/)
              ? "1-2"
              : "3-5";
      f.step = 2;
    } else {
      f.a.priority = has(t, /(cheap|price|budget|low|afford|save)/)
        ? "price"
        : has(t, /(fast|speed|max|gaming|power|best performance)/)
          ? "speed"
          : "value";
      const p = recommend(f.a);
      return out(
        `Based on your answers, I'd go with **${p.name}** (${catName[p.cat]}) — ${p.speed} for **$${p.monthly}/month** (or $${p.yearly}/year with two months free).`,
        {
          cards: [planCard(p)],
          chips: [
            link("Order this plan", "plans.html?plan=" + p.id),
            "Compare all plans",
            "Start over",
            "Talk to a human",
          ],
        },
        { flow: null },
      );
    }
    const q = FINDER[f.step];
    return out(q.q, { chips: q.chips }, { flow: "finder", finder: f });
  }

  /* ---------- guided flow: troubleshooting ---------- */
  const TROUBLE = [
    {
      q: "Sorry about that — let's fix it together. Is it slow on **all devices** or just **one**?",
      chips: ["All devices", "Just one device"],
    },
    {
      q: "Have you restarted the router in the last day?",
      chips: ["Yes, I have", "No, not yet"],
    },
    {
      q: "Are you connected by **Wi-Fi** or **cable**?",
      chips: ["Wi-Fi", "Cable"],
    },
  ];
  function troubleStep(raw, t, ctx) {
    const f = { step: 0, a: {}, ...(ctx.trouble || {}) };
    if (has(t, /\b(cancel|stop|never mind|quit)\b/))
      return out(
        "Okay, stopping the troubleshooter. Anything else?",
        { chips: MAIN_CHIPS },
        {},
      );
    if (f.step === 0) {
      f.a.scope =
        has(t, /(one|single|phone|laptop|tv)/) && !has(t, /all/)
          ? "one"
          : "all";
      f.step = 1;
    } else if (f.step === 1) {
      f.a.restarted =
        has(t, /^(yes|yeah|yep|i have|done)/) || has(t, /(i have|already)/);
      f.step = 2;
    } else {
      f.a.wifi = !has(t, /(cable|ethernet|wired)/);
      const steps = [];
      if (!f.a.restarted)
        steps.push(
          "**Restart the router:** unplug it for 30 seconds, plug it back in and wait 2–3 minutes for a solid green light.",
        );
      if (f.a.scope === "one")
        steps.push(
          "**Reconnect that device:** forget the Wi-Fi network, reboot the device and join again. Update its software if prompted.",
        );
      else
        steps.push(
          "**Check the router lights:** solid green is normal. Red or blinking means a line problem — see network status or call us.",
        );
      if (f.a.wifi)
        steps.push(
          "**Improve Wi-Fi:** move closer, choose the 5 GHz network, and keep the router away from walls, microwaves and metal.",
        );
      else
        steps.push(
          "**Test the cable:** try another Ethernet cable or port, and run a speed test with only one device connected.",
        );
      steps.push(
        "**Run the speed test** on our home page and compare it with your plan's speed.",
      );
      return out(
        "Thanks! Here's what I recommend, in order:",
        {
          cards: [{ type: "steps", title: "Troubleshooting plan", steps }],
          chips: [
            link("Run speed test", "index.html#speedtest"),
            link("Network status", "network.html"),
            { label: "Request a callback", modal: "callback" },
            "That fixed it!",
          ],
        },
        { flow: null },
      );
    }
    const q = TROUBLE[f.step];
    return out(q.q, { chips: q.chips }, { flow: "trouble", trouble: f });
  }

  /* ---------- coverage ---------- */
  function citiesIn(t) {
    const hit = D.CITIES.filter((c) => t.includes(norm(c.city)));
    if (hit.length) return hit;
    const countries = [...new Set(D.CITIES.map((c) => c.country))].filter(
      (k) =>
        t.includes(norm(k)) ||
        (k === "USA" && /\b(us|america|usa)\b/.test(t)) ||
        (k === "United Kingdom" && /\b(uk|england|britain)\b/.test(t)),
    );
    return D.CITIES.filter((c) => countries.includes(c.country));
  }
  function coverageReply(raw, t, wasAsked) {
    const rows = citiesIn(t);
    if (!rows.length) {
      if (wasAsked)
        return out(
          `I couldn't find "${raw}" in our demo coverage list. Our team can check your exact address.`,
          {
            chips: [
              { label: "Request a callback", modal: "callback" },
              link("Full coverage page", "coverage.html"),
              "Try another city",
            ],
          },
          { await: "city" },
        );
      return out(
        "Which city are you in? Type its name and I'll check 5G and fiber availability.",
        { chips: ["Kabul", "Dubai", "London", "Frankfurt"] },
        { await: "city" },
      );
    }
    const top = rows.slice(0, 5);
    const c = top[0];
    const live = (v) => v === "5G" || v === "Fiber";
    const msg =
      top.length === 1
        ? live(c["5g"]) && live(c.fiber)
          ? `Great news — **${c.city}** has both **5G** and **fiber** live. You can order today.`
          : live(c["5g"]) || live(c.fiber)
            ? `**${c.city}** has ${live(c["5g"]) ? "**5G**" : "**fiber**"} available now; the other is **${live(c["5g"]) ? c.fiber : c["5g"]}**.`
            : `**${c.city}** is currently **${c["5g"]}** for 5G and **${c.fiber}** for fiber. I can add you to the waiting list.`
        : `Here's what I found for ${c.country}:`;
    return out(
      msg,
      {
        cards: [{ type: "coverage", rows: top }],
        chips: [
          link("Choose a plan", "plans.html"),
          link("Full coverage page", "coverage.html"),
          "Check another city",
        ],
      },
      {},
    );
  }

  /* ---------- knowledge snippets ---------- */
  const TOPICS = [
    [
      /\b(sign in|signin|sign up|signup|log in|login|log into|register|my account|create (an )?account|dashboard|forgot (my )?password)\b/,
      "You can **create a free account or sign in** to see your usage, bills, offers, videos and devices in one dashboard. A demo account is available on the sign-in page.",
      link("Sign in / create account", "signin.html"),
    ],
    [
      /\b(5g)\b.*\b(what|how|work|speed|better)\b|\bwhat is 5g\b/,
      "**Hussain 5G** gives low latency (about 8–15 ms), fast speeds (typically 150–600 Mbps) and more capacity in busy places. It supports eSIM, Wi-Fi calling and roaming add-ons.",
      link("5G details", "5g.html"),
    ],
    [
      /\b(fiber|fibre)\b.*\b(what|how|speed|install|work)\b|\bwhat is fiber\b/,
      "**Hussain Fiber** delivers up to 1 Gbps with low jitter, a Wi-Fi 6 router and free self-install. It's great for streaming, gaming and working from home.",
      link("Fiber details", "fiber.html"),
    ],
    [
      /\b(iot|sensor|smart device|smart home|tracking)\b/,
      "**Smart IoT** connects sensors and machines with NB-IoT, LTE-M or 5G, plus a single portal to manage SIMs, usage and alerts.",
      link("Smart IoT", "iot.html"),
    ],
    [
      /\b(security|ddos|firewall|vpn|hack|safe)\b/,
      "**Network Security** includes always-on DDoS protection, managed firewalls, secure DNS and zero-trust access for teams.",
      link("Network Security", "security.html"),
    ],
    [
      /\b(cloud|aws|azure|data center|datacenter|hybrid)\b/,
      "**Cloud Connectivity** gives you private, high-capacity links into major cloud platforms with predictable latency.",
      link("Cloud Connect", "cloud.html"),
    ],
    [
      /\b(edge computing|edge)\b/,
      "**Edge computing** places compute close to users for 1–5 ms latency — ideal for video analytics and real-time AI.",
      link("Edge computing", "innovation-edge.html"),
    ],
    [
      /\b(vr|ar|immersive|metaverse)\b/,
      "Our **Immersive Connectivity** lab is prototyping low-latency AR/VR and cloud rendering with partners.",
      link("Immersive", "innovation-immersive.html"),
    ],
    [
      /\b(roaming|abroad|travel|overseas)\b/,
      "**Roaming** is sold as regional packs. **Max** includes Zone 1 roaming; Lite and Plus can add a pack from the app.",
      link("Mobile plans", "plans.html?plan=mobile-plus"),
    ],
    [
      /\b(esim|e-sim)\b/,
      "To activate an **eSIM**: Settings → Mobile data → Add eSIM → scan the QR code we send. It takes about two minutes, and you can keep your number.",
      null,
    ],
    [
      /\b(keep my number|port|transfer number|switch (to|from))\b/,
      "Yes, you can **keep your number**. Choose that option when ordering; porting usually finishes within one business day.",
      null,
    ],
    [
      /\b(router|mesh|hotspot|device|modem|equipment)\b/,
      "We offer a **Wi-Fi 6E router ($79)**, **mesh nodes ($129)**, a **5G pocket hotspot ($99)** and an **eSIM starter kit ($5)**. Tap below to browse them.",
      link("See devices", "index.html#devices"),
    ],
    [
      /\b(install|installation|technician|setup|set up)\b/,
      "Home fiber has **free self-install** (plug in, scan, connected) — or you can book a technician. Business installs are scheduled with our team.",
      null,
    ],
    [
      /\b(pay|payment|bill|billing|invoice|card|charge)\b/,
      "Billing is **monthly or yearly** (yearly includes two months free). Payment methods and invoices are managed in the Hussain app — this demo site doesn't take payments.",
      { label: "Billing FAQ", href: "support.html#faq" },
    ],
    [
      /\b(cancel|cancellation|terminate|leave)\b/,
      "You can cancel anytime; it takes effect at the end of your billing period. I'd be sorry to see you go — a callback can also review cheaper options first.",
      { label: "Request a callback", modal: "callback" },
    ],
    [
      /\b(discount|promo|offer|deal|coupon|free)\b/,
      "Right now: **two months free on yearly billing**, free self-install and no setup fees on home plans. (Demo offers.)",
      link("See plans", "plans.html"),
    ],
    [
      /\b(contract|lock in|commitment)\b/,
      "There's **no long contract** — plans are flexible with monthly or yearly billing.",
      null,
    ],
    [
      /\b(app|application|download)\b/,
      "The **Hussain app** lets you manage plans, check usage, run speed tests and control your Wi-Fi. See the app preview on the home page.",
      link("App preview", "index.html#app"),
    ],
    [
      /\b(sustainab|green|carbon|environment|renewable|eco)\b/,
      "We target **100% renewable energy** for our network sites by 2030 and recycle returned routers. (Demo figures.)",
      link("Sustainability", "index.html#sustainability"),
    ],
    [
      /\b(career|job|hiring|work for)\b/,
      "We're always interested in great people! This is a concept site, so send your CV to **" +
        C.email +
        "**.",
      null,
    ],
    [
      /\b(privacy|data protection|gdpr)\b/,
      "We only use the details you submit to answer your request. Read the full policy for details.",
      link("Privacy policy", "privacy.html"),
    ],
    [
      /\b(status|outage|down|incident)\b/,
      "You can see live regional health on the **Network** page. If your service is down, restart the router and I can also walk you through troubleshooting.",
      link("Network status", "network.html"),
    ],
    [
      /\b(speed test|test my (speed|connection)|how fast am i)\b/,
      "You can run a live speed test on the home page — it measures latency, download and upload.",
      link("Run speed test", "index.html#speedtest"),
    ],
  ];

  /* ---------- main entry ---------- */
  function reply(input, ctxIn) {
    const raw = String(input || "")
      .trim()
      .slice(0, 500);
    const ctx = { ...(ctxIn || {}) };
    const t = norm(raw);
    if (!t)
      return out(
        "I'm listening — what can I help you with?",
        { chips: MAIN_CHIPS },
        ctx,
      );

    /* continue active flows first */
    if (ctx.flow === "finder") return finderStep(raw, t, ctx);
    if (ctx.flow === "trouble") return troubleStep(raw, t, ctx);
    if (ctx.await === "city") {
      if (!has(t, /\b(cancel|stop|never mind)\b/))
        return coverageReply(raw, t, true);
      return out("No problem. Anything else?", { chips: MAIN_CHIPS }, {});
    }

    /* social */
    if (
      has(
        t,
        /^(hi|hello|hey|salam|salaam|hola|yo|good (morning|evening|afternoon))\b/,
      )
    )
      return out(
        "Hi! 👋 I'm **Hussain**, Hussain's AI assistant. I can recommend a plan, check coverage, fix slow internet, track an order or connect you with a person. What would you like to do?",
        { chips: MAIN_CHIPS },
      );
    if (has(t, /\b(thanks|thank you|thx|cheers|appreciate)\b/))
      return out(
        "You're very welcome! 😊 Is there anything else I can help with?",
        { chips: ["Find me a plan", "Check coverage", "No, that's all"] },
      );
    if (
      has(
        t,
        /^(bye|goodbye|see you|no that s all|no thats all|that fixed it)/,
      ) ||
      t === "no, that's all"
    )
      return out(
        "Glad I could help! If you need anything else, I'm right here. Have a great day! ✨",
        {},
      );
    if (
      has(
        t,
        /\b(who are you|what are you|your name|are you (a )?(bot|ai|human|real))\b/,
      )
    )
      return out(
        "I'm **Hussain**, Hussain's virtual assistant. I'm an AI, so I can make mistakes — for anything important I can connect you with the team.",
        { chips: ["What can you do?", "Talk to a human"] },
      );
    if (
      has(
        t,
        /^(help|menu|options|capabilities|features)$|what can you (do|help)|how can you help/,
      )
    )
      return out(
        "Here's what I can do:\n- 🧭 **Recommend a plan** for your needs and budget\n- 📍 **Check coverage** for your city\n- 🔧 **Troubleshoot** slow or dropping internet\n- 📦 **Track an order** by reference\n- ❓ Answer questions about 5G, fiber, business, billing, eSIM and devices\n- 👤 **Connect you with a person**",
        { chips: MAIN_CHIPS },
      );
    if (has(t, /\b(joke|funny|make me laugh)\b/))
      return out(
        "Why did the router go to therapy? It had too many unresolved connections. 😄",
        { chips: ["Another one", "Find me a plan"] },
      );
    if (has(t, /\b(stupid|useless|terrible|awful|hate|angry|worst|rubbish)\b/))
      return out(
        "I'm really sorry I haven't been helpful. Let me get you to a person who can sort this out properly.",
        {
          cards: [{ type: "contact" }],
          chips: [{ label: "Request a callback", modal: "callback" }],
        },
      );

    /* people */
    if (
      has(
        t,
        /(human|agent|representative|real person|someone|call me|callback|call back|speak to|talk to|operator|supervisor)/,
      )
    )
      return out(
        `Of course — you can reach the Hussain team directly, or I can arrange a callback.`,
        {
          cards: [{ type: "contact" }],
          chips: [
            { label: "Request a callback", modal: "callback" },
            "Back to menu",
          ],
        },
      );
    if (
      has(
        t,
        /\b(contact|email|phone number|reach you|your number|address|where are you)\b/,
      )
    )
      return out("Here's how to reach us:", {
        cards: [{ type: "contact" }],
        chips: [{ label: "Request a callback", modal: "callback" }],
      });
    if (has(t, /\b(hours|open|opening|closing|when are you|support time)\b/))
      return out(
        "Online support (me!) is **24/7**. Phone support runs **8am–8pm**, and business customers on Growth/Enterprise get 24/7 priority support.",
        { chips: ["Talk to a human"] },
      );

    /* order tracking */
    const ref = raw.match(/\b(ORD|LEAD|MSG|CB)-[A-F0-9]{6}\b/i);
    if (ref)
      return out(`Let me look up **${ref[0].toUpperCase()}**…`, {
        cards: [{ type: "track", id: ref[0].toUpperCase() }],
        chips: ["Talk to a human", "Back to menu"],
      });
    if (
      has(
        t,
        /\b(track|order status|my order|where is my order|order number|reference)\b/,
      )
    )
      return out(
        "Sure — send me your reference (it looks like **ORD-1A2B3C**), or use the tracker.",
        {
          chips: [
            { label: "Open order tracker", modal: "track" },
            "Talk to a human",
          ],
        },
      );

    /* flows */
    if (
      has(
        t,
        /(slow|lag|laggy|buffer|disconnect|drops?|dropping|no internet|not working|wifi problem|wi-fi problem|keeps cutting|unstable|internet (is )?down|can t connect)/,
      )
    ) {
      if (has(t, /(outage|down everywhere)/))
        return out(
          "Let me check the status first. Open **Network status** to see if there's a regional issue — then let's troubleshoot.",
          {
            chips: [
              link("Network status", "network.html"),
              "My internet is slow",
            ],
          },
        );
      return out(
        TROUBLE[0].q,
        { chips: TROUBLE[0].chips },
        { flow: "trouble", trouble: { step: 0, a: {} } },
      );
    }
    if (
      has(
        t,
        /(help me (choose|pick|decide)|recommend|which plan|best plan|find me a plan|find a plan|suggest|what should i (get|choose|buy)|plan finder|right plan|not sure which)/,
      )
    )
      return out(
        "Happy to help! Three quick questions. " + FINDER[0].q,
        { chips: FINDER[0].chips },
        { flow: "finder", finder: { step: 0, a: {} } },
      );

    /* coverage */
    if (
      has(
        t,
        /(coverage|available|availability|do you (cover|have service|serve|operate)|can i get|in my (city|area|town)|serviceable)/,
      ) ||
      (citiesIn(t).length && !has(t, /(plan|price|cost|how much|cheap)/))
    )
      return coverageReply(raw, t, false);

    /* plans & prices */
    const named = ALL.find(
      (p) =>
        has(t, new RegExp("\\b" + p.name.toLowerCase() + "\\b")) &&
        (/accelerate|unleashed/i.test(p.name) ||
          has(t, /(plan|price|cost|much|tier)/)),
    );
    if (named && !has(t, /(compare|all plans)/))
      return out(
        `**${named.name}** (${catName[named.cat]}) is **${named.speed}** for **$${named.monthly}/month** — or $${named.yearly}/year with two months free.`,
        {
          cards: [planCard(named)],
          chips: [
            link("Order " + named.name, "plans.html?plan=" + named.id),
            "Compare all plans",
          ],
        },
      );
    if (
      has(
        t,
        /(plan|plans|price|prices|pricing|cost|how much|cheap|cheapest|fastest|package|subscription|tariff|compare|budget|per month|a month|\$\d)/,
      )
    ) {
      const cat = catFrom(t) || ctx.lastCat || null;
      const budget = (
        t.match(
          /\$\s?(\d{1,4})|(\d{1,4})\s?(dollars|usd|\/mo|a month|per month)/,
        ) || []
      )
        .slice(1)
        .find(Boolean);
      const pool = cat ? ALL.filter((p) => p.cat === cat) : ALL;
      if (budget) {
        const fit = pool
          .filter((p) => p.monthly <= +budget)
          .sort((a, b) => b.monthly - a.monthly);
        if (!fit.length)
          return out(
            `The lowest-priced plan I have${cat ? " in " + catName[cat] : ""} is **$${Math.min(...pool.map((p) => p.monthly))}/month**, which is above $${budget}. Want to see the cheapest options?`,
            { chips: ["Cheapest plan", "Talk to a human"] },
          );
        const best = fit[0];
        return out(
          `With a budget of **$${budget}/month**, the best fit is **${best.name}** (${catName[best.cat]}) — ${best.speed} for $${best.monthly}/month.`,
          {
            cards: [planCard(best)],
            chips: [
              link("Order " + best.name, "plans.html?plan=" + best.id),
              "Compare all plans",
            ],
          },
          { lastCat: best.cat },
        );
      }
      if (has(t, /cheap|lowest|budget|affordable/)) {
        const p = [...pool].sort((a, b) => a.monthly - b.monthly)[0];
        return out(
          `The cheapest${cat ? " " + catName[cat] : ""} plan is **${p.name}** at **$${p.monthly}/month** (${p.speed}).`,
          {
            cards: [planCard(p)],
            chips: [
              link("Order " + p.name, "plans.html?plan=" + p.id),
              "Find me a plan",
            ],
          },
          { lastCat: p.cat },
        );
      }
      if (has(t, /fastest|best|top|premium|highest/)) {
        const p = cat ? D.PLANS[cat][2] : D.PLANS.fiber[2];
        return out(
          `The top ${catName[p.cat] || "home"} plan is **${p.name}** — ${p.speed} for **$${p.monthly}/month**.`,
          {
            cards: [planCard({ ...p, cat: p.cat || cat || "fiber" })],
            chips: [
              link("Order " + p.name, "plans.html?plan=" + p.id),
              "Compare all plans",
            ],
          },
          { lastCat: cat || "fiber" },
        );
      }
      if (cat)
        return out(
          `Here are our **${catName[cat]}** plans:`,
          {
            cards: D.PLANS[cat].map((p) => planCard({ ...p, cat })),
            chips: [link("Order online", "plans.html"), "Find me a plan"],
          },
          { lastCat: cat },
        );
      return out(
        "We have plans for **home internet**, **mobile** and **business**. Which one are you interested in?",
        {
          chips: [
            "Home internet",
            "Mobile / SIM",
            "Business",
            "Find me a plan",
          ],
        },
      );
    }
    if (
      has(
        t,
        /^(home internet|mobile \/ sim|mobile|business|compare all plans|compare|all plans)$/,
      )
    ) {
      const cat = catFrom(t) || ctx.lastCat || "fiber";
      return out(
        `Here are our **${catName[cat]}** plans:`,
        {
          cards: D.PLANS[cat].map((p) => planCard({ ...p, cat })),
          chips: [link("Order online", "plans.html"), "Find me a plan"],
        },
        { lastCat: cat },
      );
    }
    if (has(t, /\b(business|enterprise|office|sla|sd-wan|company)\b/))
      return out(
        "**Hussain Business** offers dedicated fiber from 500 Mbps to 10 Gbps+, SD-WAN, managed Wi-Fi, cloud connect and 24/7 priority support with SLA targets.",
        {
          cards: D.PLANS.business.map((p) =>
            planCard({ ...p, cat: "business" }),
          ),
          chips: [
            link("Talk to Sales", "enterprise.html"),
            link("Business solutions", "business.html"),
          ],
        },
      );

    /* knowledge topics */
    for (const [re, text, action] of TOPICS)
      if (re.test(t))
        return out(text, {
          chips: [action, "Find me a plan", "Back to menu"].filter(Boolean),
        });
    if (
      has(
        t,
        /^(back to menu|menu|start over|restart|another one|try another city)$/,
      )
    )
      return t === "try another city"
        ? out(
            "Sure — which city?",
            { chips: ["Kabul", "Dubai", "London"] },
            { await: "city" },
          )
        : t === "another one"
          ? out(
              "What do you call a router that tells jokes? A wit-fi hotspot. 📡",
              { chips: MAIN_CHIPS },
            )
          : out("What would you like to do?", { chips: MAIN_CHIPS });

    return out(
      "I'm not completely sure I understood that. I can help with **plans & prices**, **coverage**, **slow internet**, **order tracking**, **eSIM, roaming and devices** — or connect you with a person.",
      { chips: [...MAIN_CHIPS], fallback: true },
    );
  }

  const API = {
    reply,
    recommend,
    norm,
    MAIN_CHIPS,
    greeting: () =>
      out(
        "Hi! 👋 I'm **Hussain**, Hussain's AI assistant. Ask me anything, or pick a quick option below.",
        { chips: MAIN_CHIPS },
      ),
  };
  if (typeof module === "object" && module.exports) module.exports = API;
  else root.SadamEngine = API;
})(typeof window !== "undefined" ? window : globalThis);
