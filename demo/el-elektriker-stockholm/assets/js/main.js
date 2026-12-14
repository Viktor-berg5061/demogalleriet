/* ==========================================================================
   El & Elektriker Stockholm — main.js
   En fil för hela sajten: mobilmeny, offertformulär och kostnadskalkylator.

   BYT ENDPOINT VID DRIFTSÄTTNING
   LEAD_ENDPOINT är formulärets mottagare. Varje förfrågan POST:as som JSON
   hit och svaret måste vara HTTP 200–299.
   ========================================================================== */

/* ------------------------------------------------- 1. BYT UT DESSA VÄRDEN */
var LEAD_ENDPOINT = "https://hermes-web-db.webbtjanst.com/lead?site=el-elektriker-stockholm";

var KONTAKT = {
  foretag: "El & Elektriker Stockholm",
  telefon: "08-510 44 20",
  epost: "info@el-elektriker-stockholm.se"
};

/* ------------------------------------------------------ 2. Mobilmeny ----- */
(function meny() {
  var knapp = document.getElementById("menyKnapp");
  var panel = document.getElementById("mobilmeny");
  var bakgrund = document.getElementById("bakgrund");
  if (!knapp || !panel) return;

  function stang() {
    panel.classList.remove("open");
    if (bakgrund) {
      bakgrund.classList.remove("open");
      window.setTimeout(function () {
        if (!panel.classList.contains("open")) bakgrund.hidden = true;
      }, 220);
    }
    knapp.setAttribute("aria-expanded", "false");
  }

  function oppna() {
    if (bakgrund) {
      bakgrund.hidden = false;
      window.requestAnimationFrame(function () { bakgrund.classList.add("open"); });
      bakgrund.classList.add("open");
    }
    panel.classList.add("open");
    knapp.setAttribute("aria-expanded", "true");
  }

  knapp.addEventListener("click", function () {
    if (panel.classList.contains("open")) { stang(); } else { oppna(); }
  });

  panel.addEventListener("click", function (e) {
    if (e.target.closest("a") || e.target.closest("[data-stang]")) stang();
  });

  if (bakgrund) bakgrund.addEventListener("click", stang);

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && panel.classList.contains("open")) { stang(); knapp.focus(); }
  });

  window.addEventListener("resize", function () {
    if (window.innerWidth > 900) stang();
  });
})();

/* ------------------------------------------------- 3. Offertformulär ---- */
(function offertformular() {
  var formular = document.querySelectorAll("form[data-offert]");
  if (!formular.length) return;

  formular.forEach(function (form) {
    var svar = form.querySelector(".formstatus");
    var knapp = form.querySelector('button[type="submit"]');
    var knapptext = knapp ? knapp.textContent : "Skicka förfrågan";

    function visa(text, typ) {
      if (!svar) return;
      svar.textContent = text;
      svar.className = "formstatus " + (typ === "ok" ? "ok" : "fel");
      svar.setAttribute("role", typ === "ok" ? "status" : "alert");
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      if (typeof form.checkValidity === "function" && !form.checkValidity()) {
        form.reportValidity();
        return;
      }

      var data = {};
      new FormData(form).forEach(function (varde, nyckel) { data[nyckel] = varde; });
      data.foretag = KONTAKT.foretag;
      data.sida = location.pathname || "/";
      data.tid = new Date().toISOString();

      /* honeypot: ett dolt fält som människor aldrig fyller i */
      if (data.website) {
        form.reset();
        visa("Tack! Förfrågan är skickad. Vi svarar inom 24 timmar på vardagar.", "ok");
        return;
      }

      if (knapp) { knapp.disabled = true; knapp.textContent = "Skickar …"; }
      visa("Skickar förfrågan …", "ok");

      fetch(LEAD_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      })
        .then(function (svar2) {
          if (!svar2.ok) throw new Error("HTTP " + svar2.status);
          form.reset();
          visa("Tack! Förfrågan är skickad. Vi har fått dina uppgifter och återkommer med en skriftlig offert inom 24 timmar på vardagar.", "ok");
        })
        .catch(function () {
          visa("Förfrågan gick inte fram. Ring " + KONTAKT.telefon + " eller mejla " + KONTAKT.epost + " så tar vi den direkt.", "fel");
        })
        .then(function () {
          if (knapp) { knapp.disabled = false; knapp.textContent = knapptext; }
        });
    });
  });
})();

/* --------------------------------------------- 4. Kostnadskalkylator ---- */
(function kalkylator() {
  var rot = document.getElementById("kalkyl");
  if (!rot) return;

  var valjTjanst = document.getElementById("kalkylTjanst");
  var omfattning = document.getElementById("kalkylOmfattning");
  var omfattningEtikett = document.getElementById("kalkylEtikett");
  var omfattningUt = document.getElementById("kalkylOmfattningUt");
  var prisUt = document.getElementById("kalkylPris");
  var rader = document.getElementById("kalkylRader");
  var obs = document.getElementById("kalkylObs");
  var form = document.getElementById("kalkylForm");

  /* Siffrorna är samma som på priser.html. Bas + per enhet, innan avdrag. */
  var KALKYL = {
    jour: {
      namn: "Jour & felsökning",
      bas: 1190, per: 795, etikett: "Timmar på plats (utöver startavgiften)",
      min: 1, max: 8, start: 2, enhet: "timmar",
      avdrag: "ingen",
      obs: "Startavgift vardagar 07–17. Natt och helg: 1 890 kr i startavgift. Jourpriset gäller akuta fel, inte planerade jobb."
    },
    central: {
      namn: "Ny elcentral och gruppschema",
      bas: 8900, per: 690, etikett: "Extra grupper utöver åtta",
      min: 0, max: 8, start: 0, enhet: "extra grupper",
      avdrag: "rot",
      obs: "Inkluderar ny central, jordfelsbrytare, märkning av varje grupp och ett gruppschema i pärm. ROT dras på arbetskostnaden."
    },
    nyinst: {
      namn: "Nyinstallation och renovering",
      bas: 0, per: 2450, etikett: "Uttag och strömbrytare",
      min: 1, max: 14, start: 4, enhet: "punkter",
      avdrag: "rot",
      obs: "Pris per punkt inkluderar kabel, rör, dosa och uttag. Rörstigning och spårning tillkommer om väggarna är färdigytor."
    },
    belysning: {
      namn: "Belysning och styrning",
      bas: 3900, per: 1450, etikett: "Armaturer utöver två",
      min: 0, max: 10, start: 0, enhet: "extra armaturer",
      avdrag: "rot",
      obs: "Två armaturer ingår, inklusive demontering av den gamla. Dimmer och rörelsevakt räknas som egen punkt."
    },
    laddbox: {
      namn: "Laddbox med lastbalansering",
      bas: 8900, per: 95, etikett: "Kabelväg utöver fem meter",
      min: 0, max: 20, start: 0, enhet: "meter",
      avdrag: "gron",
      obs: "Inkluderar laddbox, lastbalansering, säkring och fem meter kabel. Grönt avdrag dras med 50 procent av arbetskostnaden, högst 10 000 kr."
    },
    data: {
      namn: "Data och nätverk",
      bas: 0, per: 1950, etikett: "Nätverksuttag",
      min: 1, max: 12, start: 3, enhet: "uttag",
      avdrag: "rot",
      obs: "Pris per uttag inkluderar Cat 6-kabel, dosa och uttag. Patchpanel och switch offerteras separat."
    },
    besiktning: {
      namn: "Elbesiktning",
      bas: 2900, per: 390, etikett: "Extra rum utöver tre",
      min: 0, max: 7, start: 0, enhet: "extra rum",
      avdrag: "ingen",
      obs: "2 900 kr för lägenhet upp till 70 m² och tre rum. Villa och lokal räknas på plats eller efter ritning."
    }
  };

  function kronor(nr) {
    var avr = Math.round(nr / 10) * 10;
    return avr.toLocaleString("sv-SE") + " kr";
  }

  function uppdatera() {
    var nyckel = valjTjanst ? valjTjanst.value : "jour";
    var t = KALKYL[nyckel] || KALKYL.jour;
    var antal = omfattning ? Number(omfattning.value) : t.start;

    if (omfattningEtikett) omfattningEtikett.textContent = t.etikett;
    if (omfattningUt) omfattningUt.textContent = antal + " " + t.enhet;

    var brutto = t.bas + t.per * antal;
    var avdrag = 0;
    var avdragstext = "";

    if (t.avdrag === "rot") {
      avdrag = brutto * 0.21; /* 30 % av arbetskostnaden, arbetsandel 70 % */
      avdragstext = "ROT-avdrag (30 % av arbetskostnaden)";
    } else if (t.avdrag === "gron") {
      avdrag = Math.min(brutto * 0.20, 10000); /* 50 % av arbetskostnaden, arbetsandel 40 % */
      avdragstext = "Grönt avdrag (50 % av arbetskostnaden)";
    }

    var netto = brutto - avdrag;

    if (prisUt) {
      prisUt.innerHTML = "<small>Uppskattat pris efter avdrag</small>" + kronor(netto);
    }
    if (rader) {
      var html = "<div><span>Arbete och material</span><b>" + kronor(brutto) + "</b></div>";
      if (avdrag > 0) {
        html += "<div><span>" + avdragstext + "</span><b>−" + kronor(avdrag) + "</b></div>";
        html += "<div><span>Att betala</span><b>" + kronor(netto) + "</b></div>";
      } else {
        html += "<div><span>Avdrag</span><b>Inget</b></div>";
        html += "<div><span>Att betala</span><b>" + kronor(brutto) + "</b></div>";
      }
      rader.innerHTML = html;
    }
    if (obs) obs.textContent = t.obs;

    if (form) {
      var dold = form.querySelector('input[name="kalkylpris"]');
      if (dold) dold.value = t.namn + ": " + kronor(netto) + " efter avdrag";
    }
  }

  function bytTjanst() {
    var t = KALKYL[valjTjanst.value] || KALKYL.jour;
    if (omfattning) {
      omfattning.min = t.min;
      omfattning.max = t.max;
      omfattning.value = t.start;
    }
    uppdatera();
  }

  if (valjTjanst) valjTjanst.addEventListener("change", bytTjanst);
  if (omfattning) omfattning.addEventListener("input", uppdatera);

  var knapp = document.getElementById("kalkylRakna");
  if (knapp) knapp.addEventListener("click", function () { bytTjanst(); uppdatera(); });

  bytTjanst();
})();
