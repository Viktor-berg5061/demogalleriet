/* ==========================================================================
   Veterinär & Djurklinik Stockholm — beteende
   --------------------------------------------------------------------------
   1. LEAD_ENDPOINT — boknings- och kontaktformuläret POST:ar JSON hit.
      KUNDEN BYTER DENNA RAD vid lansering till sin egen mottagare
      (Formspree, Make, Zapier eller egen server). Ändra bara strängen nedan.
   ========================================================================== */

var LEAD_ENDPOINT = "https://hermes-web-db.webbtjanst.com/lead?site=veterinar-djurklinik-stockholm";
var SITE_KEY = "veterinar-djurklinik-stockholm";

(function () {
  "use strict";

  var $ = function (sel, rot) { return (rot || document).querySelector(sel); };
  var $$ = function (sel, rot) { return Array.prototype.slice.call((rot || document).querySelectorAll(sel)); };

  /* ------------------------------------------------------- 1. Mobilmeny */
  function initMeny() {
    var toggle = $(".menu-toggle");
    var drawer = $("#mobilmeny");
    var backdrop = $(".drawer-backdrop");
    if (!toggle || !drawer) return;

    function setOpen(open) {
      document.body.classList.toggle("menu-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Stäng meny" : "Öppna meny");
      drawer.classList.toggle("is-open", open);
      drawer.setAttribute("aria-hidden", open ? "false" : "true");
      if (backdrop) {
        backdrop.hidden = !open;
        backdrop.classList.toggle("is-open", open);
      }
      if (open) {
        var first = $("a, button", drawer);
        if (first) first.focus();
      }
    }

    toggle.addEventListener("click", function () {
      setOpen(!document.body.classList.contains("menu-open"));
    });
    if (backdrop) backdrop.addEventListener("click", function () { setOpen(false); });
    var closeBtn = $(".drawer-close", drawer);
    if (closeBtn) closeBtn.addEventListener("click", function () { setOpen(false); toggle.focus(); });
    $$("a", drawer).forEach(function (a) {
      a.addEventListener("click", function () { setOpen(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && document.body.classList.contains("menu-open")) {
        setOpen(false);
        toggle.focus();
      }
    });
    setOpen(false);
  }

  /* ------------------------------------------------------ 2. Bokningsformulär */
  function initForm() {
    $$("form.form-lead").forEach(function (form) {
      var status = $(".form-status", form);
      var submit = $("button[type=submit]", form);

      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!form.checkValidity()) {
          form.reportValidity();
          return;
        }
        var data = {};
        new FormData(form).forEach(function (value, key) {
          if (key !== "website") data[key] = String(value).trim();
        });
        data.site = SITE_KEY;
        data.sida = window.location.pathname;
        data.skickad = new Date().toISOString();

        if (submit) { submit.disabled = true; submit.dataset.text = submit.textContent; submit.textContent = "Skickar…"; }
        if (status) { status.className = "form-status"; status.textContent = ""; }

        fetch(LEAD_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data)
        }).then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          if (status) {
            status.className = "form-status is-ok";
            status.setAttribute("role", "status");
            status.textContent = "Tack! Din förfrågan är skickad. Vi bekräftar din tid via telefon eller e-post inom en arbetsdag.";
          }
          form.reset();
        }).catch(function () {
          if (status) {
            status.className = "form-status is-error";
            status.setAttribute("role", "alert");
            status.textContent = "Formuläret kunde inte skickas just nu. Ring oss på 08-410 522 30 så bokar vi din tid direkt.";
          }
        }).finally(function () {
          if (submit) { submit.disabled = false; submit.textContent = submit.dataset.text || "Skicka förfrågan"; }
        });
      });
    });
  }

  /* ------------------------------------------------------ 3. Kostnadsuppskattning */
  function initKalkyl() {
    var root = $("#kalkylator");
    if (!root) return;
    var tjanst = $("#kalkyl-tjanst", root);
    var storlek = $("#kalkyl-storlek", root);
    var out = $("#kalkyl-summa", root);
    var note = $("#kalkyl-not", root);
    var from = $("#kalkyl-fran", root);
    if (!tjanst || !storlek || !out) return;

    var PRISER = {
      undersokning: { liten: 850, mellan: 950, stor: 1150 },
      vaccination: { liten: 495, mellan: 545, stor: 645 },
      tandvard: { liten: 2950, mellan: 3400, stor: 4200 },
      kastrering: { liten: 3200, mellan: 4600, stor: 6500 },
      rontgen: { liten: 2400, mellan: 2600, stor: 2900 }
    };
    var NAMN = {
      undersokning: "Klinisk undersökning",
      vaccination: "Vaccination",
      tandvard: "Tandvård med sederad undersökning",
      kastrering: "Kastrering",
      rontgen: "Röntgen, två bilder"
    };

    function fmt(n) {
      return n.toLocaleString("sv-SE").replace(/\u00a0/g, " ") + " kr";
    }
    function rakna() {
      var p = PRISER[tjanst.value];
      if (!p) return;
      var summa = p[storlek.value];
      out.textContent = "ca " + fmt(summa);
      if (from) from.textContent = NAMN[tjanst.value] + " · " + (storlek.value === "liten" ? "0–10 kg" : storlek.value === "mellan" ? "10–25 kg" : "över 25 kg");
      if (note) note.textContent = "Fast pris enligt prislistan. Tillkommer gör endast läkemedel eller provsvar som du godkänt i förväg.";
    }
    tjanst.addEventListener("change", rakna);
    storlek.addEventListener("change", rakna);
    rakna();
  }

  function init() {
    initMeny();
    initForm();
    initKalkyl();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
