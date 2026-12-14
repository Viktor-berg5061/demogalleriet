/* ==========================================================================
   Plattsättning & Kakel Stockholm — main.js
   Meny (mobil) + kontaktformulär.
   ========================================================================== */

/* --------------------------------------------------------------------------
   KONTAKTFORMULÄRETS MÅL — ändra bara här.
   Lead-mottagaren svarar 200 med {"status":"ok"} och lagrar svaret i
   lead-databasen. Sajtens nyckel skickas med så att svaret hamnar rätt.
   -------------------------------------------------------------------------- */
var CONTACT_FORM_ENDPOINT = "https://hermes-web-db.webbtjanst.com/lead?site=plattsattning-kakel-stockholm";
var SITE_KEY = "plattsattning-kakel-stockholm";

(function () {
  "use strict";

  /* ---------------------------------------------------------------- meny */
  var burger = document.querySelector(".burger");
  var skuff = document.getElementById("meny");
  var stang = skuff ? skuff.querySelector(".skuff-stang") : null;

  function menyOppna() {
    if (!skuff) return;
    document.body.classList.add("meny-oppen");
    document.documentElement.classList.add("meny-oppen");
    skuff.setAttribute("aria-hidden", "false");
    if (burger) burger.setAttribute("aria-expanded", "true");
    var forsta = skuff.querySelector("a, button");
    if (forsta) forsta.focus();
  }

  function menyStang() {
    if (!skuff) return;
    document.body.classList.remove("meny-oppen");
    document.documentElement.classList.remove("meny-oppen");
    skuff.setAttribute("aria-hidden", "true");
    if (burger) {
      burger.setAttribute("aria-expanded", "false");
      burger.focus();
    }
  }

  if (burger && skuff) {
    burger.setAttribute("aria-expanded", "false");
    burger.addEventListener("click", function () {
      if (document.body.classList.contains("meny-oppen")) menyStang();
      else menyOppna();
    });
    if (stang) stang.addEventListener("click", menyStang);
    skuff.addEventListener("click", function (e) {
      if (e.target.closest("a")) menyStang();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && document.body.classList.contains("meny-oppen")) menyStang();
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1040 && document.body.classList.contains("meny-oppen")) menyStang();
    });
  }

  /* ----------------------------------------------------------- formulär */
  var form = document.getElementById("kontaktform");
  if (!form) return;

  var status = document.getElementById("formstatus");
  var knapp = form.querySelector("button[type=submit]");
  var knappText = knapp ? knapp.textContent : "";

  function visa(meddelande, arFel) {
    if (!status) return;
    status.textContent = meddelande;
    status.classList.add("form-status-synlig");
    status.classList.toggle("form-status-fel", Boolean(arFel));
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    if (!form.checkValidity()) {
      form.reportValidity();
      visa("Fyll i namn, telefon, e-post och vad det gäller, så ringer vi upp.", true);
      return;
    }

    var data = new FormData(form);
    var payload = { site: SITE_KEY, kalla: "plattsattningkakel.se/" + (location.pathname.split("/").pop() || "index.html") };
    data.forEach(function (varde, nyckel) {
      if (nyckel === "samtycke") payload[nyckel] = "ja";
      else if (String(varde).trim() !== "") payload[nyckel] = String(varde).trim();
    });

    if (knapp) {
      knapp.disabled = true;
      knapp.textContent = "Skickar …";
    }
    visa("Skickar din förfrågan …", false);

    fetch(CONTACT_FORM_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function (svar) {
        if (!svar.ok) throw new Error("HTTP " + svar.status);
        return svar.json().catch(function () { return {}; });
      })
      .then(function () {
        form.reset();
        visa("Tack! Din förfrågan är skickad. Vi hör av oss inom en arbetsdag, oftast samma dag.", false);
      })
      .catch(function () {
        visa("Något gick fel och förfrågan skickades inte. Ring 08-121 472 90 eller mejla info@plattsattningkakel.se så tar vi det den vägen.", true);
      })
      .then(function () {
        if (knapp) {
          knapp.disabled = false;
          knapp.textContent = knappText;
        }
      });
  });
})();
