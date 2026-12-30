/* Shared header + footer. Edit links here once and every page updates. */
(function () {
  const SERVICES = [
    ["5g.html", '', "5G Mobile Network"],
    ["fiber.html", '', "Fiber Internet"],
    ["business.html", '', "Business Solutions"],
    ["cloud.html", '', "Cloud Connectivity"],
    ["iot.html", '', "Smart IoT"],
    ["security.html", '', "Network Security"],
  ];
  const page = location.pathname.split("/").pop() || "index.html";
  const on = (...names) => (names.includes(page) ? " active" : "");

  const header = `
  <div id="scrollbar"></div>
  <header class="nav-shell" id="navShell">
    <nav class="topbar wrap">
      <a class="logo" href="index.html"><span class="logo-mark">⌁</span><span>HUSSAIN<small class="tel">TELECOM</small></span></a>
      <div class="navlinks" id="navlinks">
        <a href="about.html" class="${on("about.html").trim()}">About</a>
        <div class="dd">
          <a href="services.html" class="${on("services.html", ...SERVICES.map((s) => s[0])).trim()}">Services ▾</a>
          <div class="dd-menu">
            ${SERVICES.map((s) => `<a href="${s[0]}">${s[2]}</a>`).join("")}
          </div>
        </div>
        <a href="plans.html" class="${on("plans.html").trim()}">Plans</a>
        <a href="coverage.html" class="${on("coverage.html").trim()}">Coverage</a>
        <a href="support.html" class="${on("support.html").trim()}">Support</a>
        <a href="assistant.html" class="${on("assistant.html").trim()}">Hussain AI<span class="newtag">NEW</span></a>
        <div class="dd">
          <a href="network.html" class="${on("network.html", "enterprise.html", "journal.html", "contact.html").trim()}">More ▾</a>
          <div class="dd-menu">
            <a href="network.html">Network status</a><a href="enterprise.html">Enterprise</a><a href="journal.html">Insights</a><a href="contact.html">Contact</a>
          </div>
        </div>
        <div class="navtools">
          <div class="themewrap"><button class="iconbtn" aria-label="Change colour theme" aria-haspopup="true">Theme</button>
            <div class="thememenu"><b>Colour theme</b>${Object.entries(
              window.SadamTheme.themes,
            )
              .map(
                ([k, v]) =>
                  `<button data-theme="${k}" class="${k === window.SadamTheme.current() ? "on" : ""}"><i class="sw2" style="background:linear-gradient(135deg,${v.sw[0]},${v.sw[1]})"></i>${v.label}</button>`,
              )
              .join("")}</div></div>
          <button class="iconbtn" data-search aria-label="Search the site">Search <kbd>Ctrl K</kbd></button>
          <span id="navAuth"><a class="btn sm secondary" href="signin.html">Sign in</a></span>
          <a class="btn sm" href="plans.html">Get Connected ↗</a>
        </div>
      </div>
      <button class="menu" id="menu" aria-label="Toggle menu" aria-expanded="false">☰</button>
    </nav>
  </header>`;

  const footer = `
  <footer class="footer">
    <div class="wrap">
      <div class="footer-links">
        <div>
          <a class="logo" href="index.html"><span class="logo-mark">⌁</span><span>HUSSAIN.</span></a>
          <p>Connecting people. Empowering possibilities. Building tomorrow.</p>
          <div class="foot-contact"><a href="mailto:sadaminfo@gmail.com">✉ sadaminfo@gmail.com</a><a href="tel:0708405090">☎ 0708405090</a></div>
        </div>
        <div><h4>Company</h4><a href="about.html">About Us</a><a href="about.html#vision">Our Mission</a><a href="journal.html">Insights</a><a href="contact.html">Contact</a></div>
        <div><h4>Solutions</h4><a href="5g.html">5G Mobile</a><a href="fiber.html">Fiber Internet</a><a href="business.html">Business</a><a href="cloud.html">Cloud</a></div>
        <div><h4>Explore</h4><a href="plans.html">Plans</a><a href="coverage.html">Coverage</a><a href="network.html">Network Status</a><a href="enterprise.html">Enterprise</a><a href="support.html">Support</a><a href="assistant.html">Hussain AI</a><a href="signin.html">Sign in</a></div>
        <div><h4>Innovation</h4><a href="innovation-iot.html">Intelligent IoT</a><a href="innovation-immersive.html">Immersive</a><a href="innovation-edge.html">Edge Computing</a><a href="security.html">Security</a></div>
      </div>
      <div class="footer-bottom">
        © <span id="year"></span> Hussain Telecom. Concept website / demo brand. All figures, plans, testimonials and coverage visuals are illustrative.
        &nbsp;·&nbsp;<a href="privacy.html" style="display:inline">Privacy</a>&nbsp;·&nbsp;<a href="terms.html" style="display:inline">Terms</a>
      </div>
    </div>
  </footer>
  <button id="toTop" aria-label="Back to top">↑</button>
  <div class="toast" id="toast" role="status"></div>`;

  const h = document.getElementById("site-header");
  const f = document.getElementById("site-footer");
  if (h) h.outerHTML = header;
  if (f) f.outerHTML = footer;
  document.getElementById("year").textContent = new Date().getFullYear();

  /* nav behaviour */
  const shell = document.getElementById("navShell");
  const nav = document.getElementById("navlinks");
  const menu = document.getElementById("menu");
  menu.onclick = () => {
    const open = nav.classList.toggle("open");
    menu.setAttribute("aria-expanded", open);
    shell.classList.toggle("scrolled", open || scrollY > 30);
  };
  nav
    .querySelectorAll("a")
    .forEach((a) =>
      a.addEventListener("click", () => nav.classList.remove("open")),
    );

  const bar = document.getElementById("scrollbar");
  const toTop = document.getElementById("toTop");
  const onScroll = () => {
    shell.classList.toggle(
      "scrolled",
      scrollY > 30 || nav.classList.contains("open"),
    );
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = (max > 0 ? (scrollY / max) * 100 : 0) + "%";
    toTop.classList.toggle("show", scrollY > 700);
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  toTop.onclick = () => scrollTo({ top: 0, behavior: "smooth" });

  /* theme picker */
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-theme]");
    if (!b) return;
    window.SadamTheme.set(b.dataset.theme);
    document
      .querySelectorAll("[data-theme]")
      .forEach((x) => x.classList.toggle("on", x === b));
    window.toast &&
      toast("Theme: " + window.SadamTheme.themes[b.dataset.theme].label + " ✓");
    if (document.querySelector("canvas"))
      setTimeout(() => location.reload(), 350); // redraw charts/particles in the new colours
  });

  /* loading screen: shown while the next page loads, hidden once this page has loaded */
  const loader = document.getElementById("pageLoader");
  const t0 = performance.now();
  const hideLoader = () => {
    if (!loader) return;
    const wait = Math.max(0, 350 - (performance.now() - t0));
    setTimeout(() => loader.classList.add("done"), wait);
  };
  if (document.readyState === "complete") hideLoader();
  else addEventListener("load", hideLoader);
  setTimeout(hideLoader, 3500); // never get stuck if a slow image/font delays the load event
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (
      !a ||
      e.defaultPrevented ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      a.target === "_blank" ||
      a.hasAttribute("download")
    )
      return;
    const u = new URL(a.href, location.href);
    if (
      !/^https?:$/.test(u.protocol) ||
      u.origin !== location.origin ||
      (u.pathname === location.pathname && u.hash)
    )
      return;
    if (!loader) return;
    e.preventDefault();
    loader.classList.add("entering");
    loader.classList.remove("done");
    setTimeout(() => (location.href = a.href), 180);
  });
  addEventListener("pageshow", (e) => {
    if (e.persisted && loader) {
      loader.classList.add("done");
      loader.classList.remove("entering");
    }
  });

  window.toast = (msg) => {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._t);
    t._t = setTimeout(() => t.classList.remove("show"), 3800);
  };

  /* installable app + offline fallback */
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol))
    addEventListener("load", () =>
      navigator.serviceWorker.register("sw.js").catch(() => {}),
    );
})();

/* load extras on every page */
document.head.insertAdjacentHTML("beforeend",'<link rel="stylesheet" href="pro.css">');
