/* LP: bezpłatna wycena fotowoltaiki (demo). Bez frameworków, bez żądań do serwera. */
(function () {
  'use strict';

  window.dataLayer = window.dataLayer || [];

  var FORM_ID = 'lead-form';
  var form = document.getElementById(FORM_ID);
  var statusEl = document.getElementById('form-status');
  var submitBtn = document.getElementById('submit-btn');

  var formStarted = false;   // form_start najwyżej raz na wyświetlenie strony
  var leadSent = false;      // lead_success najwyżej raz na wyświetlenie strony

  /* ---------- Sygnały dataLayer (bez wartości pól) ---------- */
  function pushEvent(name, params) {
    var obj = { event: name };
    for (var k in params) { if (Object.prototype.hasOwnProperty.call(params, k)) obj[k] = params[k]; }
    window.dataLayer.push(obj);
  }

  // cta_click: raz na rzeczywiste kliknięcie CTA.
  // Przewijamy skryptem, bez zmiany adresu (#formularz), żeby GA4 nie liczył dodatkowego page_view.
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-cta-location]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      pushEvent('cta_click', { cta_location: el.getAttribute('data-cta-location') });
      var target = document.getElementById('formularz');
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      setTimeout(function () {
        var first = document.getElementById('f-name');
        if (first && !leadSent) first.focus({ preventScroll: true });
      }, 500);
    });
  });

  // section_view: sekcja widoczna w ≥50%, najwyżej raz na sekcję w tym wyświetleniu strony.
  // Uwaga: to tylko sygnał widoczności w viewport, nie dowód przeczytania treści.
  var SECTION_IDS = ['oferta', 'zaufanie', 'formularz'];
  var seen = {};
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var id = en.target.id;
        if (en.isIntersecting && !seen[id]) {
          seen[id] = true;
          pushEvent('section_view', { section_id: id });
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.5 });
    SECTION_IDS.forEach(function (id) {
      var s = document.getElementById(id);
      if (s) io.observe(s);
    });
  }

  // form_start: pierwsza zmiana wartości pola
  form.addEventListener('input', onFirstChange);
  form.addEventListener('change', onFirstChange);
  function onFirstChange() {
    if (formStarted) return;
    formStarted = true;
    pushEvent('form_start', { form_id: FORM_ID });
  }

  /* ---------- Walidacja (tylko sprawdza dane, nie wysyła sygnałów) ---------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function setError(inputId, errId, msg) {
    var input = document.getElementById(inputId);
    var err = document.getElementById(errId);
    var field = input.closest('.field');
    err.textContent = msg || '';
    field.classList.toggle('invalid', !!msg);
    if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    return !msg;
  }

  function validate() {
    var name = document.getElementById('f-name').value.trim();
    var email = document.getElementById('f-email').value.trim();
    var type = document.getElementById('f-type').value;
    var consent = document.getElementById('f-consent').checked;

    var results = [
      setError('f-name', 'err-name', name.length < 2 ? 'Podaj imię (min. 2 znaki).' : ''),
      setError('f-email', 'err-email', !EMAIL_RE.test(email) ? 'Podaj poprawny adres e-mail, np. jan@example.com.' : ''),
      setError('f-type', 'err-type', !type ? 'Wybierz, czy wycena dotyczy domu, czy firmy.' : ''),
      setError('f-consent', 'err-consent', !consent ? 'Zaznacz zgodę na kontakt, aby kontynuować.' : '')
    ];
    return results.every(Boolean);
  }

  /* ---------- Obsługa wysłania ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();                       // brak żądania do serwera i brak danych w URL
    if (leadSent) return;                     // ochrona przed drugim sukcesem

    statusEl.className = 'status';
    statusEl.textContent = '';

    if (!validate()) {                        // błąd: komunikat, brak lead_success
      statusEl.className = 'status err';
      statusEl.textContent = 'Formularz zawiera błędy. Popraw zaznaczone pola.';
      var firstBad = form.querySelector('[aria-invalid="true"]');
      if (firstBad) firstBad.focus();
      return;
    }

    // SUKCES (symulacja): jedyne miejsce, w którym wysyłamy lead_success
    leadSent = true;
    submitBtn.disabled = true;
    statusEl.className = 'status ok';
    statusEl.textContent = 'Demonstracja zakończona — dane nie zostały wysłane';
    statusEl.focus();
    // customer_type to tylko kategoria (dom / firma), nie dane osobowe; imię i e-mail nie trafiają do dataLayer
    pushEvent('lead_success', { form_id: FORM_ID, customer_type: document.getElementById('f-type').value });
  });
})();
