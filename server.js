const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 3000;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "sadam-admin";
const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_DIR = path.join(__dirname, "data");
const DB_FILE = path.join(DATA_DIR, "submissions.json");

fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(
    DB_FILE,
    JSON.stringify(
      { contacts: [], sales: [], newsletter: [], orders: [], callbacks: [] },
      null,
      2,
    ),
  );
}

const D = require("./public/data.js");
const { PLANS, CITIES, REGIONS, STATS } = D;
const Engine = require("./public/assistant-engine.js");
const Account = require("./public/account-core.js");
const ALL_PLANS = Object.values(PLANS).flat();

let queue = Promise.resolve();
function readDb() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
  } catch {
    return { contacts: [], sales: [], newsletter: [], orders: [] };
  }
}
function save(collection, record) {
  queue = queue.then(
    () =>
      new Promise((resolve) => {
        const db = readDb();
        db[collection] = db[collection] || [];
        db[collection].push(record);
        fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), () => resolve());
      }),
  );
  return queue;
}
const ref = (p) =>
  p + "-" + crypto.randomBytes(3).toString("hex").toUpperCase();

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
};
const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};
function send(res, status, body, headers = {}) {
  res.writeHead(status, { ...SECURITY_HEADERS, ...headers });
  res.end(body);
}
function json(res, status, data, extra = {}) {
  send(res, status, JSON.stringify(data), {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    ...extra,
  });
}
function readBody(req, limit = 100 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) {
        reject(Object.assign(new Error("Payload too large"), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}
async function readJson(req) {
  const raw = await readBody(req);
  try {
    return raw ? JSON.parse(raw) : {};
  } catch {
    throw Object.assign(new Error("Invalid JSON"), { status: 400 });
  }
}
const hits = new Map();
function limited(ip, key, max, windowMs) {
  const k = ip + key,
    now = Date.now();
  const arr = (hits.get(k) || []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(k, arr);
  return arr.length > max;
}
setInterval(() => hits.clear(), 10 * 60 * 1000).unref();

const clean = (v, max = 500) =>
  String(v ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, max);
const isEmail = (v) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && v.length <= 254;
function fail(res, msg, status = 400) {
  json(res, status, { ok: false, error: msg });
}

const live = { throughput: 640, latency: 12, users: 18400 };
function tickLive() {
  live.throughput = Math.max(
    380,
    Math.min(980, live.throughput + (Math.random() - 0.5) * 70),
  );
  live.latency = Math.max(
    6,
    Math.min(26, live.latency + (Math.random() - 0.5) * 3),
  );
  live.users = Math.max(
    12000,
    Math.min(26000, live.users + Math.round((Math.random() - 0.5) * 600)),
  );
}

async function askClaude(message, history) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key || typeof fetch !== "function") return null;
  const kb = JSON.stringify({
    plans: PLANS,
    contact: D.CONTACT,
    devices: D.DEVICES.map((d) => ({ name: d.name, price: d.price })),
  });
  const system =
    "You are Hussain, the friendly customer assistant for Hussain, a (demo) telecom brand offering home fiber, 5G mobile, business connectivity, cloud, IoT and security. " +
    "Answer in at most 4 short sentences, using only this data when quoting prices: " +
    kb +
    ". Contact email and phone are in the data. " +
    "If you don't know, say so and offer a callback or the contact details. Never invent prices, coverage or policies. All figures are demo data.";
  const msgs = [
    ...(Array.isArray(history) ? history : []).slice(-8).map((m) => ({
      role: m.role === "user" ? "user" : "assistant",
      content: String(m.text || "").slice(0, 600),
    })),
    { role: "user", content: message },
  ];
  const clean2 = msgs.filter(
    (m, i) =>
      m.content && (i === 0 ? m.role === "user" : m.role !== msgs[i - 1].role),
  );
  if (!clean2.length || clean2[0].role !== "user")
    clean2.unshift({ role: "user", content: message });
  try {
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 12000);
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: ctrl.signal,
      headers: {
        "content-type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
        max_tokens: 400,
        system,
        messages: clean2,
      }),
    });
    clearTimeout(to);
    if (!r.ok) return null;
    const d = await r.json();
    return (
      (d.content || [])
        .filter((c) => c.type === "text")
        .map((c) => c.text)
        .join("\n")
        .trim() || null
    );
  } catch {
    return null;
  }
}

const USERS_FILE = path.join(DATA_DIR, "users.json");
const SECRET_FILE = path.join(DATA_DIR, ".secret");
let users = [];
try {
  users = JSON.parse(fs.readFileSync(USERS_FILE, "utf8")).users || [];
} catch {
  users = [];
}
const SECRET =
  process.env.SESSION_SECRET ||
  (() => {
    try {
      return fs.readFileSync(SECRET_FILE, "utf8").trim();
    } catch {}
    const k = crypto.randomBytes(32).toString("hex");
    try {
      fs.writeFileSync(SECRET_FILE, k, { mode: 0o600 });
    } catch {}
    return k;
  })();
let uq = Promise.resolve();
function saveUsers() {
  uq = uq.then(
    () =>
      new Promise((resolve) => {
        const tmp = USERS_FILE + ".tmp";
        fs.writeFile(
          tmp,
          JSON.stringify({ users }, null, 2),
          { mode: 0o600 },
          (e) => (e ? resolve() : fs.rename(tmp, USERS_FILE, () => resolve())),
        );
      }),
  );
  return uq;
}
const scrypt = (pw, salt) =>
  new Promise((resolve, reject) =>
    crypto.scrypt(pw, salt, 64, { N: 16384, r: 8, p: 1 }, (e, k) =>
      e ? reject(e) : resolve(k.toString("hex")),
    ),
  );
async function makeHash(pw) {
  const salt = crypto.randomBytes(16).toString("hex");
  return { salt, hash: await scrypt(pw, salt) };
}
async function checkPw(user, pw) {
  const salt = user ? user.salt : "0".repeat(32),
    h = await scrypt(String(pw), salt);
  if (!user) return false;
  const a = Buffer.from(h, "hex"),
    b = Buffer.from(user.hash, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const sign = (payload) =>
  crypto.createHmac("sha256", SECRET).update(payload).digest("base64url");
function makeToken(user, days) {
  const p = b64({ u: user.id, v: user.ver, e: Date.now() + days * 86400000 });
  return p + "." + sign(p);
}
function readCookie(req, name) {
  const m = (req.headers.cookie || "")
    .split(/;\s*/)
    .find((c) => c.startsWith(name + "="));
  return m ? m.slice(name.length + 1) : "";
}
function userFrom(req) {
  const t = readCookie(req, "sadam_session");
  const [p, sig] = t.split(".");
  if (!p || !sig) return null;
  const good = sign(p);
  if (
    sig.length !== good.length ||
    !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))
  )
    return null;
  let d;
  try {
    d = JSON.parse(Buffer.from(p, "base64url").toString());
  } catch {
    return null;
  }
  if (!d.e || d.e < Date.now()) return null;
  const u = users.find((x) => x.id === d.u);
  return u && u.ver === d.v ? u : null;
}
const cookie = (value, maxAgeSec) =>
  "sadam_session=" +
  value +
  "; Path=/; HttpOnly; SameSite=Lax" +
  (maxAgeSec !== undefined ? "; Max-Age=" + maxAgeSec : "") +
  (process.env.COOKIE_SECURE ? "; Secure" : "");
const setSession = (user, days, remember) => ({
  "Set-Cookie": cookie(
    makeToken(user, days),
    remember ? days * 86400 : undefined,
  ),
});

(async () => {
  if (users.some((u) => u.email === "demo@sadam.com")) return;
  const { salt, hash } = await makeHash("Demo@1234");
  const u = Account.newUser({
    name: "Alex Demo",
    email: "demo@sadam.com",
    phone: "0708405090",
    salt,
    hash,
    id: crypto.randomBytes(6).toString("hex"),
    planId: "fiber-accelerate",
  });
  users.push(u);
  saveUsers();
})();

async function authRoutes(req, res, url, ip) {
  const p = url.pathname,
    m = req.method;
  if (m === "GET" && p === "/api/auth/me") {
    const u = userFrom(req);
    return u
      ? json(res, 200, { ok: true, user: Account.publicUser(u) })
      : json(res, 401, { ok: false, error: "Not signed in" });
  }
  if (m === "GET" && p === "/api/me/dashboard") {
    const u = userFrom(req);
    if (!u) return fail(res, "Please sign in.", 401);
    return json(res, 200, {
      ok: true,
      user: Account.publicUser(u),
      data: Account.genDashboard(u),
    });
  }
  if (m !== "POST") return fail(res, "Not found", 404);
  if (!String(req.headers["content-type"] || "").includes("application/json"))
    return fail(res, "Expected JSON", 415);
  const b = await readJson(req);

  if (p === "/api/auth/signup") {
    if (limited(ip, "signup", 6, 10 * 60_000))
      return fail(
        res,
        "Too many sign-ups from your network. Please try again later.",
        429,
      );
    const err = Account.validateSignup(b);
    if (err) return fail(res, err);
    const email = String(b.email).trim().toLowerCase();
    if (users.some((u) => u.email === email))
      return fail(
        res,
        "An account with this email already exists. Try signing in.",
        409,
      );
    const { salt, hash } = await makeHash(String(b.password));
    const user = Account.newUser({
      name: b.name,
      email,
      phone: b.phone,
      salt,
      hash,
      id: crypto.randomBytes(6).toString("hex"),
    });
    users.push(user);
    await saveUsers();
    return json(
      res,
      201,
      { ok: true, user: Account.publicUser(user) },
      setSession(user, 7, false),
    );
  }
  if (p === "/api/auth/login") {
    const email = clean(b.email, 254).toLowerCase();
    if (limited(ip, "login:" + email, 8, 5 * 60_000))
      return fail(
        res,
        "Too many attempts. Please wait a few minutes and try again.",
        429,
      );
    const user = users.find((u) => u.email === email),
      ok = await checkPw(user, b.password || "");
    if (!ok) return fail(res, "Incorrect email or password.", 401);
    return json(
      res,
      200,
      { ok: true, user: Account.publicUser(user) },
      setSession(user, b.remember ? 30 : 1, !!b.remember),
    );
  }
  if (p === "/api/auth/logout")
    return json(res, 200, { ok: true }, { "Set-Cookie": cookie("", 0) });
  if (p === "/api/auth/forgot") {
    if (limited(ip, "forgot", 5, 10 * 60_000))
      return fail(res, "Too many requests. Please try again later.", 429);
    return json(res, 200, {
      ok: true,
      message:
        "If an account exists for that email, a reset link has been sent. (Demo: no email is actually sent.)",
    });
  }

  const user = userFrom(req);
  if (!user) return fail(res, "Please sign in.", 401);
  if (p === "/api/auth/password") {
    if (limited(ip, "pw:" + user.id, 6, 10 * 60_000))
      return fail(res, "Too many attempts. Please try later.", 429);
    if (!(await checkPw(user, b.current || "")))
      return fail(res, "Your current password is incorrect.", 403);
    const np = String(b.next || "");
    if (
      np.length < 8 ||
      np.length > 128 ||
      !/[A-Za-z]/.test(np) ||
      !/\d/.test(np)
    )
      return fail(
        res,
        "New password must be 8+ characters with a letter and a number.",
      );
    const h = await makeHash(np);
    user.salt = h.salt;
    user.hash = h.hash;
    user.ver += 1;
    await saveUsers();
    return json(
      res,
      200,
      {
        ok: true,
        message: "Password changed. Other devices have been signed out.",
      },
      setSession(user, 7, false),
    );
  }
  if (p === "/api/auth/delete") {
    if (!(await checkPw(user, b.password || "")))
      return fail(res, "Password is incorrect.", 403);
    users = users.filter((u) => u.id !== user.id);
    await saveUsers();
    return json(
      res,
      200,
      { ok: true, message: "Your account has been deleted." },
      { "Set-Cookie": cookie("", 0) },
    );
  }
  if (p === "/api/auth/logout-all") {
    user.ver += 1;
    await saveUsers();
    return json(
      res,
      200,
      { ok: true, message: "Signed out everywhere." },
      { "Set-Cookie": cookie("", 0) },
    );
  }
  if (p === "/api/me/action") {
    const r = Account.act(
      user,
      String(b.type || ""),
      b.payload && typeof b.payload === "object" ? b.payload : {},
    );
    if (!r.ok) return fail(res, r.error, 400);
    await saveUsers();
    return json(res, 200, {
      ...r,
      user: Account.publicUser(user),
      data: Account.genDashboard(user),
    });
  }
  return fail(res, "Not found", 404);
}

async function api(req, res, url) {
  const ip = req.socket.remoteAddress || "x";
  const p = url.pathname;
  const m = req.method;

  if (p.startsWith("/api/auth/") || p.startsWith("/api/me/"))
    return authRoutes(req, res, url, ip);
  if (m === "GET" && p === "/api/health")
    return json(res, 200, {
      ok: true,
      service: "sadam",
      time: new Date().toISOString(),
    });
  if (m === "GET" && p === "/api/plans")
    return json(res, 200, { ok: true, plans: PLANS });
  if (m === "GET" && p === "/api/stats")
    return json(res, 200, { ok: true, stats: STATS });
  if (m === "GET" && p === "/api/stats/live") {
    tickLive();
    return json(res, 200, { ok: true, ...live, time: Date.now() });
  }
  if (m === "GET" && p === "/api/status") {
    const degraded = REGIONS.some((r) => r.status !== "operational");
    return json(res, 200, {
      ok: true,
      overall: degraded ? "partial" : "operational",
      regions: REGIONS,
      updated: new Date().toISOString(),
    });
  }
  if (m === "GET" && p === "/api/coverage") {
    const q = clean(url.searchParams.get("q"), 80).toLowerCase();
    if (!q) return json(res, 200, { ok: true, results: CITIES });
    const results = CITIES.filter((c) =>
      (c.city + " " + c.country).toLowerCase().includes(q),
    );
    return json(res, 200, { ok: true, results });
  }

  const om = p.match(/^\/api\/orders\/([A-Za-z]{2,4}-[A-Fa-f0-9]{6})$/);
  if (m === "GET" && om) {
    const id = om[1].toUpperCase(),
      db = readDb();
    const rec = ["orders", "sales", "contacts", "callbacks"]
      .flatMap((k) => (db[k] || []).map((r) => ({ ...r, kind: k })))
      .find((r) => r.id === id);
    if (!rec) return fail(res, "No request found with that reference.", 404);
    const st = D.orderStage(rec.at);
    const plan =
      rec.planId &&
      Object.values(PLANS)
        .flat()
        .find((x) => x.id === rec.planId);
    return json(res, 200, {
      ok: true,
      id,
      kind: rec.kind,
      plan: plan ? plan.name : null,
      created: rec.at,
      stage: st.stage,
      label: st.label,
      stages: st.stages,
    });
  }

  if (p === "/api/ping") return json(res, 200, { ok: true, t: Date.now() });
  if (m === "GET" && p === "/api/download") {
    const bytes = Math.min(
      Math.max(parseInt(url.searchParams.get("bytes"), 10) || 1e6, 1e4),
      25e6,
    );
    res.writeHead(200, {
      ...SECURITY_HEADERS,
      "Content-Type": "application/octet-stream",
      "Content-Length": bytes,
      "Cache-Control": "no-store",
    });
    const chunk = crypto.randomBytes(64 * 1024);
    let sent = 0;
    const write = () => {
      while (sent < bytes) {
        const n = Math.min(chunk.length, bytes - sent);
        sent += n;
        if (!res.write(chunk.subarray(0, n))) return res.once("drain", write);
      }
      res.end();
    };
    return write();
  }
  if (m === "POST" && p === "/api/upload") {
    let n = 0;
    await new Promise((resolve) => {
      req.on("data", (c) => (n += c.length));
      req.on("end", resolve);
      req.on("error", resolve);
    });
    return json(res, 200, { ok: true, received: n });
  }

  if (m === "POST") {
    if (limited(ip, "post" + p, p === "/api/assistant" ? 60 : 20, 60_000))
      return fail(
        res,
        "Too many requests. Please wait a minute and try again.",
        429,
      );
    const b = await readJson(req);
    if (p === "/api/assistant") {
      const message = clean(b.message, 500);
      if (!message) return fail(res, "Empty message");
      const r = Engine.reply(
        message,
        b.ctx && typeof b.ctx === "object" ? b.ctx : {},
      );
      let source = "local";
      if (r.fallback) {
        const txt = await askClaude(message, b.history);
        if (txt) {
          r.text = txt;
          source = "claude";
        }
      }
      return json(res, 200, { ok: true, source, reply: r });
    }
    if (clean(b.website)) return json(res, 200, { ok: true });
    if (p === "/api/callback") {
      const rec = {
        id: ref("CB"),
        name: clean(b.name, 100),
        phone: clean(b.phone, 30),
        time: clean(b.time, 40),
        topic: clean(b.topic, 80),
        at: new Date().toISOString(),
      };
      if (!rec.name || !/^[+\d][\d\s().-]{5,}$/.test(rec.phone))
        return fail(res, "Please enter your name and a valid phone number.");
      await save("callbacks", rec);
      return json(res, 201, {
        ok: true,
        id: rec.id,
        message:
          "Callback requested. We'll call " +
          rec.phone +
          (rec.time ? " (" + rec.time + ")" : "") +
          ". Reference: " +
          rec.id,
      });
    }

    if (p === "/api/contact") {
      const rec = {
        id: ref("MSG"),
        name: clean(b.name, 100),
        email: clean(b.email, 254),
        interest: clean(b.interest, 60),
        message: clean(b.message, 2000),
        at: new Date().toISOString(),
      };
      if (!rec.name || !isEmail(rec.email) || rec.message.length < 5)
        return fail(
          res,
          "Please provide your name, a valid email and a message.",
        );
      await save("contacts", rec);
      return json(res, 201, {
        ok: true,
        id: rec.id,
        message:
          "Thanks " +
          rec.name.split(" ")[0] +
          "! Your message was received. Reference: " +
          rec.id,
      });
    }
    if (p === "/api/sales") {
      const rec = {
        id: ref("LEAD"),
        name: clean(b.name, 100),
        email: clean(b.email, 254),
        company: clean(b.company, 120),
        size: clean(b.size, 40),
        message: clean(b.message, 2000),
        at: new Date().toISOString(),
      };
      if (!rec.name || !isEmail(rec.email) || !rec.company)
        return fail(res, "Please provide your name, work email and company.");
      await save("sales", rec);
      return json(res, 201, {
        ok: true,
        id: rec.id,
        message:
          "Thanks! A solutions specialist will contact you. Reference: " +
          rec.id,
      });
    }
    if (p === "/api/newsletter") {
      const email = clean(b.email, 254).toLowerCase();
      if (!isEmail(email))
        return fail(res, "Please enter a valid email address.");
      const db = readDb();
      if ((db.newsletter || []).some((x) => x.email === email))
        return json(res, 200, {
          ok: true,
          message: "You're already subscribed. Thank you!",
        });
      await save("newsletter", { email, at: new Date().toISOString() });
      return json(res, 201, {
        ok: true,
        message: "You're subscribed. Welcome to the connected world!",
      });
    }
    if (p === "/api/orders") {
      const plan = ALL_PLANS.find((x) => x.id === clean(b.planId, 40));
      const billing = b.billing === "yearly" ? "yearly" : "monthly";
      const rec = {
        id: ref("ORD"),
        planId: plan && plan.id,
        billing,
        name: clean(b.name, 100),
        email: clean(b.email, 254),
        phone: clean(b.phone, 30),
        address: clean(b.address, 250),
        at: new Date().toISOString(),
      };
      if (!plan) return fail(res, "Please choose a valid plan.");
      if (!rec.name || !isEmail(rec.email) || !rec.address)
        return fail(res, "Please provide your name, email and address.");
      await save("orders", rec);
      return json(res, 201, {
        ok: true,
        id: rec.id,
        message:
          "Order request received for " +
          plan.name +
          " (" +
          billing +
          "). Reference: " +
          rec.id +
          ". Demo only — no payment was taken.",
      });
    }
    return fail(res, "Not found", 404);
  }

  if (m === "GET" && p === "/api/admin/submissions") {
    const token = req.headers["x-admin-token"] || "";
    const ok =
      token.length === ADMIN_TOKEN.length &&
      crypto.timingSafeEqual(Buffer.from(token), Buffer.from(ADMIN_TOKEN));
    if (!ok) return fail(res, "Unauthorized", 401);
    return json(res, 200, { ok: true, ...readDb() });
  }
  return fail(res, "Not found", 404);
}

function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith("/")) rel += "index.html";
  let file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!file.startsWith(PUBLIC_DIR)) return send(res, 403, "Forbidden");
  if (!path.extname(file) && fs.existsSync(file + ".html")) file += ".html";
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) {
      const nf = path.join(PUBLIC_DIR, "404.html");
      return fs.readFile(nf, (e, data) =>
        send(res, 404, e ? "Not found" : data, {
          "Content-Type": "text/html; charset=utf-8",
        }),
      );
    }
    const ext = path.extname(file).toLowerCase();
    const cache = ext === ".html" ? "no-cache" : "public, max-age=3600";
    res.writeHead(200, {
      ...SECURITY_HEADERS,
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Content-Length": st.size,
      "Cache-Control": cache,
    });
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname.startsWith("/api/")) return await api(req, res, url);
    if (req.method !== "GET" && req.method !== "HEAD")
      return send(res, 405, "Method not allowed");
    serveStatic(req, res, url);
  } catch (err) {
    if (!res.headersSent)
      json(res, err.status || 500, {
        ok: false,
        error: err.status ? err.message : "Server error",
      });
    if (!err.status) console.error(err);
  }
});

server.listen(PORT, () => {
  console.log("HUSSAIN running →  http://localhost:" + PORT);
  console.log(
    "Admin data:       GET /api/admin/submissions  (header x-admin-token)",
  );
});
