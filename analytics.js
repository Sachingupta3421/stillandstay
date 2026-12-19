/* Still & Stay: consent-gated analytics.
 *
 * HOW THIS WORKS
 *  - Nothing loads and no banner shows until you paste your IDs below.
 *  - Once an ID is set, a small consent bar appears. Google Analytics 4 and
 *    Microsoft Clarity load ONLY after the visitor presses "Accept".
 *  - No names, phone numbers, emails or message text are ever sent. Events carry
 *    only the page path, a button location and a project/service name.
 *
 * TO TURN ON: set ga4 (looks like "G-XXXXXXXXXX") and/or clarity (a short code).
 * These IDs are public by design, so it is fine for them to be in this file.
 */
(function () {
  'use strict';
  var CFG = { ga4: '', clarity: '' };

  var KEY = 'ss_consent_v1';
  var loaded = false;

  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode: ask again next visit */ } }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }

  /* ---------- sending events (only after consent) ---------- */
  function track(name, params) {
    if (!loaded) return;
    params = params || {};
    params.page_path = location.pathname;
    try { if (CFG.ga4 && window.gtag) window.gtag('event', name, params); } catch (e) { /* never break the page */ }
    try { if (CFG.clarity && window.clarity) window.clarity('event', name); } catch (e) { /* ignore */ }
  }

  function load() {
    if (loaded) return;
    loaded = true;
    if (CFG.ga4) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
      window.gtag('js', new Date());
      /* send_page_view is on by default; UTM parameters in the URL are read by GA4 automatically */
      window.gtag('config', CFG.ga4, { allow_google_signals: false, allow_ad_personalization_signals: false });
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(CFG.ga4);
      document.head.appendChild(s);
    }
    if (CFG.clarity) {
      (function (c, l, a, r, i, t, y) {
        c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
        t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
        y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
      })(window, document, 'clarity', 'script', encodeURIComponent(CFG.clarity));
    }
    wire();
  }

  /* ---------- what we measure ---------- */
  function wire() {
    /* WhatsApp, email and phone clicks (works for every page, including generated ones) */
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a) return;
      var h = a.getAttribute('href') || '';
      var where = (a.closest('section[id]') || {}).id || (a.closest('footer') ? 'footer' : 'page');
      if (h.indexOf('https://wa.me/') === 0) track('whatsapp_click', { location: where });
      else if (h.indexOf('mailto:') === 0) track('email_click', { location: where });
      else if (h.indexOf('tel:') === 0) track('phone_click', { location: where });
    }, true);

    /* Enquiry form. The form opens WhatsApp or the email app, so the site cannot know the
       message was actually sent. This is therefore an "enquiry started", NOT a confirmed lead. */
    var form = document.getElementById('enquiry');
    if (form) form.addEventListener('submit', function (e) {
      track('enquiry_started', { method: (e.submitter && e.submitter.value) || 'unknown' });
    });

    /* Portfolio: which project overlay was opened on the home page */
    var cs = document.getElementById('case');
    if (cs && window.MutationObserver) {
      new MutationObserver(function () {
        if (!cs.hidden) { var t = document.getElementById('case-title'); if (t && t.textContent) track('case_study_open', { project: t.textContent.trim() }); }
      }).observe(cs, { attributes: true, attributeFilter: ['hidden'] });
    }

    /* Portfolio: film plays (play events do not bubble, so listen in the capture phase) */
    document.addEventListener('play', function (e) {
      if (e.target && e.target.tagName === 'VIDEO' && e.target.controls) {
        var h = document.getElementById('case-title');
        track('film_play', { project: (h && h.textContent.trim()) || location.pathname });
      }
    }, true);

    /* Services: each service section seen once per visit */
    if ('IntersectionObserver' in window) {
      var seen = {};
      var io = new IntersectionObserver(function (list) {
        list.forEach(function (en) {
          if (en.isIntersecting && !seen[en.target.id]) { seen[en.target.id] = 1; track('service_view', { service: en.target.id }); }
        });
      }, { threshold: 0.6 });
      document.querySelectorAll('[id^="svc-"]').forEach(function (n) { io.observe(n); });
    }
  }

  /* ---------- consent bar ---------- */
  function bar() {
    if (document.getElementById('ss-consent')) return;
    var d = document.createElement('div');
    d.id = 'ss-consent';
    d.setAttribute('role', 'region');
    d.setAttribute('aria-label', 'Cookie choices');
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:200;max-width:560px;margin:0 auto;padding:14px 16px;background:#fff;color:#141820;border:1px solid #E4E1DA;border-radius:12px;box-shadow:0 8px 30px rgba(20,24,32,.15);font:300 .9rem/1.5 Jost,Futura,"Avenir Next","Helvetica Neue",Arial,sans-serif';
    d.innerHTML = '<p style="margin:0 0 10px">We would like to use privacy-friendly analytics cookies to see which pages and photos people look at. Nothing is switched on unless you accept. <a href="/privacy.html" style="color:inherit">Details</a></p>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" id="ss-yes" style="font:inherit;padding:8px 18px;border-radius:999px;border:1px solid #1E2B47;background:#1E2B47;color:#fff;cursor:pointer">Accept</button>' +
      '<button type="button" id="ss-no" style="font:inherit;padding:8px 18px;border-radius:999px;border:1px solid #1E2B47;background:#fff;color:#1E2B47;cursor:pointer">No thanks</button></div>';
    document.body.appendChild(d);
    d.querySelector('#ss-yes').addEventListener('click', function () { set('yes'); d.remove(); load(); });
    d.querySelector('#ss-no').addEventListener('click', function () { set('no'); d.remove(); });
  }

  /* lets the privacy page offer "change my choice" */
  window.ssConsentReset = function () { clear(); if (CFG.ga4 || CFG.clarity) { bar(); } };

  function start() {
    if (!CFG.ga4 && !CFG.clarity) return;      /* nothing configured: do nothing at all */
    var c = get();
    if (c === 'yes') load(); else if (c !== 'no') bar();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
