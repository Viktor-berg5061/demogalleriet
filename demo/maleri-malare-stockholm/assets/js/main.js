/* ==========================================================================
   Måleri & Målare Stockholm — main.js
   En enda fil för hela sidan: mobilmeny + offertformulär.

   BYT ENDPOINT VID DRIFTSÄTTNING
   LEAD_ENDPOINT nedan är formulärets mottagare. Varje inskickad förfrågan
   POST:as som JSON hit och svaret måste vara HTTP 200–299.
   ========================================================================== */

/* ------------------------------------------------- 1. BYT UT DESSA VÄRDEN */
var LEAD_ENDPOINT = "https://hermes-web-db.webbtjanst.com/lead?site=maleri-malare-stockholm";

var KONTAKT = {
  foretag: "Måleri & Målare Stockholm",
  telefon: "08-446 88 20",
  epost: "hej@maleri-malare-stockholm.se"
};

/* ------------------------------------------------------ 2. Mobilmeny ------ */
(function meny() {
  var knapp = document.getElementById("menyKnapp");
  var panel = document.getElementById("mobilmeny");
  if (!knapp || !panel) return;

  function stang() {
    panel.hidden = true;
    knapp.setAttribute("aria-expanded", "false");
  }
  function oppna() {
    panel.hidden = false;
    knapp.setAttribute("aria-expanded", "true");
  }

  knapp.addEventListener("click", function () {
    if (panel.hidden) { oppna(); } else { stang(); }
  });

  panel.addEventListener("click", function (e) {
    if (e.target.closest("a")) stang();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !panel.hidden) { stang(); knapp.focus(); }
  });

  document.addEventListener("click", function (e) {
    if (panel.hidden) return;
    if (!panel.contains(e.target) && !knapp.contains(e.target)) stang();
  });

  window.addEventListener("resize", function () {
    if (window.innerWidth >= 860) stang();
  });
})();

/* ------------------------------------------------- 3. Offertformulär ------ */
(function offertformular() {
  var form = document.getElementById("offertForm");
  var svar = document.getElementById("formSvar");
  if (!form) return;

  var knapp = form.querySelector(".offertform__skicka");
  var knapptext = knapp ? knapp.textContent : "Skicka offertförfrågan";

  function visa(text, typ) {
    if (!svar) return;
    svar.textContent = text;
    svar.className = "formstatus " + (typ === "ok" ? "formstatus--ok" : "formstatus--fel");
    svar.setAttribute("role", typ === "ok" ? "status" : "alert");
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    var data = {};
    new FormData(form).forEach(function (varde, nyckel) { data[nyckel] = varde; });

    /* honeypot: ett dolt fält som människor aldrig fyller i */
    if (data.website) {
      form.reset();
      visa("Tack! Förfrågan är skickad. Vi svarar inom 24 timmar på vardagar.", "ok");
      return;
    }

    data.sida = location.pathname || "/";
    data.tid = new Date().toISOString();

    if (knapp) { knapp.disabled = true; knapp.textContent = "Skickar …"; }
    visa("Skickar förfrågan …", "ok");

    fetch(LEAD_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    })
      .then(function (svarObjekt) {
        if (!svarObjekt.ok) throw new Error("HTTP " + svarObjekt.status);
        form.reset();
        visa("Tack! Förfrågan är skickad. Vi ringer upp och skickar en skriftlig offert inom 24 timmar på vardagar.", "ok");
      })
      .catch(function () {
        visa("Förfrågan gick inte fram. Ring " + KONTAKT.telefon + " eller mejla " + KONTAKT.epost + " så tar vi den direkt.", "fel");
      })
      .then(function () {
        if (knapp) { knapp.disabled = false; knapp.textContent = knapptext; }
      });
  });
})();
