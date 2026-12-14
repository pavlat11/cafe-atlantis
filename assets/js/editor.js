/* Café Atlantis – aplikace nastavení webu + režim úprav (index.html?edit).
   Upravit lze texty (data-edit), obrázky (data-edit-img) a viditelnost sekcí (data-section).
   Rezervace, formuláře a týdenní menu se v režimu úprav neupravují. */
(function () {
  'use strict';
  var B = window.CA_BOOT; if (!B) return;
  var S = JSON.parse(JSON.stringify(B.state));
  var EDIT = B.editing;
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  function stripDeadline(html) { return html.replace(/(<span data-ca-deadline[^>]*>)[^<]*/g, '$1'); }
  function fillDeadline() { $$('[data-ca-deadline]').forEach(function (el) { el.textContent = S.cutoff; }); }
  function sanitize(html) {
    var t = document.createElement('template'); t.innerHTML = html;
    $$('script,style,iframe,object,embed,link,meta', t.content).forEach(function (n) { n.remove(); });
    $$('*', t.content).forEach(function (n) {
      [].slice.call(n.attributes).forEach(function (a) {
        var nm = a.name.toLowerCase();
        if (nm.indexOf('on') === 0 || nm === 'contenteditable' || nm === 'data-edit' || ((nm === 'href' || nm === 'src' || nm === 'xlink:href') && /^\s*javascript:/i.test(a.value))) n.removeAttribute(a.name);
      });
    });
    return t.innerHTML;
  }

  var textEls = $$('[data-edit]'), imgEls = $$('[data-edit-img]'), sections = $$('[data-section]');
  var orig = { texts: {}, images: {} };
  textEls.forEach(function (el) { orig.texts[el.dataset.edit] = stripDeadline(el.innerHTML); });
  imgEls.forEach(function (el) { orig.images[el.dataset.editImg] = el.getAttribute('src'); });

  /* ---------- Použití nastavení ---------- */
  Object.keys(S.texts).forEach(function (k) {
    var el = document.querySelector('[data-edit="' + k + '"]');
    if (el && typeof S.texts[k] === 'string') el.innerHTML = sanitize(S.texts[k]);
  });
  Object.keys(S.images).forEach(function (k) {
    var el = document.querySelector('[data-edit-img="' + k + '"]');
    if (el && typeof S.images[k] === 'string' && /^(data:image\/|assets\/)/.test(S.images[k])) el.src = S.images[k];
  });
  fillDeadline();

  function applyHidden() {
    sections.forEach(function (sec) { sec.classList.toggle('ca-dim', EDIT && S.hidden.indexOf(sec.dataset.section) !== -1); });
    if (EDIT) return;
    /* odkazy na skryté sekce se schovají */
    $$('a[href^="#"]').forEach(function (a) {
      var id = a.getAttribute('href').slice(1), t = id && document.getElementById(id), sec = t && t.closest('[data-section]');
      if (sec && S.hidden.indexOf(sec.dataset.section) !== -1) a.style.display = 'none';
    });
  }
  applyHidden();
  if (!EDIT) return;

  /* ---------- Režim úprav ---------- */
  document.documentElement.classList.add('ca-edit');
  var timer, msgEl;
  function say(t) { if (msgEl) msgEl.textContent = t; }
  function persist() {
    try { localStorage.setItem(B.key, JSON.stringify(S)); B.hasDraft = true; return true; }
    catch (e) { say('Změnu se nepodařilo uložit – paměť prohlížeče je plná (zkuste menší obrázek).'); return false; }
  }
  function later() { clearTimeout(timer); timer = setTimeout(function () { if (persist()) say('Uloženo v tomto prohlížeči. Aby změny viděli všichni, stáhněte nastavení a nahrajte ho na web.'); }, 400); }

  /* texty */
  textEls.forEach(function (el) {
    el.setAttribute('contenteditable', 'true'); el.setAttribute('spellcheck', 'false');
    el.addEventListener('input', function () {
      var h = stripDeadline(el.innerHTML), k = el.dataset.edit;
      if (h === orig.texts[k]) delete S.texts[k]; else S.texts[k] = sanitize(h);
      later();
    });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); document.execCommand('insertLineBreak'); }
    });
    el.addEventListener('paste', function (e) {
      e.preventDefault();
      document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain'));
    });
  });
  /* odkazy a formuláře v režimu úprav nic nedělají */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a');
    if (a && !a.hasAttribute('download') && !a.closest('#ca-ed')) e.preventDefault();
  }, true);
  document.addEventListener('submit', function (e) { e.preventDefault(); e.stopPropagation(); }, true);

  /* obrázky */
  var holders = [];
  function shrink(file, cb) {
    var fr = new FileReader();
    fr.onload = function () {
      var im = new Image();
      im.onload = function () {
        var max = 1600, r = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * r); c.height = Math.round(im.height * r);
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
        cb(c.toDataURL('image/jpeg', 0.82));
      };
      im.onerror = function () { say('Tento soubor se nepodařilo načíst jako obrázek.'); };
      im.src = fr.result;
    };
    fr.readAsDataURL(file);
  }
  imgEls.forEach(function (img) {
    var par = img.parentElement;
    if (getComputedStyle(par).position === 'static') par.style.position = 'relative';
    var box = document.createElement('div'); box.className = 'ca-imgbtns';
    var pick = document.createElement('button'); pick.type = 'button'; pick.textContent = '📷 Změnit obrázek';
    var back = document.createElement('button'); back.type = 'button'; back.textContent = '↺'; back.title = 'Vrátit původní obrázek';
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.hidden = true;
    box.appendChild(pick); box.appendChild(back); box.appendChild(inp); par.appendChild(box);
    pick.addEventListener('click', function () { inp.click(); });
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0]; inp.value = ''; if (!f) return;
      shrink(f, function (data) {
        var k = img.dataset.editImg, prev = S.images[k];
        S.images[k] = data;
        if (persist()) { img.src = data; say('Obrázek vyměněn (uloženo v tomto prohlížeči).'); }
        else { if (prev) S.images[k] = prev; else delete S.images[k]; }
      });
    });
    back.addEventListener('click', function () {
      var k = img.dataset.editImg; delete S.images[k]; img.src = orig.images[k]; persist(); say('Vrácen původní obrázek.');
    });
    holders.push({ img: img, box: box });
  });
  function place() {
    holders.forEach(function (h) {
      h.box.style.left = h.img.offsetLeft + 12 + 'px';
      h.box.style.top = h.img.offsetTop + 12 + (h.img.classList.contains('hero-bg') ? 110 : 0) + 'px';
    });
  }
  place(); window.addEventListener('resize', place); window.addEventListener('load', place);
  [300, 1000, 2500].forEach(function (t) { setTimeout(place, t); });

  /* panel */
  var ed = document.createElement('div'); ed.id = 'ca-ed'; ed.className = 'ca-ed';
  ed.innerHTML = '<div class="ca-ed-row"><strong>Režim úprav</strong>' +
    '<label>Rezervace na dnešek do <input type="time" id="ca-cutoff" required></label>' +
    '<button type="button" id="ca-secbtn">Sekce ▾</button><span class="ca-sp"></span>' +
    '<button type="button" id="ca-export" class="ca-primary">Stáhnout nastavení</button>' +
    '<button type="button" id="ca-reset">Zahodit změny</button>' +
    '<a class="ca-b" href="index.html">Ukončit úpravy</a></div>' +
    '<div class="ca-ed-pop" id="ca-pop" hidden></div>' +
    '<p class="ca-ed-msg" id="ca-msg" role="status">Klikněte na text a pište. Obrázky měníte tlačítkem „Změnit obrázek“. Rezervace a formuláře se neupravují.' + (B.hasDraft ? ' Máte rozpracované změny uložené v tomto prohlížeči.' : '') + '</p>';
  document.body.appendChild(ed);
  msgEl = document.getElementById('ca-msg');

  var cut = document.getElementById('ca-cutoff'); cut.value = S.cutoff;
  cut.addEventListener('change', function () {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(cut.value)) { cut.value = S.cutoff; return; }
    S.cutoff = cut.value;
    if (persist()) location.reload(); /* překreslí týdenní menu s novým časem */
  });

  var pop = document.getElementById('ca-pop');
  sections.forEach(function (sec) {
    var l = document.createElement('label'), c = document.createElement('input');
    c.type = 'checkbox'; c.checked = S.hidden.indexOf(sec.dataset.section) === -1;
    c.addEventListener('change', function () {
      var k = sec.dataset.section, i = S.hidden.indexOf(k);
      if (c.checked && i !== -1) S.hidden.splice(i, 1);
      if (!c.checked && i === -1) S.hidden.push(k);
      applyHidden(); persist(); say(c.checked ? 'Sekce je zobrazená.' : 'Sekce bude pro návštěvníky skrytá (tady je vidět zeslabeně).');
    });
    l.appendChild(c); l.appendChild(document.createTextNode(' ' + sec.dataset.sectionName)); pop.appendChild(l);
  });
  document.getElementById('ca-secbtn').addEventListener('click', function () { pop.hidden = !pop.hidden; });

  document.getElementById('ca-export').addEventListener('click', function () {
    var js = '/* Nastavení webu – vygenerováno v režimu úprav. Nahraďte tímto souborem assets/js/site-config.js v repozitáři. */\nwindow.CA_SITE = ' + JSON.stringify(S, null, 2) + ';\n';
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([js], { type: 'text/javascript' })); a.download = 'site-config.js';
    document.body.appendChild(a); a.click(); a.remove();
    say('Staženo: site-config.js. Nahrajte ho do repozitáře na místo assets/js/site-config.js – po nasazení změny uvidí všichni.');
  });
  document.getElementById('ca-reset').addEventListener('click', function () {
    if (confirm('Zahodit všechny změny z tohoto prohlížeče a vrátit zveřejněnou podobu webu?')) { localStorage.removeItem(B.key); location.reload(); }
  });
})();
