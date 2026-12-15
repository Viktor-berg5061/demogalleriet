/* ==========================================================================
   Trädgård & Anläggning Stockholm — beteende
   --------------------------------------------------------------------------
   LEAD_ENDPOINT är formulärets mottagare. Byt här om sajten flyttas till en
   annan tjänst (Formspree, eget API). Servern måste svara 2xx och tillåta
   CORS (Access-Control-Allow-Origin) för POST.
   ========================================================================== */

var LEAD_ENDPOINT = "https://hermes-web-db.webbtjanst.com/lead?site=tradgard-anlaggning-stockholm";
var SITE_KEY = "tradgard-anlaggning-stockholm";

(function () {
  "use strict";

  /* ------------------------------- meny ------------------------------- */
  var knapp = document.getElementById("menyKnapp");
  var meny = document.getElementById("meny");

  function stangMeny() {
    if (!meny || !knapp) return;
    meny.classList.remove("meny--oppen");
    knapp.setAttribute("aria-expanded", "false");
    knapp.setAttribute("aria-label", "Öppna meny");
  }

  if (knapp && meny) {
    knapp.addEventListener("click", function () {
      var oppen = meny.classList.toggle("meny--oppen");
      knapp.setAttribute("aria-expanded", oppen ? "true" : "false");
      knapp.setAttribute("aria-label", oppen ? "Stäng meny" : "Öppna meny");
    });

    meny.addEventListener("click", function (e) {
      if (e.target.closest("a")) stangMeny();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") stangMeny();
    });

    document.addEventListener("click", function (e) {
      if (!meny.classList.contains("meny--oppen")) return;
      if (e.target.closest("#meny") || e.target.closest("#menyKnapp")) return;
      stangMeny();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 1019) stangMeny();
    });
  }

  /* ------------------------------ formulär ------------------------------ */
  var form = document.getElementById("offertform");
  var svar = document.getElementById("formSvar");

  function visaSvar(rubrik, text, fel) {
    if (!svar) return;
    svar.innerHTML = "";
    var b = document.createElement("strong");
    b.textContent = rubrik;
    svar.appendChild(b);
    svar.appendChild(document.createElement("br"));
    var span = document.createElement("span");
    span.innerHTML = text;
    svar.appendChild(span);
    if (fel) {
      svar.setAttribute("data-fel", "ja");
    } else {
      svar.removeAttribute("data-fel");
    }
    svar.hidden = false;
  }

  function fonsterText() {
    var tel = document.querySelector(".kontaktlista a[href^='tel:']");
    if (!tel) return "oss på telefon";
    var nummer = tel.textContent.trim();
    var href = tel.getAttribute("href");
    return (
      '<a href="' + href + '">' + nummer + "</a> eller " +
      '<a href="mailto:info@tradgard-anlaggning-stockholm.se">info@tradgard-anlaggning-stockholm.se</a>'
    );
  }

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();

      // Honungsfält: en bot fyller allt. Stoppa tyst, visa ingenting.
      var honung = form.querySelector('[name="website"]');
      if (honung && honung.value) return;

      // Släpp inte iväg en POST förrän webbläsaren säger att allt är ifyllt.
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      var data = new URLSearchParams(new FormData(form));
      data.set("site", SITE_KEY);
      data.set("sida", "index.html");
      data.set("skickat", new Date().toISOString());

      var skicka = form.querySelector('button[type="submit"]');
      var text = skicka ? skicka.textContent : "";
      if (skicka) {
        skicka.disabled = true;
        skicka.textContent = "Skickar …";
      }

      fetch(LEAD_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: data.toString()
      })
        .then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json().catch(function () { return {}; });
        })
        .then(function () {
          form.classList.add("skickad");
          visaSvar(
            "Tack, förfrågan är skickad.",
            "Vi läser den samma arbetsdag och svarar med förslag på tid för platsbesök. Brådskande? Ring " + fonsterText() + ".",
            false
          );
          svar.setAttribute("tabindex", "-1");
          svar.focus({ preventScroll: false });
          svar.scrollIntoView({ behavior: "smooth", block: "center" });
        })
        .catch(function () {
          form.classList.remove("skickad");
          if (skicka) {
            skicka.disabled = false;
            skicka.textContent = text;
          }
          visaSvar(
            "Kunde inte skicka just nu.",
            "Formuläret nådde inte fram. Ring " + fonsterText() + " så tar vi förfrågan direkt.",
            true
          );
        });
    });
  }

  /* ------------------------------- år ------------------------------- */
  var ar = document.getElementById("ar");
  if (ar) ar.textContent = String(new Date().getFullYear());
})();
