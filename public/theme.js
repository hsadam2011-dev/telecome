/* Colour themes. Loaded in <head> so the saved theme is applied before first paint (no flash). */
(function () {
  const THEMES = {
    sunset: { label: "Sunset", sw: ["#ff8a3d", "#ff3d81"] },
    ocean: { label: "Ocean", sw: ["#38d0f5", "#4f6bff"] },
    aurora: { label: "Aurora", sw: ["#b78bff", "#6c7bff"] },
    emerald: { label: "Emerald", sw: ["#77f7cf", "#7a87ff"] },
  };
  const root = document.documentElement;
  let cur = "sunset";
  try {
    const t = localStorage.getItem("sadam_theme");
    if (t && THEMES[t]) cur = t;
  } catch (e) {}
  if (cur !== "sunset") root.setAttribute("data-theme", cur);
  const css = (v) => getComputedStyle(root).getPropertyValue(v).trim();
  const T = {
    themes: THEMES,
    current: () => cur,
    set(name) {
      if (!THEMES[name]) return;
      cur = name;
      if (name === "sunset") root.removeAttribute("data-theme");
      else root.setAttribute("data-theme", name);
      try {
        localStorage.setItem("sadam_theme", name);
      } catch (e) {}
      document.dispatchEvent(new CustomEvent("sadam-theme", { detail: name }));
    },
    get a() {
      return css("--a");
    },
    get b() {
      return css("--b");
    },
    get c() {
      return css("--c");
    },
    get d() {
      return css("--d");
    },
    get e() {
      return css("--e") || "#5ad1ff";
    },
    get f() {
      return css("--f") || "#c8f77a";
    },
    pal() {
      return [this.a, this.b, this.c, this.d, this.e, this.f];
    },
    rgbs(k) {
      return css("--" + k + "-rgb")
        .split(/\s+/)
        .join(",");
    },
    rgba(k, al) {
      return "rgba(" + this.rgbs(k) + "," + al + ")";
    },
  };
  window.SadamTheme = T;
})();
