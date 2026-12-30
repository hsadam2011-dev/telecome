/* Single source of demo data.
   - In the browser it becomes window.HUSSAIN_DATA, so plans / coverage / charts work
     even when the Node server is NOT running (just open index.html).
   - server.js require()s this same file, so the API returns identical data. */
(function (root) {
  const CITIES = [["Badakhshan","Afghanistan","Planned","Planned"],["Badghis","Afghanistan","Planned","Planned"],["Baghlan","Afghanistan","Planned","Planned"],["Balkh","Afghanistan","5G","Fiber"],["Bamyan","Afghanistan","Planned","Planned"],["Daykundi","Afghanistan","Planned","Planned"],["Farah","Afghanistan","Planned","Planned"],["Faryab","Afghanistan","Planned","Planned"],["Ghazni","Afghanistan","Planned","Planned"],["Ghor","Afghanistan","Planned","Planned"],["Helmand","Afghanistan","Planned","Planned"],["Herat","Afghanistan","5G","Fiber"],["Jowzjan","Afghanistan","Planned","Planned"],["Kabul","Afghanistan","5G","Fiber"],["Kandahar","Afghanistan","5G","Fiber"],["Kapisa","Afghanistan","Planned","Planned"],["Khost","Afghanistan","Planned","Planned"],["Kunar","Afghanistan","Planned","Planned"],["Kunduz","Afghanistan","Planned","Planned"],["Laghman","Afghanistan","Planned","Planned"],["Logar","Afghanistan","Planned","Planned"],["Nangarhar","Afghanistan","5G","Fiber"],["Nimruz","Afghanistan","Planned","Planned"],["Nuristan","Afghanistan","Planned","Planned"],["Paktia","Afghanistan","Planned","Planned"],["Paktika","Afghanistan","Planned","Planned"],["Panjshir","Afghanistan","Planned","Planned"],["Parwan","Afghanistan","Planned","Planned"],["Samangan","Afghanistan","Planned","Planned"],["Sar-e Pol","Afghanistan","Planned","Planned"],["Takhar","Afghanistan","Planned","Planned"],["Uruzgan","Afghanistan","Planned","Planned"],["Wardak","Afghanistan","Planned","Planned"],["Zabul","Afghanistan","Planned","Planned"],].map(([city, country, g5, fiber]) => ({ city, country, "5g": g5, fiber }));

  const PLANS = {
    fiber: [
      {
        id: "fiber-connect",
        name: "Connect",
        tag: "STARTER",
        speed: "Up to 50 Mbps",
        monthly: 19,
        yearly: 190,
        features: [
          "Up to 50 Mbps",
          "Unlimited browsing*",
          "Standard support",
          "Easy self-install",
        ],
      },
      {
        id: "fiber-accelerate",
        name: "Accelerate",
        tag: "POPULAR",
        speed: "Up to 300 Mbps",
        monthly: 39,
        yearly: 390,
        featured: true,
        features: [
          "Up to 300 Mbps",
          "Unlimited browsing*",
          "Priority support",
          "Wi-Fi 6 router included",
        ],
      },
      {
        id: "fiber-unleashed",
        name: "Unleashed",
        tag: "PREMIUM",
        speed: "Up to 1 Gbps",
        monthly: 69,
        yearly: 690,
        features: [
          "Up to 1 Gbps",
          "Unlimited browsing*",
          "Premium 24/7 support",
          "Mesh Wi-Fi 6E options",
        ],
      },
    ],
    mobile: [
      {
        id: "mobile-lite",
        name: "Lite",
        tag: "STARTER",
        speed: "10 GB 5G data",
        monthly: 12,
        yearly: 120,
        features: [
          "10 GB 5G data",
          "Unlimited calls & SMS",
          "Standard support",
          "eSIM ready",
        ],
      },
      {
        id: "mobile-plus",
        name: "Plus",
        tag: "POPULAR",
        speed: "60 GB 5G data",
        monthly: 25,
        yearly: 250,
        featured: true,
        features: [
          "60 GB 5G data",
          "Unlimited calls & SMS",
          "Roaming add-ons",
          "Priority 5G access",
        ],
      },
      {
        id: "mobile-max",
        name: "Max",
        tag: "PREMIUM",
        speed: "Unlimited 5G data",
        monthly: 45,
        yearly: 450,
        features: [
          "Unlimited 5G data*",
          "Unlimited calls & SMS",
          "Roaming included in zone 1",
          "Premium support",
        ],
      },
    ],
    business: [
      {
        id: "biz-team",
        name: "Team",
        tag: "SMALL BUSINESS",
        speed: "Up to 500 Mbps",
        monthly: 79,
        yearly: 790,
        features: [
          "Up to 500 Mbps symmetric",
          "Static IP",
          "Business support hours",
          "Managed router",
        ],
      },
      {
        id: "biz-growth",
        name: "Growth",
        tag: "POPULAR",
        speed: "Up to 2 Gbps",
        monthly: 199,
        yearly: 1990,
        featured: true,
        features: [
          "Up to 2 Gbps symmetric",
          "SD-WAN ready",
          "24/7 priority support",
          "99.95% SLA target",
        ],
      },
      {
        id: "biz-enterprise",
        name: "Enterprise",
        tag: "CUSTOM",
        speed: "10 Gbps+",
        monthly: 499,
        yearly: 4990,
        features: [
          "Dedicated fiber 10 Gbps+",
          "Private cloud connect",
          "Dedicated account team",
          "Custom SLA",
        ],
      },
    ],
  };

  const REGIONS = [
    { region: "Central Asia", status: "operational", latency: 22 },
    { region: "Middle East", status: "operational", latency: 18 },
    { region: "Europe", status: "operational", latency: 11 },
    { region: "North America", status: "operational", latency: 14 },
    { region: "South America", status: "degraded", latency: 41 },
    { region: "Africa", status: "operational", latency: 33 },
    { region: "Asia Pacific", status: "operational", latency: 16 },
  ];

  const H = [
    "00",
    "02",
    "04",
    "06",
    "08",
    "10",
    "12",
    "14",
    "16",
    "18",
    "20",
    "22",
  ];
  const STATS = {
    growth: {
      labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep"],
      values: [18, 24, 29, 38, 45, 56, 68, 79, 92],
    },
    traffic: {
      labels: ["Mobile", "Fiber", "Enterprise", "IoT"],
      values: [38, 32, 22, 8],
    },
    latency: {
      labels: ["4G", "Cable", "Hussain Fiber", "Hussain 5G", "Edge"],
      values: [48, 22, 6, 9, 3],
    },
    speed: {
      labels: ["Basic DSL", "Cable", "4G LTE", "Hussain 5G", "Hussain Fiber"],
      values: [25, 200, 90, 600, 1000],
    },
    uptime: {
      labels: ["Apr", "May", "Jun", "Jul", "Aug", "Sep"],
      values: [99.92, 99.95, 99.97, 99.93, 99.98, 99.96],
    },
    quality: {
      labels: [
        "Speed",
        "Latency",
        "Reliability",
        "Coverage",
        "Support",
        "Security",
      ],
      values: [95, 92, 96, 84, 90, 94],
    },
    devices: {
      labels: ["Phones", "Smart home", "Wearables", "Industrial", "Vehicles"],
      values: [46, 24, 12, 11, 7],
    },
    // --- new in v3 ---
    hourly: {
      labels: H,
      series: [
        {
          name: "Mobile",
          values: [22, 14, 10, 24, 52, 61, 68, 64, 70, 88, 96, 55],
        },
        {
          name: "Fiber",
          values: [48, 34, 24, 30, 46, 52, 58, 62, 74, 92, 100, 78],
        },
      ],
    },
    regions: {
      labels: [
        "Europe",
        "North America",
        "Asia Pacific",
        "Middle East",
        "Central Asia",
        "Africa",
        "South America",
      ],
      values: [420, 380, 340, 210, 160, 120, 90],
    },
    coverage: {
      labels: ["2020", "2021", "2022", "2023", "2024", "2025", "2026"],
      series: [
        {
          name: "5G population coverage %",
          values: [12, 24, 38, 52, 66, 78, 87],
        },
        { name: "Fiber homes passed %", values: [8, 15, 27, 39, 51, 63, 72] },
      ],
    },
    satisfaction: {
      labels: ["Q1", "Q2", "Q3", "Q4", "Q1 ’26", "Q2 ’26", "Q3 ’26"],
      values: [88, 90, 91, 93, 94, 96, 97],
      target: [90, 90, 90, 92, 92, 95, 95],
    },
    plansmix: {
      labels: ["Q1", "Q2", "Q3", "Q4", "Q1 ’26", "Q2 ’26"],
      series: [
        { name: "Starter", values: [40, 38, 35, 33, 30, 28] },
        { name: "Popular", values: [38, 41, 43, 44, 46, 47] },
        { name: "Premium", values: [22, 21, 22, 23, 24, 25] },
      ],
    },
    bubble: {
      points: [
        { label: "Kabul", x: 14, y: 520, r: 18 },
        { label: "Herat", x: 8, y: 900, r: 26 },
        { label: "Frankfurt", x: 6, y: 950, r: 30 },
        { label: "Mumbai", x: 19, y: 460, r: 34 },
        { label: "Lagos", x: 31, y: 240, r: 20 },
        { label: "Tokyo", x: 5, y: 980, r: 28 },
        { label: "São Paulo", x: 27, y: 330, r: 24 },
        { label: "Toronto", x: 9, y: 860, r: 16 },
      ],
    },
  };

  const DEVICES = [
    {
      id: "dev-router",
      name: "Hussain Wi-Fi 6E Router",
      price: 79,
      img: "hw",
      tag: "ROUTER",
      blurb: "Tri-band Wi-Fi 6E with built-in security and app control.",
      specs: [
        "Tri-band Wi-Fi 6E, up to 5.4 Gbps",
        "2.5 Gbps WAN + 4× Gigabit LAN",
        "Automatic firmware updates",
        "Parental controls & guest network",
      ],
    },
    {
      id: "dev-mesh",
      name: "Hussain Mesh Node (2-pack)",
      price: 129,
      img: "desk",
      tag: "MESH",
      blurb: "Blanket your whole home with fast, seamless Wi-Fi.",
      specs: [
        "Covers up to 400 m² with two nodes",
        "Seamless roaming between rooms",
        "Wired or wireless backhaul",
        "Plug-in setup in 5 minutes",
      ],
    },
    {
      id: "dev-hotspot",
      name: "Hussain 5G Pocket Hotspot",
      price: 99,
      img: "phone",
      tag: "HOTSPOT",
      blurb: "Take fast 5G with you — connect up to 20 devices.",
      specs: [
        "5G + Wi-Fi 6, up to 1.2 Gbps",
        "12-hour battery life",
        "eSIM + physical SIM",
        "Color touchscreen status display",
      ],
    },
    {
      id: "dev-esim",
      name: "eSIM Starter Kit",
      price: 5,
      img: "tech",
      tag: "eSIM",
      blurb: "Switch to Hussain in minutes — no plastic SIM needed.",
      specs: [
        "Instant activation by QR code",
        "Keep your current number",
        "Works with dual-SIM phones",
        "Roaming add-ons ready",
      ],
    },
  ];

  const SUPPORT_FAQ = [
    [
      "Internet",
      "My internet is slow — what should I do?",
      "Restart your router (unplug 30 seconds), test over a cable, move closer to the router and run the speed test on our home page. If it's still slow, ask Hussain or request a callback.",
    ],
    [
      "Internet",
      "How do I set up my router?",
      "Plug in power and the fiber cable, wait for the light to turn solid green, then follow the setup steps in the Hussain app or on the sticker under the router.",
    ],
    [
      "Internet",
      "How do I change my Wi-Fi name and password?",
      "Open the Hussain app → Wi-Fi → Edit network. Choose a name and a strong password of 12+ characters, then save.",
    ],
    [
      "Mobile",
      "How do I activate my eSIM?",
      "Go to Settings → Mobile data → Add eSIM and scan the QR code we send you. Activation usually takes under two minutes.",
    ],
    [
      "Mobile",
      "Can I keep my number?",
      "Yes. Choose 'Keep my number' when ordering; porting usually completes within one business day.",
    ],
    [
      "Mobile",
      "How does roaming work?",
      "Roaming add-ons are sold as regional packs. Max includes Zone 1 roaming; other plans can add a pack from the app.",
    ],
    [
      "Billing",
      "How do I change my plan?",
      "Plans can be changed at any time. Upgrades apply from your next billing cycle.",
    ],
    [
      "Billing",
      "Is there a contract?",
      "Plans are flexible with monthly or yearly billing. Yearly billing includes two months free.",
    ],
    [
      "Billing",
      "How do I cancel?",
      "Contact us by phone or email and we'll process cancellation at the end of your billing period. (Demo policy — replace with yours.)",
    ],
    [
      "Business",
      "Do you offer a service level agreement?",
      "Growth targets 99.95% and Enterprise has a custom SLA with a dedicated account team.",
    ],
    [
      "Business",
      "Can you connect several offices?",
      "Yes — private networking or SD-WAN over fiber, 5G or both. Talk to Sales for a design.",
    ],
    [
      "Account",
      "How do I track my order?",
      "Use 'Track order' in the support menu and enter your reference (for example ORD-1A2B3C).",
    ],
  ];

  /* demo order progress: derived from how old the order is */
  const STAGES = ["Received", "Confirmed", "Installation scheduled", "Active"];
  function orderStage(createdISO) {
    const mins = (Date.now() - new Date(createdISO).getTime()) / 60000;
    const stage = mins < 1 ? 0 : mins < 3 ? 1 : mins < 10 ? 2 : 3;
    return { stage, label: STAGES[stage], stages: STAGES };
  }

  const D = {
    CITIES,
    PLANS,
    REGIONS,
    STATS,
    DEVICES,
    SUPPORT_FAQ,
    orderStage,
    CONTACT: { email: "h.sadam2011@gmail.com", phone: "0708405090" },
  };
  if (typeof module === "object" && module.exports) module.exports = D;
  else root.HUSSAIN_DATA = D;
})(typeof window !== "undefined" ? window : globalThis);
