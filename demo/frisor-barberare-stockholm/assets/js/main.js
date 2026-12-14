/* ============================================================================
   Frisör & Barberare Stockholm — beteende
   ----------------------------------------------------------------------------
   1. LEAD_ENDPOINT — kontakt- och bokningsformuläret skickar hit (POST, JSON).
      Byt strängen nedan mot kundens egen mottagare (Formspree, Make, egen server).
   2. Mobilmeny (öppna/stäng, Escape, klick på skuggan).
   3. Genomskinligt sidhuvud över hjältebilden som blir fast vid scroll.
   ========================================================================== */

var LEAD_ENDPOINT = "https://hermes-web-db.webbtjanst.com/lead?site=frisor-barberare-stockholm";
var SITE_KEY = "frisor-barberare-stockholm";

var KONTAKT = {
  telefon: "08-411 60 90",
  telefonHref: "+4684116090",
  epost: "boka@frisorbarberare.se"
};

(function () {
  "use strict";

  function $(sel, rot) { return (rot || document).querySelector(sel); }
  function $$(sel, rot) { return Array.prototype.slice.call((rot || document).querySelectorAll(sel)); }

  /* --------------------------------------------------------- 1. sidhuvud */
  function initTopp() {
    var topp = $(".topp");
    if (!topp || !topp.classList.contains("topp--over")) return;
    function uppdatera() {
      if (window.scrollY > 60) topp.classList.add("topp--fast");
      else topp.classList.remove("topp--fast");
    }
    uppdatera();
    window.addEventListener("scroll", uppdatera, { passive: true });
  }

  /* ---------------------------------------------------------- 2. mobilmeny */
  function initMeny() {
    var meny = $("#meny");
    var knapp = $(".burgare");
    var skugga = $(".meny__skugga");
    if (!meny || !knapp) return;

    function oppna() {
      meny.classList.add("ar-oppen");
      if (skugga) skugga.classList.add("ar-oppen");
      knapp.setAttribute("aria-expanded", "true");
      document.documentElement.style.overflow = "hidden";
      var forsta = $(".meny__stang", meny);
      if (forsta) forsta.focus();
    }
    function stang() {
      meny.classList.remove("ar-oppen");
      if (skugga) skugga.classList.remove("ar-oppen");
      knapp.setAttribute("aria-expanded", "false");
      document.documentElement.style.overflow = "";
      knapp.focus();
    }

    knapp.addEventListener("click", function () {
      if (meny.classList.contains("ar-oppen")) stang(); else oppna();
    });
    if (skugga) skugga.addEventListener("click", stang);
    var slutare = $(".meny__stang", meny);
    if (slutare) slutare.addEventListener("click", stang);
    $$(".meny a", meny).forEach(function (a) { a.addEventListener("click", stang); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && meny.classList.contains("ar-oppen")) stang();
    });
  }

  /* --------------------------------------------------------- 3. formulär */
  function initForm() {
    $$("form[data-lead]").forEach(function (form) {
      var knapp = $("button[type=submit]", form);
      var status = $(".formstatus", form);
      var original = knapp ? knapp.textContent : "";

      function visa(klass, html) {
        if (!status) return;
        status.className = "formstatus formstatus--" + klass;
        status.innerHTML = html;
      }

      form.addEventListener("submit", function (e) {
        e.preventDefault();

        var data = {};
        $$("input, select, textarea", form).forEach(function (el) {
          if (!el.name) return;
          if (el.type === "checkbox") { if (el.checked) data[el.name] = el.value || "ja"; return; }
          if (el.type === "radio" && !el.checked) return;
          data[el.name] = el.value;
        });

        if (data.foretag_pagaende !== undefined && String(data.foretag_pagaende).trim() !== "") return;

        if (!data.namn || !data.telefon) {
          visa("fel", "Fyll i namn och telefon, så ringer vi upp och bekräftar tiden.");
          return;
        }

        data.sida = location.pathname;
        data.tid = new Date().toISOString();
        data.site = SITE_KEY;

        if (knapp) { knapp.disabled = true; knapp.textContent = "Skickar …"; }
        if (status) status.className = "formstatus";

        fetch(LEAD_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data)
        }).then(function (svar) {
          if (!svar.ok) throw new Error("HTTP " + svar.status);
          form.reset();
          visa("ok", "<strong>Tack, " + (data.namn || "") + "!</strong> Förfrågan är skickad. " +
            "Vi ringer dig inom en arbetsdag och bekräftar tiden. " +
            "Vill du ha en tid snabbare? Ring " +
            '<a href="tel:' + KONTAKT.telefonHref + '">' + KONTAKT.telefon + "</a>.");
        }).catch(function () {
          visa("fel", "Förfrågan gick inte fram. Försök igen om en stund, eller ring " +
            '<a href="tel:' + KONTAKT.telefonHref + '">' + KONTAKT.telefon + "</a> " +
            "så bokar vi tiden direkt.");
        }).then(function () {
          if (knapp) { knapp.disabled = false; knapp.textContent = original; }
        });
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initTopp();
    initMeny();
    initForm();
  });
})();
