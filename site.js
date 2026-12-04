/* Helm site-wide script: settings, cookie consent, analytics.
   Everything in HELM_CONFIG is public by design (it ships to every visitor).
   Never put API keys, passwords or secret tokens in this file or any page:
   those belong on the server that receives the form (the formEndpoint). */
window.HELM_CONFIG = {
  formEndpoint: "",        // URL that receives the Get started form as JSON, e.g. a Formspree, Basin or your own API URL
  turnstileSiteKey: "",    // Cloudflare Turnstile SITE key (public). The secret key is checked on your server only
  gaId: "",                // Google Analytics 4 measurement ID, e.g. G-XXXXXXXXXX. Loads only after the visitor accepts
  plausibleDomain: ""      // Optional cookieless analytics instead: your domain as set up in Plausible, e.g. usehelm.ai
};

(() => {
  const CFG = window.HELM_CONFIG, KEY = "helm-consent";
  const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const set = v => { try { localStorage.setItem(KEY, v); } catch (e) {} };
  let gaOn = false, queue = [];

  /* analytics: a no-op until a provider is configured and allowed */
  window.helmTrack = (name, params = {}) => {
    if (gaOn && window.gtag) window.gtag("event", name, params);
    else if (window.plausible) window.plausible(name, { props: params });
    else if (queue.length < 20) queue.push([name, params]);
  };
  const loadGA = () => {
    if (gaOn || !CFG.gaId || get() !== "granted") return;
    gaOn = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", CFG.gaId, { anonymize_ip: true });
    const s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(CFG.gaId);
    document.head.append(s);
    queue.forEach(([n, p]) => window.gtag("event", n, p)); queue = [];
  };
  const loadPlausible = () => {
    if (!CFG.plausibleDomain || window.plausible) return;
    window.plausible = window.plausible || function () { (window.plausible.q = window.plausible.q || []).push(arguments); };
    const s = document.createElement("script");
    s.defer = true; s.dataset.domain = CFG.plausibleDomain; s.src = "https://plausible.io/js/script.tagged-events.js";
    document.head.append(s);
    queue.forEach(([n, p]) => window.plausible(n, { props: p })); queue = [];
  };

  /* cookie banner */
  const css = `.ck{position:fixed;left:max(16px,env(safe-area-inset-left,0px));right:max(16px,env(safe-area-inset-right,0px));bottom:16px;z-index:90;max-width:560px;margin-left:auto;padding:18px;border-radius:16px;background:var(--bg,#fff);color:var(--ink,#111);border:1px solid var(--line,#c2c2bc);box-shadow:0 10px 30px rgba(0,0,0,.18);font:15px/1.5 "Hanken Grotesk",system-ui,sans-serif}
.ck h2{font-size:17px;margin:0 0 4px;font-weight:600;letter-spacing:0}
.ck p{margin:0;color:var(--mute,#55554f)}
.ck a{color:inherit;font-weight:600}
.ck .ck-b{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
.ck button{min-height:44px;padding:0 16px;border-radius:10px;font:600 15px "Hanken Grotesk",system-ui,sans-serif;cursor:pointer;border:1.5px solid var(--ink,#111);background:transparent;color:var(--ink,#111)}
.ck button.ok{background:#ffe600;color:#111;border-color:#111}
.ck button:focus-visible{outline:3px solid var(--ink,#111);outline-offset:2px}`;
  let box = null;
  const close = () => { if (box) { box.remove(); box = null; } };
  const choose = v => {
    set(v); close();
    if (v === "granted") loadGA();
    else if (gaOn) location.reload(); /* withdrawing consent: reload so the analytics script is gone */
  };
  const show = () => {
    if (box) return;
    if (!document.getElementById("ck-css")) { const st = document.createElement("style"); st.id = "ck-css"; st.textContent = css; document.head.append(st); }
    const priv = location.pathname.startsWith("/") && document.querySelector('script[src="/site.js"]') ? "/privacy.html#cookies" : "privacy.html#cookies";
    box = document.createElement("section");
    box.className = "ck"; box.setAttribute("aria-label", "Cookie choices");
    box.innerHTML = `<h2>Cookies</h2><p>We use necessary storage to make this site work. With your permission we'd also like to use analytics cookies to see which pages help people. <a href="${priv}">Cookie policy</a></p><div class="ck-b"><button type="button" class="ok">Accept analytics</button><button type="button" class="no">Necessary only</button></div>`;
    box.querySelector(".ok").addEventListener("click", () => choose("granted"));
    box.querySelector(".no").addEventListener("click", () => choose("denied"));
    document.body.append(box);
  };

  const init = () => {
    loadPlausible();
    const c = get();
    if (c === "granted") loadGA();
    if (!c) show();
    document.addEventListener("click", e => {
      if (e.target.closest("[data-cookie-settings]")) { e.preventDefault(); show(); box && box.querySelector(".ok").focus(); return; }
      const t = e.target.closest("[data-track]");
      if (t) window.helmTrack(t.dataset.track, { label: t.textContent.trim().slice(0, 60) });
    });
    window.addEventListener("keydown", e => { if (e.key === "Escape" && box && get()) close(); });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
