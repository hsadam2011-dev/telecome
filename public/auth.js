/* Hussain Auth (browser).
   - If the Node server is running, accounts live on the server (scrypt-hashed passwords, HttpOnly signed cookie).
   - If not, everything runs in "demo mode" inside this browser (localStorage) so the whole site still works.
     Demo mode is NOT secure storage — it exists so you can try the product without a backend. */
(function () {
  const Core = window.SadamAccount;
  const LS_USERS = "sadam_users",
    LS_SESSION = "sadam_session",
    LS_HINT = "sadam_hint";
  let mode = null;

  const read = (k, d) => {
    try {
      return JSON.parse(localStorage.getItem(k)) ?? d;
    } catch (e) {
      return d;
    }
  };
  const write = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  };

  async function detect() {
    if (mode) return mode;
    try {
      mode = sessionStorage.getItem("sadam_auth_mode");
    } catch (e) {}
    if (mode) return mode;
    try {
      const r = await fetch("/api/auth/me", { credentials: "same-origin" });
      mode = (r.headers.get("content-type") || "").includes("json")
        ? "server"
        : "local";
    } catch (e) {
      mode = "local";
    }
    try {
      sessionStorage.setItem("sadam_auth_mode", mode);
    } catch (e) {}
    return mode;
  }

  /* ---------- server mode ---------- */
  async function sfetch(url, body, method) {
    const opts = {
      credentials: "same-origin",
      method: method || (body === undefined ? "GET" : "POST"),
      headers: {},
    };
    if (body !== undefined) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }
    const r = await fetch(url, opts);
    let d = {};
    try {
      d = await r.json();
    } catch (e) {}
    return { ok: r.ok && d.ok !== false, status: r.status, ...d };
  }

  /* ---------- local (demo) mode ---------- */
  const enc = new TextEncoder();
  const hex = (buf) =>
    [...new Uint8Array(buf)]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  async function lhash(pw, salt) {
    if (window.crypto && crypto.subtle) {
      const key = await crypto.subtle.importKey(
        "raw",
        enc.encode(pw),
        "PBKDF2",
        false,
        ["deriveBits"],
      );
      return hex(
        await crypto.subtle.deriveBits(
          {
            name: "PBKDF2",
            salt: enc.encode(salt),
            iterations: 60000,
            hash: "SHA-256",
          },
          key,
          256,
        ),
      );
    }
    let h = 5381;
    const s = salt + pw;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return "weak" + (h >>> 0).toString(16);
  }
  const lsalt = () => hex(crypto.getRandomValues(new Uint8Array(12)));
  let users = read(LS_USERS, []);
  const persist = () => write(LS_USERS, users);
  let seeded = false;
  async function seedDemo() {
    if (seeded) return;
    seeded = true;
    if (users.some((u) => u.email === "demo@sadam.com")) return;
    const salt = lsalt();
    users.push(
      Core.newUser({
        name: "Alex Demo",
        email: "demo@sadam.com",
        phone: "0708405090",
        salt,
        hash: await lhash("Demo@1234", salt),
        id: "demo0000000a",
      }),
    );
    persist();
  }
  const fails = {};
  const lcurrent = () => {
    const s = read(LS_SESSION, null);
    if (!s || s.e < Date.now()) return null;
    const u = users.find((x) => x.id === s.u);
    return u && u.ver === s.v ? u : null;
  };
  const lsession = (u, days) =>
    write(LS_SESSION, { u: u.id, v: u.ver, e: Date.now() + days * 86400000 });

  /* ---------- public API ---------- */
  const hint = (u) => {
    if (u) write(LS_HINT, { i: u.initials, n: u.name.split(" ")[0] });
    else
      try {
        localStorage.removeItem(LS_HINT);
      } catch (e) {}
  };

  const Auth = {
    detect,
    mode: () => mode,
    async me() {
      if ((await detect()) === "server") {
        const r = await sfetch("/api/auth/me");
        hint(r.ok ? r.user : null);
        return r.ok ? r.user : null;
      }
      await seedDemo();
      const u = lcurrent();
      hint(u ? Core.publicUser(u) : null);
      return u ? Core.publicUser(u) : null;
    },
    async signup(b) {
      if ((await detect()) === "server") {
        const r = await sfetch("/api/auth/signup", b);
        if (r.ok) hint(r.user);
        return r;
      }
      await seedDemo();
      const err = Core.validateSignup(b);
      if (err) return { ok: false, error: err };
      const email = String(b.email).trim().toLowerCase();
      if (users.some((u) => u.email === email))
        return {
          ok: false,
          error: "An account with this email already exists. Try signing in.",
        };
      const salt = lsalt(),
        u = Core.newUser({
          name: b.name,
          email,
          phone: b.phone,
          salt,
          hash: await lhash(String(b.password), salt),
        });
      users.push(u);
      persist();
      lsession(u, 7);
      hint(Core.publicUser(u));
      return { ok: true, user: Core.publicUser(u) };
    },
    async login(email, password, remember) {
      email = String(email || "")
        .trim()
        .toLowerCase();
      if ((await detect()) === "server") {
        const r = await sfetch("/api/auth/login", {
          email,
          password,
          remember: !!remember,
        });
        if (r.ok) hint(r.user);
        return r;
      }
      await seedDemo();
      const f = fails[email] || { n: 0, t: 0 };
      if (f.n >= 5 && Date.now() - f.t < 30000)
        return {
          ok: false,
          error: "Too many attempts. Please wait 30 seconds and try again.",
        };
      const u = users.find((x) => x.email === email);
      if (!u || (await lhash(String(password), u.salt)) !== u.hash) {
        fails[email] = { n: f.n + 1, t: Date.now() };
        return { ok: false, error: "Incorrect email or password." };
      }
      delete fails[email];
      lsession(u, remember ? 30 : 1);
      hint(Core.publicUser(u));
      return { ok: true, user: Core.publicUser(u) };
    },
    async logout() {
      hint(null);
      if ((await detect()) === "server") return sfetch("/api/auth/logout", {});
      try {
        localStorage.removeItem(LS_SESSION);
      } catch (e) {}
      return { ok: true };
    },
    async logoutAll() {
      if ((await detect()) === "server") {
        hint(null);
        return sfetch("/api/auth/logout-all", {});
      }
      const u = lcurrent();
      if (u) {
        u.ver += 1;
        persist();
      }
      try {
        localStorage.removeItem(LS_SESSION);
      } catch (e) {}
      hint(null);
      return { ok: true, message: "Signed out everywhere." };
    },
    async forgot(email) {
      if ((await detect()) === "server")
        return sfetch("/api/auth/forgot", { email });
      return {
        ok: true,
        message:
          "If an account exists for that email, a reset link has been sent. (Demo: no email is actually sent.)",
      };
    },
    async dashboard() {
      if ((await detect()) === "server") return sfetch("/api/me/dashboard");
      await seedDemo();
      const u = lcurrent();
      if (!u) return { ok: false, status: 401, error: "Please sign in." };
      return { ok: true, user: Core.publicUser(u), data: Core.genDashboard(u) };
    },
    async action(type, payload) {
      if ((await detect()) === "server")
        return sfetch("/api/me/action", { type, payload });
      const u = lcurrent();
      if (!u) return { ok: false, status: 401, error: "Please sign in." };
      const r = Core.act(u, type, payload || {});
      if (!r.ok) return r;
      persist();
      return { ...r, user: Core.publicUser(u), data: Core.genDashboard(u) };
    },
    async changePassword(current, next) {
      if ((await detect()) === "server")
        return sfetch("/api/auth/password", { current, next });
      const u = lcurrent();
      if (!u) return { ok: false, error: "Please sign in." };
      if ((await lhash(String(current), u.salt)) !== u.hash)
        return { ok: false, error: "Your current password is incorrect." };
      if (String(next).length < 8 || !/[A-Za-z]/.test(next) || !/\d/.test(next))
        return {
          ok: false,
          error:
            "New password must be 8+ characters with a letter and a number.",
        };
      u.salt = lsalt();
      u.hash = await lhash(String(next), u.salt);
      u.ver += 1;
      persist();
      lsession(u, 7);
      return { ok: true, message: "Password changed." };
    },
    async deleteAccount(password) {
      if ((await detect()) === "server") {
        const r = await sfetch("/api/auth/delete", { password });
        if (r.ok) hint(null);
        return r;
      }
      const u = lcurrent();
      if (!u) return { ok: false, error: "Please sign in." };
      if ((await lhash(String(password), u.salt)) !== u.hash)
        return { ok: false, error: "Password is incorrect." };
      users = users.filter((x) => x.id !== u.id);
      persist();
      try {
        localStorage.removeItem(LS_SESSION);
      } catch (e) {}
      hint(null);
      return { ok: true, message: "Your account has been deleted." };
    },
    goto(href) {
      const a = document.createElement("a");
      a.href = href;
      document.body.appendChild(a);
      a.click();
      a.remove();
    },
    safeNext(v) {
      return /^[a-z0-9-]+\.html(#[\w-]*)?$/i.test(v || "")
        ? v
        : "dashboard.html";
    },
  };

  /* ---------- nav: Sign in button ⇄ user menu ---------- */
  function drawNav(h) {
    const slot = document.getElementById("navAuth");
    if (!slot) return;
    if (!h) {
      slot.innerHTML =
        '<a class="btn sm secondary" href="signin.html">Sign in</a>';
      return;
    }
    slot.innerHTML = `<div class="userchip"><button class="avatar" aria-haspopup="true" aria-label="Account menu">${h.i}</button>
      <div class="usermenu"><b>Hi, ${String(h.n).replace(/[<>&]/g, "")}</b><a href="dashboard.html">▦ Dashboard</a><a href="dashboard.html#offers">★ Offers</a><a href="dashboard.html#support">? Support</a><button data-signout>⎋ Sign out</button></div></div>`;
    slot.querySelector("[data-signout]").onclick = async () => {
      await Auth.logout();
      window.toast && toast("Signed out. See you soon!");
      setTimeout(() => (location.href = "index.html"), 500);
    };
  }
  drawNav(read(LS_HINT, null));
  Auth.me()
    .then((u) => drawNav(u ? { i: u.initials, n: u.name.split(" ")[0] } : null))
    .catch(() => {});
  Auth.drawNav = drawNav;
  window.SadamAuth = Auth;
})();
