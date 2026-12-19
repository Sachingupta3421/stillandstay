/* Still & Stay: consent-gated analytics (v2).
 *
 * TURN ON: set ga4 ("G-XXXXXXXXXX") and/or clarity (short project code) below.
 * These IDs are public by design. With both empty this file does nothing at all.
 *
 * RULES THIS FILE FOLLOWS
 *  - Google Analytics and Clarity load only after the visitor presses Accept.
 *  - Pressing "No thanks", or withdrawing later, stops tracking immediately, deletes
 *    the analytics cookies and (if anything had loaded) reloads the page so no
 *    third-party code keeps running.
 *  - Events carry only: page path, a place on the page, a project or service name.
 *    Never names, phone numbers, emails or form text.
 *  - The page address sent to Google keeps only utm_* campaign tags; every other
 *    query parameter is removed.
 *  - Each event is sent once (listeners are attached once; repeats are filtered).
 */
(function () {
  'use strict';
  var CFG = { ga4: '', clarity: '' };

  var KEY = 'ss_consent_v1';
  var loaded = false;      /* third-party code has been started this page view */
  var active = false;      /* tracking currently permitted (consent given and not withdrawn) */
  var wired = false;       /* listeners attached (only ever once) */
  var recent = {};         /* de-duplication: event key -> last time (ms) */
  var ONCE = {};           /* events that may fire only once per page view */
  var UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id'];

  function store(op, v) {
    try {
      if (op === 'get') return localStorage.getItem(KEY);
      if (op === 'set') localStorage.setItem(KEY, v);
    } catch (e) { /* private mode: the choice is simply asked again next visit */ }
    return null;
  }

  /* ---------- campaign (UTM) handling ---------- */
  function utmQuery() {
    var out = [], p;
    try { p = new URLSearchParams(location.search); } catch (e) { return ''; }
    UTM.forEach(function (k) { var v = p.get(k); if (v) out.push(k + '=' + encodeURIComponent(v.slice(0, 100))); });
    return out.join('&');
  }
  /* Keeps campaign tags when the visitor moves between our own pages BEFORE choosing
     cookies, so the original campaign is not lost. Nothing is stored; it only edits the link. */
  function carryUtm(a) {
    var q = utmQuery();
    if (!q || !a || !a.origin || a.origin !== location.origin || a.hasAttribute('data-utm-done')) return;
    if (/[?&]utm_/.test(a.search)) return;
    a.search = a.search ? a.search + '&' + q : '?' + q;
    a.setAttribute('data-utm-done', '1');
  }
  function cleanLocation() {
    var q = utmQuery();
    return location.origin + location.pathname + (q ? '?' + q : '');
  }
  function cleanReferrer() {
    try { return document.referrer ? new URL(document.referrer).origin + '/' : ''; } catch (e) { return ''; }
  }

  /* ---------- sending events (only while consent is active) ---------- */
  function track(name, params, dedupeKey, windowMs) {
    if (!active) return;
    var now = Date.now(), k = name + '|' + (dedupeKey || '');
    if (ONCE[name] && recent[k]) return;
    if (recent[k] && now - recent[k] < (windowMs || 1000)) return;
    recent[k] = now;
    var safe = { page_path: location.pathname };
    for (var key in params) if (Object.prototype.hasOwnProperty.call(params, key)) safe[key] = String(params[key]).slice(0, 100);
    try { if (CFG.ga4 && window.gtag) window.gtag('event', name, safe); } catch (e) { /* never break the page */ }
    try { if (CFG.clarity && window.clarity) window.clarity('event', name); } catch (e) { /* ignore */ }
  }

  function load() {
    active = true;
    if (loaded) { regrant(); return; }
    loaded = true;
    var debug = /[?&]ga_debug=1/.test(location.search);
    if (CFG.ga4) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window['ga-disable-' + CFG.ga4] = false;
      window.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
      window.gtag('js', new Date());
      var cfg = { allow_google_signals: false, allow_ad_personalization_signals: false, page_location: cleanLocation(), page_referrer: cleanReferrer(), cookie_flags: 'SameSite=Lax;Secure' };
      if (debug) cfg.debug_mode = true;
      window.gtag('config', CFG.ga4, cfg);
      var s = document.createElement('script');
      s.async = true; s.id = 'ss-gtag';
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(CFG.ga4);
      document.head.appendChild(s);
    }
    if (CFG.clarity) {
      (function (c, l, a, r, i, t, y) {
        c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
        t = l.createElement(r); t.async = 1; t.id = 'ss-clarity'; t.src = 'https://www.clarity.ms/tag/' + i;
        y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
      })(window, document, 'clarity', 'script', encodeURIComponent(CFG.clarity));
      window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
    }
    wire();
  }

  /* visitor accepted again after having withdrawn on this same page view */
  function regrant() {
    if (CFG.ga4 && window.gtag) { window['ga-disable-' + CFG.ga4] = false; window.gtag('consent', 'update', { analytics_storage: 'granted' }); }
    if (CFG.clarity && window.clarity) window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
  }

  /* ---------- withdrawing consent ---------- */
  function deleteCookies() {
    var names = document.cookie.split(';').map(function (c) { return c.split('=')[0].trim(); });
    var host = location.hostname, parts = host.split('.');
    var domains = ['', host, '.' + host];
    if (parts.length > 2) domains.push('.' + parts.slice(-2).join('.'));
    names.forEach(function (n) {
      if (!/^(_ga|_gid|_gat|_gcl|_clck|_clsk|CLID|ANONCHK|MR$|MUID|SM$|SRM_B|_dc_gtm)/.test(n)) return;
      domains.forEach(function (d) {
        document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (d ? '; domain=' + d : '');
      });
    });
  }
  function stop() {
    active = false;                                   /* from this instant no event is sent */
    try { if (CFG.ga4) { window['ga-disable-' + CFG.ga4] = true; if (window.gtag) window.gtag('consent', 'update', { analytics_storage: 'denied' }); } } catch (e) { /* ignore */ }
    try { if (CFG.clarity && window.clarity) window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' }); } catch (e) { /* ignore */ }
    deleteCookies();
  }
  function withdraw() {
    var hadLoaded = loaded;
    store('set', 'no');
    stop();
    var bar = document.getElementById('ss-consent'); if (bar) bar.remove();
    /* Google and Clarity scripts cannot be unloaded, so a clean reload guarantees they are gone. */
    if (hadLoaded) setTimeout(function () { location.reload(); }, 50);
  }

  /* ---------- what we measure (attached once) ---------- */
  function wire() {
    if (wired) return;
    wired = true;

    document.addEventListener('click', function (e) {
      if (!active) return;
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a) return;
      var h = a.getAttribute('href') || '';
      var where = (a.closest('section[id]') || {}).id || (a.closest('footer') ? 'footer' : 'page');
      if (h.indexOf('https://wa.me/') === 0) track('whatsapp_click', { location: where }, where + '|' + h.slice(0, 40));
      else if (h.indexOf('mailto:') === 0) track('email_click', { location: where }, where);
      else if (h.indexOf('tel:') === 0) track('phone_click', { location: where }, where);
    }, true);

    /* The form opens WhatsApp or email, so the site cannot know the message was really sent.
       This is "enquiry started", NOT a confirmed lead. */
    var form = document.getElementById('enquiry');
    if (form) form.addEventListener('submit', function (e) {
      var m = (e.submitter && e.submitter.value) || 'unknown';
      track('enquiry_started', { method: m }, m, 1500);
    });

    var cs = document.getElementById('case');
    if (cs && window.MutationObserver) {
      new MutationObserver(function () {
        if (cs.hidden) return;
        var t = document.getElementById('case-title');
        if (t && t.textContent) track('case_study_open', { project: t.textContent.trim() }, t.textContent.trim(), 1500);
      }).observe(cs, { attributes: true, attributeFilter: ['hidden'] });
    }

    ONCE.film_play = true;                              /* each film counted once per page view */
    document.addEventListener('play', function (e) {
      var v = e.target;
      if (!v || v.tagName !== 'VIDEO' || !v.controls) return;   /* skip silent looping previews */
      var overlay = document.getElementById('case'), h = document.getElementById('case-title');
      var name = (overlay && !overlay.hidden && h && h.textContent.trim()) || location.pathname;
      track('film_play', { project: name }, (v.getAttribute('src') || '').slice(-40));
    }, true);

    ONCE.service_view = true;                           /* each service counted once per page view */
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (list) {
        list.forEach(function (en) { if (en.isIntersecting) track('service_view', { service: en.target.id }, en.target.id); });
      }, { threshold: 0.6 });
      document.querySelectorAll('[id^="svc-"]').forEach(function (n) { io.observe(n); });
    }
  }

  /* ---------- consent bar ---------- */
  function bar() {
    var old = document.getElementById('ss-consent'); if (old) old.remove();
    var on = store('get') === 'yes';
    var d = document.createElement('div');
    d.id = 'ss-consent';
    d.setAttribute('role', 'region');
    d.setAttribute('aria-label', 'Cookie choices');
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:200;max-width:560px;margin:0 auto;padding:14px 16px;background:#fff;color:#141820;border:1px solid #767676;border-radius:12px;box-shadow:0 8px 30px rgba(20,24,32,.15);font:300 .9rem/1.5 Jost,Futura,"Avenir Next","Helvetica Neue",Arial,sans-serif';
    var btn = 'font:inherit;padding:8px 18px;border-radius:999px;border:1px solid #1E2B47;cursor:pointer;';
    d.innerHTML = '<p style="margin:0 0 10px">' + (on ? 'Analytics cookies are currently <b>on</b>. You can turn them off at any time.' : 'We would like to use privacy-friendly analytics cookies to see which pages and photos people look at. Nothing is switched on unless you accept.') +
      ' <a href="/privacy.html" style="color:#1E2B47">Details</a></p>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
      (on ? '' : '<button type="button" id="ss-yes" style="' + btn + 'background:#1E2B47;color:#fff">Accept</button>') +
      '<button type="button" id="ss-no" style="' + btn + 'background:#fff;color:#1E2B47">' + (on ? 'Turn off analytics' : 'No thanks') + '</button>' +
      (on ? '<button type="button" id="ss-keep" style="' + btn + 'background:#fff;color:#141820">Keep on</button>' : '') + '</div>';
    document.body.appendChild(d);
    var y = d.querySelector('#ss-yes'), n = d.querySelector('#ss-no'), k = d.querySelector('#ss-keep');
    if (y) y.addEventListener('click', function () { store('set', 'yes'); d.remove(); load(); });
    n.addEventListener('click', function () { if (on) withdraw(); else { store('set', 'no'); d.remove(); } });
    if (k) k.addEventListener('click', function () { d.remove(); });
    (y || n).focus();
  }

  /* used by the "Change my cookie choice" control on the privacy page */
  window.ssConsentReset = function () { if (CFG.ga4 || CFG.clarity) bar(); };

  function start() {
    if (!CFG.ga4 && !CFG.clarity) return;                /* nothing configured: do nothing at all */
    document.addEventListener('click', function (e) {    /* keep campaign tags on internal links until consent is decided */
      if (!active && utmQuery()) carryUtm(e.target.closest && e.target.closest('a[href]'));
    }, true);
    var c = store('get');
    if (c === 'yes') load(); else if (c !== 'no') bar();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
