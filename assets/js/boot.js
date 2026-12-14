/* Načte nastavení webu (soubor site-config.js + případný místní koncept z režimu úprav). */
(function () {
  'use strict';
  var KEY = 'site_draft_v1';
  function norm(s) {
    s = s || {};
    return {
      cutoff: /^([01]\d|2[0-3]):[0-5]\d$/.test(s.cutoff) ? s.cutoff : '09:00',
      texts: s.texts && typeof s.texts === 'object' ? s.texts : {},
      images: s.images && typeof s.images === 'object' ? s.images : {},
      hidden: Array.isArray(s.hidden) ? s.hidden : []
    };
  }
  var draft = null;
  try { draft = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  var B = window.CA_BOOT = {
    key: KEY,
    base: norm(window.CA_SITE),
    state: norm(draft || window.CA_SITE),
    hasDraft: !!draft,
    editing: /[?&]edit(?:[=&#]|$)/.test(location.search)
  };
  window.CA_NORM = norm;
  /* Režim úprav je jen pro přihlášené – ostatní se pošlou na přihlášení do administrace. */
  if (B.editing && !(window.CA_AUTH && window.CA_AUTH.isLoggedIn())) { location.replace('admin.html#web'); return; }
  /* Skryté sekce se schovají hned (bez probliknutí); v režimu úprav zůstávají vidět zeslabené. */
  if (!B.editing && B.state.hidden.length) {
    var css = B.state.hidden.map(function (k) { return '[data-section="' + String(k).replace(/[^a-z0-9_-]/gi, '') + '"]'; }).join(',') + '{display:none!important}';
    if (B.state.hidden.indexOf('menu') !== -1) css += '.mbar{display:none!important}';
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  }
})();
