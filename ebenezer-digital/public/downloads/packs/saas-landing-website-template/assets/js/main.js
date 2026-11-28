/* Niche website template v2.0 — Ebenezer Store */
(function () {
  "use strict";
  var cfg = window.SITE_CONFIG || {};
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  function setNav(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", String(open));
    var label = toggle.querySelector(".visually-hidden");
    if (label) label.textContent = open ? "Close menu" : "Open menu";
    nav.classList.toggle("is-open", open);
    document.body.classList.toggle("nav-open", open);
  }
  if (toggle && nav) {
    toggle.addEventListener("click", function () { setNav(toggle.getAttribute("aria-expanded") !== "true"); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setNav(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") { setNav(false); toggle.focus(); }
    });
    window.addEventListener("resize", function () { if (window.innerWidth > 860) setNav(false); });
  }
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
  if (cfg.contactEmail) {
    document.querySelectorAll("[data-config-email]").forEach(function (a) {
      a.href = "mailto:" + cfg.contactEmail; a.textContent = cfg.contactEmail;
    });
  }
  var waNumber = String(cfg.whatsappNumber || "").replace(/\D/g, "");
  if (waNumber) {
    var waUrl = "https://wa.me/" + waNumber + "?text=" + encodeURIComponent(cfg.whatsappMessage || "Hello!");
    document.querySelectorAll("[data-wa]").forEach(function (a) {
      a.href = waUrl; a.target = "_blank"; a.rel = "noopener"; a.hidden = false;
    });
    document.querySelectorAll("[data-wa-card]").forEach(function (c) { c.hidden = false; });
  }
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else { reveals.forEach(function (el) { el.classList.add("is-visible"); }); }

  var filters = document.querySelectorAll("[data-filter]");
  var status = document.querySelector("[data-filter-status]");
  filters.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var f = btn.getAttribute("data-filter"), shown = 0;
      filters.forEach(function (b) { var on = b === btn; b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", String(on)); });
      document.querySelectorAll("[data-category]").forEach(function (card) {
        var match = f === "all" || card.getAttribute("data-category") === f;
        card.hidden = !match; if (match) { shown++; card.classList.add("is-visible"); }
      });
      if (status) status.textContent = shown + " item" + (shown === 1 ? "" : "s") + " shown";
    });
  });

  var form = document.getElementById("contact-form");
  if (!form) return;
  var params = new URLSearchParams(window.location.search);
  var typeSel = form.querySelector("#type");
  if (typeSel && params.get("type")) {
    var wanted = params.get("type");
    if (Array.prototype.some.call(typeSel.options, function (o) { return o.value === wanted; })) typeSel.value = wanted;
  }
  var out = form.querySelector(".form-status");
  function setError(field, msg) {
    var el = document.getElementById(field.id + "-error");
    field.setAttribute("aria-invalid", msg ? "true" : "false");
    if (el) el.textContent = msg || "";
    return !msg;
  }
  function validate(field) {
    var v = field.type === "checkbox" ? field.checked : field.value.trim();
    if (field.id === "name") return setError(field, v.length < 2 ? "Please enter your name." : "");
    if (field.id === "email") return setError(field, /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "Please enter a valid email address.");
    if (field.id === "message") return setError(field, v.length < 20 ? "Please add a little more detail (at least 20 characters)." : "");
    if (field.id === "consent") return setError(field, v ? "" : "Please tick this box so we can reply.");
    if (field.id === "guests") return setError(field, Number(v) > 0 ? "" : "Please choose a party size.");
    if (field.id === "date") return setError(field, v ? "" : "Please choose a date.");
    return setError(field, v ? "" : "Please fill in this field.");
  }
  var required = Array.prototype.slice.call(form.querySelectorAll("[required]"));
  required.forEach(function (f) {
    f.addEventListener("blur", function () { if (f.type === "checkbox" || f.value) validate(f); });
    f.addEventListener("input", function () { if (f.getAttribute("aria-invalid") === "true") validate(f); });
    f.addEventListener("change", function () { if (f.getAttribute("aria-invalid") === "true" || f.type === "checkbox") validate(f); });
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    out.className = "form-status"; out.textContent = "";
    var ok = required.map(validate).every(Boolean);
    if (!ok) {
      var first = required.find(function (f) { return f.getAttribute("aria-invalid") === "true"; });
      if (first) first.focus();
      out.classList.add("is-error"); out.textContent = "Please fix the highlighted fields.";
      return;
    }
    var trap = form.querySelector('[name="_gotcha"]');
    if (trap && trap.value) return;
    var data = new FormData(form);
    var btn = form.querySelector('button[type="submit"]');
    if (cfg.formEndpoint) {
      btn.disabled = true; btn.textContent = "Sending...";
      fetch(cfg.formEndpoint, { method: "POST", body: data, headers: { Accept: "application/json" } })
        .then(function (r) {
          if (!r.ok) throw new Error("fail");
          form.reset(); out.classList.add("is-success");
          out.textContent = "Thank you! Your message has been sent. We'll reply soon.";
        })
        .catch(function () {
          out.classList.add("is-error");
          out.textContent = "Sorry, something went wrong. Please email " + (cfg.contactEmail || "us") + " directly.";
        })
        .then(function () { btn.disabled = false; btn.textContent = btn.getAttribute("data-label") || "Send message"; });
      return;
    }
    var lines = [];
    data.forEach(function (v, k) { if (k !== "_gotcha" && k !== "consent") lines.push(k + ": " + v); });
    window.location.href = "mailto:" + (cfg.contactEmail || "") +
      "?subject=" + encodeURIComponent("Enquiry from " + (data.get("name") || "website")) +
      "&body=" + encodeURIComponent(lines.join("\n"));
    out.classList.add("is-success");
    out.textContent = "Your email app should now open with the message ready to send.";
  });
})();

/* Pricing: monthly / yearly toggle */
(function(){
  var btns=document.querySelectorAll("[data-billing]"); if(!btns.length) return;
  btns.forEach(function(b){ b.addEventListener("click", function(){
    var mode=b.getAttribute("data-billing");
    btns.forEach(function(x){ var on=x===b; x.classList.toggle("is-active",on); x.setAttribute("aria-pressed",String(on)); });
    document.querySelectorAll("[data-monthly]").forEach(function(el){ el.textContent=el.getAttribute("data-"+mode); });
  });});
})();
