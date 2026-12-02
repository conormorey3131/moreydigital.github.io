// =====================================================================
// Morey Digital — shared scripts
// Nav toggle · sticky-header state · scroll reveal · footer year
// =====================================================================
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    // --- Mobile nav toggle ---
    var toggle = document.querySelector('.nav-toggle');
    var links = document.querySelector('.nav-links');
    if (toggle && links) {
      toggle.addEventListener('click', function () {
        var open = links.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        document.body.style.overflow = open && window.innerWidth < 860 ? 'hidden' : '';
      });
      // Close menu when a link is tapped
      links.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () {
          links.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
          document.body.style.overflow = '';
        });
      });
      // Reset on resize to desktop
      window.addEventListener('resize', function () {
        if (window.innerWidth >= 860) {
          links.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
          document.body.style.overflow = '';
        }
      });
    }

    // --- Sticky-header shadow on scroll ---
    var header = document.querySelector('.site-header');
    if (header) {
      var onScroll = function () {
        header.classList.toggle('scrolled', window.scrollY > 8);
      };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    // --- Scroll reveal ---
    var reveals = document.querySelectorAll('.reveal');
    if (reveals.length) {
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
          });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        reveals.forEach(function (el) { io.observe(el); });
      } else {
        reveals.forEach(function (el) { el.classList.add('in'); });
      }
    }

    // --- Auto-update footer year ---
    document.querySelectorAll('[data-year]').forEach(function (el) {
      el.textContent = new Date().getFullYear();
    });
  });
})();

// =====================================================================
// HubSpot lead routing — DORMANT until a form GUID is set.
// Formspree stays the primary route (email + thank-you redirect). When
// HUBSPOT.formGuid is filled in, each Formspree form submission is also
// sent (fire-and-forget) to the HubSpot Forms API so the lead lands in
// the CRM. Needs: a HubSpot form (Marketing > Lead capture > Forms) with
// the fields firstname, lastname, email, phone, company, website, message;
// copy its form GUID below. If the form has a GDPR/consent checkbox, add
// legalConsentOptions to the payload. Portal ID is Conor's (149043825).
// =====================================================================
(function () {
  'use strict';
  var HUBSPOT = {
    portalId: '149043825',
    formGuid: ''            // TODO(Conor): paste the HubSpot form GUID here to switch routing on
  };
  if (!HUBSPOT.portalId || !HUBSPOT.formGuid) return;
  var ENDPOINT = 'https://api.hsforms.com/submissions/v3/integration/submit/' + HUBSPOT.portalId + '/' + HUBSPOT.formGuid;
  document.addEventListener('submit', function (event) {
    var form = event.target;
    if (!form || !form.getAttribute || !/^https:\/\/formspree\.io\//.test(form.getAttribute('action') || '')) return;
    var data = new FormData(form);
    if (data.get('_gotcha')) return;                       // honeypot filled: bot
    var fields = [];
    function add(name, value) { if (value) fields.push({ name: name, value: String(value) }); }
    var full = String(data.get('name') || '').trim();
    var sp = full.indexOf(' ');
    add('firstname', sp > 0 ? full.slice(0, sp) : full);
    add('lastname', sp > 0 ? full.slice(sp + 1) : '');
    add('email', data.get('email'));
    add('phone', data.get('phone'));
    add('company', data.get('company'));
    add('website', data.get('website'));
    var extra = [];
    ['service', 'timeline'].forEach(function (k) { if (data.get(k)) extra.push(k + ': ' + data.get(k)); });
    add('message', [data.get('message') || data.get('notes') || '', extra.join(' | ')].filter(Boolean).join('\n\n'));
    if (!fields.some(function (f) { return f.name === 'email'; })) return;
    try {
      fetch(ENDPOINT, {
        method: 'POST', keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: fields,
          context: { pageUri: window.location.href, pageName: document.title }
        })
      }).catch(function () { /* never block the Formspree submission */ });
    } catch (error) { /* ignore */ }
  }, true);
})();
