window.sendMail = async (data) => {
  const key = window.WEB3FORMS_KEY;
  if (!key || key.startsWith("PASTE")) return { ok: false, error: "The form is not set up yet. Email h.sadam2011@gmail.com" };
  const r = await fetch("https://api.web3forms.com/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ ...data, access_key: key, subject: "New message from Hussain Telecom" }),
  });
  const d = await r.json();
  return d.success ? { ok: true, message: "Message sent. Thank you." } : { ok: false, error: d.message || "Message not sent. Try again." };
};
