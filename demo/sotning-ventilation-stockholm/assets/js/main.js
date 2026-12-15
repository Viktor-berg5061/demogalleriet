/* ==========================================================================
   Sotning & Ventilation Stockholm — main.js

   FORMULÄR: ÄNDRA HÄR VID PUBLICERING
   LEAD_ENDPOINT är mottagaren för offertförfrågningar från alla formulär
   (startsidan, kontaktsidan och tjänstesidorna). Den svarar med JSON, status 200.
   ========================================================================== */

var LEAD_ENDPOINT = 'https://hermes-web-db.webbtjanst.com/lead?site=sotning-ventilation-stockholm';
var LEAD_SITE = 'sotning-ventilation-stockholm';
var TELEFON = '08-446 07 21';
var EPOST = 'hej@sotningventilationstockholm.se';

(function () {
  'use strict';

  /* ------------------------------------------------------------ header */
  var huvud = document.querySelector('.huvud');
  function onScroll() {
    if (!huvud) return;
    huvud.classList.toggle('is-solid', window.scrollY > 24);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ------------------------------------------------------------ mobilmeny */
  var html = document.documentElement;
  var burger = document.querySelector('.burger');
  var drawer = document.getElementById('mobilmeny');
  var bakgrund = document.getElementById('bakgrund');
  var stang = document.querySelector('.drawer__stang');

  function openMenu() {
    if (!drawer || !bakgrund || !burger) return;
    bakgrund.hidden = false;
    window.requestAnimationFrame(function () { bakgrund.classList.add('open'); });
    drawer.classList.add('open');
    drawer.removeAttribute('inert');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Stäng menyn');
    html.style.overflow = 'hidden';
    var first = drawer.querySelector('a, button');
    if (first) first.focus();
  }

  function closeMenu(returnFocus) {
    if (!drawer || !bakgrund || !burger) return;
    drawer.classList.remove('open');
    bakgrund.classList.remove('open');
    drawer.setAttribute('inert', '');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Öppna menyn');
    html.style.overflow = '';
    window.setTimeout(function () { bakgrund.hidden = true; }, 240);
    if (returnFocus) burger.focus();
  }

  if (burger && drawer && bakgrund) {
    drawer.setAttribute('inert', '');
    burger.addEventListener('click', function () {
      if (drawer.classList.contains('open')) closeMenu(true); else openMenu();
    });
    if (stang) stang.addEventListener('click', function () { closeMenu(true); });
    bakgrund.addEventListener('click', function () { closeMenu(true); });
    drawer.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { closeMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer.classList.contains('open')) closeMenu(true);
    });
  }

  /* ------------------------------------------------------------ offentliga formulär */
  document.querySelectorAll('[data-lead-form]').forEach(function (form) {
    var status = form.querySelector('[data-form-status]');
    var submitBtn = form.querySelector('[type="submit"]');

    function setStatus(text, typ) {
      if (!status) return;
      status.textContent = text;
      status.hidden = false;
      status.classList.toggle('fel', typ === 'fel');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      if (form.querySelector('[name="website"]') && form.querySelector('[name="website"]').value) {
        return; // honeypot ifyllt — avbryt tyst
      }
      var samtycke = form.querySelector('[name="samtycke"]');
      if (samtycke && !samtycke.checked) {
        setStatus('Kryssa i rutan så att vi får kontakta dig om förfrågan.', 'fel');
        samtycke.focus();
        return;
      }

      var payload = {
        site: LEAD_SITE,
        page: window.location.pathname,
        created: new Date().toISOString()
      };
      new FormData(form).forEach(function (value, key) {
        if (key === 'website') return;
        payload[key] = value;
      });

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.dataset.original = submitBtn.textContent;
        submitBtn.textContent = 'Skickar …';
      }
      setStatus('Skickar din förfrågan …', 'ok');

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
          setStatus('Tack! Din förfrågan är skickad. Vi svarar inom en arbetsdag, oftast samma dag. Behöver du tidigare besked: ring ' + TELEFON + '.', 'ok');
        })
        .catch(function () {
          setStatus('Något gick fel och förfrågan skickades inte. Ring ' + TELEFON + ' eller mejla ' + EPOST + ', så tar vi den manuellt.', 'fel');
        })
        .then(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = submitBtn.dataset.original || 'Skicka förfrågan';
          }
        });
    });
  });

  /* ------------------------------------------------------------ år i sidfot */
  document.querySelectorAll('[data-ar]').forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* ------------------------------------------------------------ mjuk in-toning */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var revealEls = document.querySelectorAll('.reveal');
  if (!reduce && 'IntersectionObserver' in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }
}());
