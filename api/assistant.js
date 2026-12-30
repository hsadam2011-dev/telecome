const D = require("../public/data.js");
module.exports = async (req, res) => {
  const key = process.env.ANTHROPIC_API_KEY;
  const { message, history } = req.body || {};
  if (req.method !== "POST" || !key || !message) return res.status(503).json({ ok: false });
  const msgs = (Array.isArray(history) ? history : []).slice(-8).map((m) => ({ role: m.role === "user" ? "user" : "assistant", content: String(m.text || "").slice(0, 600) }));
  const last = msgs[msgs.length - 1];
  if (!last || last.role !== "user") msgs.push({ role: "user", content: String(message).slice(0, 600) });
  while (msgs[0].role !== "user") msgs.shift();
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || "claude-haiku-5-5", max_tokens: 700, messages: msgs,
        system: "You are Hussain, a helpful AI assistant on the Hussain Telecom website (a demo brand). Answer any question helpfully in the user's language, including Dari and Pashto. For plans, prices and coverage use only this data: " + JSON.stringify(D).slice(0, 12000) + ". Contact: h.sadam2011@gmail.com. Never invent prices or coverage." }),
    });
    const d = await r.json();
    const text = (d.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n");
    if (!r.ok || !text) return res.status(502).json({ ok: false });
    res.json({ ok: true, source: "claude", reply: { text } });
  } catch { res.status(502).json({ ok: false }); }
};
