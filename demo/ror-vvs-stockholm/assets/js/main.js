/* ==========================================================================
   Rör & VVS Stockholm — main.js

   FORMULÄR: ÄNDRA HÄR VID PUBLICERING
   LEAD_ENDPOINT är mottagaren för offertförfrågningar från alla formulär
   (startsidan, kontaktsidan och tjänstesidorna). Den svarar med JSON, status 200.
   ========================================================================== */

var LEAD_ENDPOINT = 'https://hermes-web-db.webbtjanst.com/lead?site=ror-vvs-stockholm';
var LEAD_SITE = 'ror-vvs-stockholm';

(function () {
  'use strict';

  /* ------------------------------------------------------------ header */
  var topbar = document.querySelector('.topbar');
  function onScroll() {
    if (!topbar) return;
    topbar.classList.toggle('is-solid', window.scrollY > 24);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ------------------------------------------------------------ mobilmeny */
  var html = document.documentElement;
  var burger = document.querySelector('.burger');
  var drawer = document.getElementById('mobilmeny');
  var backdrop = document.getElementById('bakgrund');
  var closeBtn = document.querySelector('.drawer__stang');

  function openMenu() {
    if (!drawer || !backdrop || !burger) return;
    backdrop.hidden = false;
    window.requestAnimationFrame(function () { backdrop.classList.add('open'); });
    drawer.classList.add('open');
    drawer.removeAttribute('inert');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Stäng menyn');
    html.style.overflow = 'hidden';
    var first = drawer.querySelector('a, button');
    if (first) first.focus();
  }

  function closeMenu(returnFocus) {
    if (!drawer || !backdrop || !burger) return;
    drawer.classList.remove('open');
    backdrop.classList.remove('open');
    drawer.setAttribute('inert', '');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Öppna menyn');
    html.style.overflow = '';
    window.setTimeout(function () { backdrop.hidden = true; }, 220);
    if (returnFocus) burger.focus();
  }

  if (burger && drawer && backdrop) {
    burger.addEventListener('click', function () {
      if (drawer.classList.contains('open')) closeMenu(true); else openMenu();
    });
    if (closeBtn) closeBtn.addEventListener('click', function () { closeMenu(true); });
    backdrop.addEventListener('click', function () { closeMenu(true); });
    drawer.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { closeMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer.classList.contains('open')) closeMenu(true);
    });
  }

  /* ------------------------------------------------------------ scroll-reveal */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ------------------------------------------------------------ formulär */
  document.querySelectorAll('form[data-lead]').forEach(function (form) {
    var status = form.querySelector('.form-status');
    var submitBtn = form.querySelector('button[type="submit"]');

    /* Tjänsteförval från länk, t.ex. kontakt.html?tjanst=stamspolning */
    var params = new URLSearchParams(window.location.search);
    var forval = params.get('tjanst');
    if (forval) {
      var sel = form.querySelector('[name="tjanst"]');
      if (sel && sel.tagName === 'SELECT') {
        Array.prototype.forEach.call(sel.options, function (o) {
          if (o.value === forval) sel.value = forval;
        });
      }
    }

    function setStatus(text, cls) {
      if (!status) return;
      status.textContent = text;
      status.className = 'form-status' + (cls ? ' ' + cls : '');
      status.hidden = false;
      /* På mobil ligger fasta ring-listen över sidans nederkant – se till att
         bekräftelsen hamnar i bild även när knappen låg precis ovanför listen. */
      if (cls === 'ok' && status.scrollIntoView) {
        status.scrollIntoView({ block: 'center', behavior: 'instant' });
      }
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      /* Honeypot: dolt fält som riktiga besökare aldrig fyller i. */
      var honey = form.querySelector('[name="website"]');
      if (honey && honey.value.trim() !== '') {
        form.reset();
        setStatus('Tack! Din förfrågan är skickad. Vi svarar inom 15 minuter på jourtid.', 'ok');
        return;
      }

      var fd = new FormData(form);
      var payload = {
        site: LEAD_SITE,
        name: String(fd.get('namn') || ''),
        phone: String(fd.get('telefon') || ''),
        email: String(fd.get('epost') || ''),
        service: String(fd.get('tjanst') || ''),
        preferred_time: String(fd.get('tid') || ''),
        message: String(fd.get('meddelande') || ''),
        consent: !!fd.get('samtycke'),
        page: window.location.pathname,
        submitted_at: new Date().toISOString()
      };

      if (submitBtn) submitBtn.disabled = true;
      setStatus('Skickar din förfrågan …', '');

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
          setStatus('Tack! Din förfrågan är skickad. Vi ringer tillbaka inom 15 minuter på jourtid och inom en arbetsdag på kontorstid.', 'ok');
        })
        .catch(function () {
          setStatus('Något gick fel och förfrågan skickades inte. Ring 08-446 02 90 eller mejla jour@rorvvsstockholm.se, så tar vi den manuellt.', 'fel');
        })
        .then(function () {
          if (submitBtn) submitBtn.disabled = false;
        });
    });
  });

  /* ------------------------------------------------------------ år i sidfot */
  document.querySelectorAll('[data-ar]').forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
}());
