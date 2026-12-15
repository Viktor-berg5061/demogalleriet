/* ==========================================================================
   Frisör & Barberare Stockholm — main.js
   Formulär: bokningsförfrågningar och kontakt skickas som JSON (POST).

   ÄNDRA HÄR VID PUBLICERING
   LEAD_ENDPOINT är mottagaren för alla formulär på sajten.
   Den svarar med JSON och HTTP 200.
   ========================================================================== */

var LEAD_ENDPOINT = 'https://hermes-web-db.webbtjanst.com/lead?site=frisor-barberare-stockholm';
var LEAD_SITE = 'frisor-barberare-stockholm';

(function () {
  'use strict';

  document.documentElement.classList.add('js');

  /* ------------------------------------------------------------ header */
  var header = document.getElementById('site-header');
  var topbar = document.querySelector('.topbar');

  function onScroll() {
    var stuck = window.scrollY > 48;
    if (header) header.classList.toggle('is-stuck', stuck);
    if (topbar) topbar.classList.toggle('is-dold', stuck);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ------------------------------------------------------------ mobilmeny */
  var burger = document.querySelector('.burger');
  var drawer = document.getElementById('mobilmeny');
  var backdrop = document.getElementById('meny-backdrop');
  var closeBtn = document.querySelector('.mobilmeny__stang');

  function openMenu() {
    if (!drawer || !backdrop || !burger) return;
    backdrop.classList.add('is-open');
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Stäng menyn');
    document.body.style.overflow = 'hidden';
    if (closeBtn) closeBtn.focus();
  }

  function closeMenu(returnFocus) {
    if (!drawer || !backdrop || !burger) return;
    drawer.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Öppna menyn');
    document.body.style.overflow = '';
    if (returnFocus) burger.focus();
  }

  if (burger && drawer && backdrop) {
    burger.addEventListener('click', function () {
      if (drawer.classList.contains('is-open')) closeMenu(true); else openMenu();
    });
    if (closeBtn) closeBtn.addEventListener('click', function () { closeMenu(true); });
    backdrop.addEventListener('click', function () { closeMenu(true); });
    drawer.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { closeMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) closeMenu(true);
    });
  }

  /* ------------------------------------------------------------ scroll-reveal */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in-view'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in-view'); });
  }

  /* ------------------------------------------------------------ formulär */
  document.querySelectorAll('form[data-lead]').forEach(function (form) {
    var status = form.querySelector('.form-status');
    var submitBtn = form.querySelector('button[type="submit"]');

    /* Förvald behandling och frisör från länk, t.ex. ?tjanst=fargning#boka */
    var params = new URLSearchParams(window.location.search);
    var tjanstAlias = {
      klippning: 'Klippning',
      fargning: 'Färgning',
      barberare: 'Barberare',
      brud: 'Bruduppsättning',
      hudvard: 'Hudvård'
    };
    function valj(selectName, varde) {
      if (!varde) return;
      var sel = form.querySelector('[name="' + selectName + '"]');
      if (!sel || sel.tagName !== 'SELECT') return;
      Array.prototype.forEach.call(sel.options, function (o) {
        if (o.value === varde || o.value.toLowerCase() === varde.toLowerCase()) sel.value = o.value;
      });
    }
    var forval = params.get('tjanst');
    if (forval) valj('tjanst', tjanstAlias[forval.toLowerCase()] || forval);
    valj('frisor', params.get('frisor'));

    function setStatus(text, cls) {
      if (!status) return;
      status.textContent = text;
      status.className = 'form-status' + (cls ? ' ' + cls : '');
      /* Visa alltid svaret för användaren: statusen kan hamna under skärmkanten
         när knappen ligger längst ned i viewporten. */
      var lugn = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (text) {
        status.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: lugn ? 'auto' : 'smooth' });
      }
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      /* Honeypot: dolt fält som riktiga besökare aldrig fyller i. */
      var honey = form.querySelector('[name="_gotcha"]');
      if (honey && honey.value.trim() !== '') {
        form.reset();
        setStatus('Tack! Din bokningsförfrågan är skickad. Vi hör av oss inom en arbetsdag.', 'is-ok');
        return;
      }

      var fd = new FormData(form);
      var payload = {
        site: LEAD_SITE,
        name: String(fd.get('namn') || ''),
        phone: String(fd.get('telefon') || ''),
        email: String(fd.get('epost') || ''),
        service: String(fd.get('tjanst') || ''),
        preferred_date: String(fd.get('datum') || ''),
        preferred_time: String(fd.get('tid') || ''),
        stylist: String(fd.get('frisor') || ''),
        message: String(fd.get('meddelande') || ''),
        page: window.location.pathname,
        submitted_at: new Date().toISOString()
      };

      if (submitBtn) submitBtn.disabled = true;
      setStatus('Skickar din förfrågan …', 'is-skickar');

      fetch(LEAD_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json().catch(function () { return {}; });
        })
        .then(function () {
          form.reset();
          setStatus('Tack! Din bokningsförfrågan är skickad. Vi hör av oss med en bekräftad tid inom en arbetsdag.', 'is-ok');
        })
        .catch(function () {
          setStatus('Något gick fel och förfrågan skickades inte. Ring 08-411 60 90 så bokar vi din tid direkt.', 'is-fel');
        })
        .finally(function () {
          if (submitBtn) submitBtn.disabled = false;
        });
    });
  });
})();
