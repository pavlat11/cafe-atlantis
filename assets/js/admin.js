(function () {
  'use strict';
  var C = window.CA, esc = C.esc;
  var STAT = { nova: 'Nová', vyrizena: 'Vydáno', zrusena: 'Zrušená' };
  var CSTAT = { nova: 'Nová', v_reseni: 'V řešení', potvrzeno: 'Potvrzeno', uzavreno: 'Uzavřeno' };
  function $(s) { return document.querySelector(s); }
  function flash(t) { var f = $('#flash'); f.textContent = t; f.hidden = false; clearTimeout(flash.t); flash.t = setTimeout(function () { f.hidden = true; }, 4000); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  function money(n) { return n.toLocaleString('cs-CZ') + ' Kč'; }

  /* ---------- Ukázková data při prvním otevření ---------- */
  function seed() {
    if (C.load('ca_seeded', false)) return;
    var mon = C.displayMonday(), d1 = C.today() < mon ? mon : (C.isWeekend(C.today()) ? mon : C.today());
    var w = C.getWeek(mon), ds = C.dishes(w[d1]);
    if (ds.length > 2 && !C.list('reservations').length) {
      var soup = ds[0].name, m1 = ds[1].name, m2 = ds[2].name;
      C.setList('reservations', [
        { code: 'A00002', day: d1, name: 'Jana Svobodová', phone: '603 456 789', email: 'jana@example.cz', time: '12:30', takeaway: true, bag: true, note: 'Bez cibule', items: [{ qty: 2, type: 'soup', name: soup }, { qty: 2, type: 'main', name: m2 }], total: C.calc(2, 2, true, true), status: 'nova', created: '' },
        { code: 'A00001', day: d1, name: 'Petr Novák', phone: '777 123 456', email: 'petr@example.cz', time: '11:45', takeaway: false, bag: false, note: '', items: [{ qty: 1, type: 'soup', name: soup }, { qty: 1, type: 'main', name: m1 }], total: C.calc(1, 1, false, false), status: 'nova', created: '' }
      ]);
      if ((C.load('ca_seq', 0) || 0) < 2) C.store('ca_seq', 2);
    }
    C.setList('contacts', C.list('contacts').concat([
      { email: 'jana@example.cz', name: 'Jana Svobodová', source: 'rezervace', subscribed: true, created: C.today() },
      { email: 'info@firma-tabor.cz', name: 'Firma Tábor s.r.o.', source: 'web', subscribed: true, created: C.today() }
    ]));
    C.setList('catering', C.list('catering').concat([{ event_type: 'Firemní akce', place: 'Tábor, zasedačka firmy', event_date: C.addDays(C.today(), 14), time_from: '09:00', time_to: '13:00', guests: '25', staff: 'ne', budget: 'cca 400 Kč na osobu', message: 'Coffee break a obložené mísy, 3 vegetariáni.', name: 'Martin Dvořák', company: 'Firma Tábor s.r.o.', email: 'info@firma-tabor.cz', phone: '381 000 000', status: 'nova', created: C.today() + ' 10:12' }]));
    C.store('ca_seeded', true);
  }
  seed();
  $('#reset').addEventListener('click', function () { if (confirm('Smazat vše a obnovit ukázková data?')) { C.resetAll(); seed(); location.reload(); } });

  /* ---------- Záložky ---------- */
  function show(tab) {
    if (!/^(rezervace|menu|kontakty|catering|emaily|web)$/.test(tab)) tab = 'rezervace';
    document.querySelectorAll('[data-page]').forEach(function (p) { p.hidden = p.dataset.page !== tab; });
    document.querySelectorAll('[data-tab]').forEach(function (a) { a.classList.toggle('active', a.dataset.tab === tab); });
    ({ rezervace: renderRez, menu: renderMenu, kontakty: renderContacts, catering: renderCat, emaily: renderMail, web: renderWeb })[tab]();
  }
  window.addEventListener('hashchange', function () { show(location.hash.slice(1)); });
  function badges() {
    var r = C.list('reservations').filter(function (x) { return x.day === C.today() && x.status === 'nova'; }).length;
    var c = C.list('catering').filter(function (x) { return x.status === 'nova'; }).length;
    $('#b-rez').hidden = !r; $('#b-rez').textContent = r;
    $('#b-cat').hidden = !c; $('#b-cat').textContent = c;
  }

  /* ---------- Rezervace ---------- */
  var rezDay = C.isWeekend(C.today()) ? C.displayMonday() : C.today();
  $('#rez-date').addEventListener('change', function () { if (this.value) { rezDay = this.value; renderRez(); } });
  document.querySelectorAll('[data-dshift]').forEach(function (b) { b.addEventListener('click', function () { rezDay = C.addDays(rezDay, +b.dataset.dshift); renderRez(); }); });
  $('#rez-today').addEventListener('click', function () { rezDay = C.today(); renderRez(); });
  function renderRez() {
    badges();
    $('#rez-date').value = rezDay;
    $('#rez-title').textContent = 'Rezervace – ' + C.dayName(rezDay) + ' ' + C.dateCz(rezDay, true);
    var all = C.list('reservations'), rows = all.filter(function (r) { return r.day === rezDay; }).sort(function (a, b) { return a.time < b.time ? -1 : 1; });
    var menuDishes = C.dishes(C.getWeek(C.mondayOf(rezDay))[rezDay]);
    var counts = {}, order = [];
    menuDishes.forEach(function (d) { counts[d.name] = { type: d.type, qty: 0 }; order.push(d.name); });
    var active = 0, take = 0, portions = 0, rev = 0;
    rows.forEach(function (r) {
      if (r.status === 'zrusena') return;
      active++; if (r.takeaway) take++; rev += r.total || 0;
      r.items.forEach(function (it) { if (!counts[it.name]) { counts[it.name] = { type: it.type, qty: 0 }; order.push(it.name); } counts[it.name].qty += it.qty; portions += it.qty; });
    });
    var h = '', no = 0;
    order.forEach(function (n) { var c = counts[n]; if (c.type !== 'soup') no++; h += '<div class="stat' + (c.qty ? '' : ' zero') + '"><span>' + (c.type === 'soup' ? 'Polévka' : no + '.') + ' ' + esc(n) + '</span><strong>' + c.qty + ' ks</strong></div>'; });
    h += '<div class="stat dark"><span>Rezervací / s sebou</span><strong>' + active + ' / ' + take + '</strong></div><div class="stat dark"><span>Porcí celkem · tržba</span><strong>' + portions + ' · ' + money(rev) + '</strong></div>';
    $('#rez-stats').innerHTML = h;
    if (!rows.length) { $('#rez-table').innerHTML = '<p class="empty">Na tento den zatím žádné rezervace. Zkuste si jednu udělat na <a href="index.html#menu">webu</a>.</p>'; }
    else {
      var t = '<div class="table-wrap"><table class="table"><thead><tr><th>Čas</th><th>Kód</th><th>Jméno / kontakt</th><th>Objednávka</th><th>Pozn.</th><th>Cena</th><th>Stav</th><th class="no-print"></th></tr></thead><tbody>';
      rows.forEach(function (r) {
        var idx = all.indexOf(r);
        t += '<tr class="st-' + r.status + '"><td><strong>' + esc(r.time) + '</strong>' + (r.takeaway ? '<br><span class="tag">S SEBOU' + (r.bag ? ' + taška' : '') + '</span>' : '') + '</td><td>' + esc(r.code) + '</td>' +
          '<td><strong>' + esc(r.name) + '</strong><br><a href="tel:' + esc(r.phone) + '">' + esc(r.phone) + '</a><br><small>' + esc(r.email) + '</small></td><td>' +
          r.items.map(function (it) { return '<div><b>' + it.qty + '×</b> ' + (it.type === 'soup' ? 'Polévka: ' : '') + esc(it.name) + '</div>'; }).join('') + '</td><td>' + esc(r.note) + '</td><td>' + money(r.total || 0) + '</td>' +
          '<td><span class="status s-' + r.status + '">' + STAT[r.status] + '</span></td><td class="no-print">' +
          (r.status !== 'vyrizena' ? '<button class="btn small ok" data-st="vyrizena" data-i="' + idx + '">Vydáno</button> ' : '') +
          (r.status !== 'zrusena' ? '<button class="btn small" data-st="zrusena" data-i="' + idx + '">Zrušit</button> ' : '') +
          (r.status !== 'nova' ? '<button class="btn small" data-st="nova" data-i="' + idx + '">Vrátit</button>' : '') + '</td></tr>';
      });
      $('#rez-table').innerHTML = t + '</tbody></table></div>';
    }
    var up = {};
    all.forEach(function (r) { if (r.day >= C.today() && r.status !== 'zrusena') { up[r.day] = up[r.day] || { n: 0, p: 0 }; up[r.day].n++; r.items.forEach(function (i) { up[r.day].p += i.qty; }); } });
    $('#rez-upcoming').innerHTML = Object.keys(up).sort().map(function (d) { return '<button class="chip' + (d === rezDay ? ' active' : '') + '" data-goday="' + d + '"><b>' + C.dayName(d, true) + ' ' + C.dateCz(d) + '</b> ' + up[d].n + ' rez. · ' + up[d].p + ' porcí</button>'; }).join('') || '<span class="muted">Žádné nadcházející rezervace.</span>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-st]');
    if (b) {
      if (b.dataset.st === 'zrusena' && !confirm('Opravdu zrušit rezervaci?')) return;
      var l = C.list('reservations'); l[+b.dataset.i].status = b.dataset.st; C.setList('reservations', l); renderRez(); return;
    }
    var g = e.target.closest('[data-goday]'); if (g) { rezDay = g.dataset.goday; renderRez(); }
  });

  /* ---------- Jídelníček ---------- */
  var wMon = C.displayMonday();
  document.querySelectorAll('[data-wshift]').forEach(function (b) { b.addEventListener('click', function () { wMon = C.addDays(wMon, +b.dataset.wshift); renderMenu(); }); });
  $('#w-this').addEventListener('click', function () { wMon = C.displayMonday(); renderMenu(); });
  var tpl = document.getElementById('dish-tpl').innerHTML;
  function rowEl(type, name) {
    var w = document.createElement('div'); w.innerHTML = tpl; var r = w.firstElementChild;
    r.querySelector('.dish-name').value = name || ''; setType(r, type); return r;
  }
  function setType(r, t) { r.classList.toggle('is-soup', t === 'soup'); r.dataset.type = t; r.querySelector('.type-tgl').textContent = t === 'soup' ? 'Polévka' : 'Hlavní'; }
  function renderMenu() {
    $('#menu-send-n').textContent = subscribers().length;
    $('#menu-title').textContent = 'Jídelníček ' + C.dateCz(wMon) + ' – ' + C.dateCz(C.addDays(wMon, 4), true);
    var w = C.getWeek(wMon), f = $('#menu-form'); f.innerHTML = '';
    for (var i = 0; i < 5; i++) {
      var d = C.addDays(wMon, i), row = w[d] || { closed: false, note: '', dishes: [] };
      var s = document.createElement('section'); s.className = 'menu-day'; s.dataset.day = d; s.dataset.dayname = C.dayName(d).toLowerCase();
      s.innerHTML = '<header class="md-head"><h2>' + C.dayName(d) + ' <span>' + C.dateCz(d) + '</span></h2><label><input type="checkbox" class="closed"' + (row.closed ? ' checked' : '') + '> Zavřeno</label></header><div class="dish-list"></div>' +
        '<div class="md-tools"><button type="button" class="btn small" data-add="soup">+ Polévka</button><button type="button" class="btn small" data-add="main">+ Hlavní jídlo</button><button type="button" class="btn small" data-paste-toggle>📋 Vložit z Wordu</button><input class="md-note" maxlength="255" placeholder="Poznámka ke dni (např. Státní svátek)" value="' + esc(row.note || '') + '"></div>' +
        '<div class="day-paste" hidden><textarea rows="6" placeholder="Vložte jídelníček na tento den – každé jídlo na nový řádek."></textarea><div class="paste-actions"><button type="button" class="btn primary" data-paste-apply>Rozdělit jídla</button><label><input type="checkbox" class="paste-append"> Přidat k současným (jinak nahradit)</label></div></div>';
      var list = s.querySelector('.dish-list'), ds = row.dishes && row.dishes.length ? row.dishes : [{ type: 'soup', name: '' }, { type: 'main', name: '' }, { type: 'main', name: '' }];
      ds.forEach(function (x) { list.appendChild(rowEl(x.type, x.name)); });
      f.appendChild(s);
    }
  }
  function collectMenu() {
    var days = {};
    document.querySelectorAll('#menu-form .menu-day').forEach(function (s) {
      var dishes = [];
      s.querySelectorAll('.dish-row').forEach(function (r) { var n = r.querySelector('.dish-name').value.trim(); if (n) dishes.push({ type: r.dataset.type === 'soup' ? 'soup' : 'main', name: n }); });
      days[s.dataset.day] = { closed: s.querySelector('.closed').checked, note: s.querySelector('.md-note').value.trim(), dishes: dishes };
    });
    return days;
  }
  function subscribers() { return C.list('contacts').filter(function (c) { return c.subscribed; }); }
  function menuText(days) {
    return Object.keys(days).sort().map(function (d) {
      var r = days[d], t = C.dayName(d) + ' ' + C.dateCz(d) + '\n';
      if (r.closed) return t + '  Zavřeno' + (r.note ? ' – ' + r.note : '');
      return t + r.dishes.map(function (x) { return '  ' + (x.type === 'soup' ? 'Polévka: ' : '• ') + x.name; }).join('\n') + (r.note ? '\n  ' + r.note : '');
    }).join('\n\n');
  }
  $('#menu-save').addEventListener('click', function () {
    var days = collectMenu(), send = $('#menu-send-chk').checked, subs = subscribers();
    if (send && !subs.length) { flash('Nejsou žádní odběratelé, jídelníček se neodesílá.'); return; }
    if (send && !confirm('Uložit jídelníček a odeslat ho ' + subs.length + ' odběratelům?')) return;
    C.saveWeek(wMon, days);
    if (!send) { flash('Jídelníček uložen a zobrazuje se na webu.'); return; }
    C.queueMail(subs.map(function (c) { return c.email; }), 'Polední menu Café Atlantis ' + C.dateCz(wMon) + ' – ' + C.dateCz(C.addDays(wMon, 4), true),
      menuText(days) + '\n\n—\nOdhlásit odběr: odkaz v patičce e-mailu (v ostré verzi).', 'menu');
    $('#menu-send-chk').checked = false;
    flash('Jídelníček uložen. Ukázka: odeslání ' + subs.length + ' odběratelům je zapsáno v záložce E-maily.');
  });
  /* ---------- Úpravy webu ---------- */
  function renderWeb() {
    var B = window.CA_BOOT; $('#w-cutoff').value = B.state.cutoff;
    $('#w-state').textContent = B.hasDraft ? 'V tomto prohlížeči máte rozpracované změny webu (ještě nejsou zveřejněné pro návštěvníky).' : 'Žádné rozpracované změny.';
  }
  $('#w-cutoff-save').addEventListener('click', function () {
    var v = $('#w-cutoff').value, B = window.CA_BOOT;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) { flash('Zadejte čas ve tvaru HH:MM.'); return; }
    var s = JSON.parse(JSON.stringify(B.state)); s.cutoff = v;
    try { localStorage.setItem(B.key, JSON.stringify(s)); B.state = s; B.hasDraft = true; } catch (e) { flash('Čas se nepodařilo uložit.'); return; }
    renderWeb(); flash('Čas uzávěrky uložen v tomto prohlížeči (' + v + '). Ke zveřejnění stáhněte nastavení v režimu úprav.');
  });
  $('#w-discard').addEventListener('click', function () {
    if (confirm('Zahodit všechny změny webu z tohoto prohlížeče?')) { localStorage.removeItem(window.CA_BOOT.key); location.reload(); }
  });
  $('#logout').addEventListener('click', function () { CA_AUTH.logout(); location.reload(); });
  function renderMail() {
    var l = C.list('outbox');
    $('#mail-list').innerHTML = l.length ? l.map(function (m) {
      return '<details class="panel" style="margin-bottom:10px"><summary><b>' + esc(m.subject) + '</b> <span class="muted small">· ' + esc(m.created) + ' · komu: ' +
        (m.to.length > 1 ? m.to.length + ' odběratelů' : esc(m.to[0])) + '</span></summary><p class="muted small">' + esc(m.to.join(', ')) + '</p><pre style="white-space:pre-wrap;margin:0;font:inherit">' + esc(m.body) + '</pre></details>';
    }).join('') : '<p class="empty">Zatím nic. Udělejte rezervaci na webu, nebo uložte jídelníček se zaškrtnutým odesláním.</p>';
  }
  $('#menu-form').addEventListener('click', function (e) {
    var t = e.target, row = t.closest('.dish-row'), s = t.closest('.menu-day');
    if (t.closest('.type-tgl')) setType(row, row.dataset.type === 'soup' ? 'main' : 'soup');
    else if (t.closest('[data-del]')) row.remove();
    else if (t.closest('[data-move]')) {
      var dir = +t.closest('[data-move]').dataset.move;
      if (dir < 0 && row.previousElementSibling) row.parentNode.insertBefore(row, row.previousElementSibling);
      if (dir > 0 && row.nextElementSibling) row.parentNode.insertBefore(row.nextElementSibling, row);
    } else if (t.closest('[data-add]')) { var r = rowEl(t.closest('[data-add]').dataset.add, ''); s.querySelector('.dish-list').appendChild(r); r.querySelector('.dish-name').focus(); }
    else if (t.closest('[data-paste-toggle]')) { var b = s.querySelector('.day-paste'); b.hidden = !b.hidden; if (!b.hidden) b.querySelector('textarea').focus(); }
    else if (t.closest('[data-paste-apply]')) {
      var a = s.querySelector('.day-paste textarea'), l = parseDishes(a.value.split(/\r?\n/));
      if (!l.length) return a.focus();
      fillDay(s, l, s.querySelector('.paste-append').checked); a.value = ''; s.querySelector('.day-paste').hidden = true;
    }
  });
  function fillDay(s, list, append) {
    var h = s.querySelector('.dish-list'); if (!append) h.innerHTML = '';
    list.forEach(function (d) { h.appendChild(rowEl(d.type, d.name)); });
    s.classList.remove('flash'); void s.offsetWidth; s.classList.add('flash');
  }
  /* rozpoznání jídel z Wordu */
  var E = '(?=$|[^a-záčďéěíňóřšťúůýž])';
  var SOUP = new RegExp('(pol[ée]vk|v[ýy]var|kr[ée]m' + E + '|kr[ée]mov|bor[šs][čc]|česne[čc]k|kulajd|zel[ňn]a[čc]k|brambora[čc]k|dr[šs][tť]kov|minestrone|consomm|gazpacho|(fazolov|hrachov|čočkov|cizrnov|gulášov|zeleninov|rajčatov|houbov|kmínov|cibulov|dýňov|brokolicov|květákov|frankfurtsk|kapustov|celerov|mrkvov|pórkov|špenátov)[áa]' + E + ')', 'i');
  var HSOUP = /^(pol[ée]vk[ay]|pol[ée]vky)\s*:?$/i, HMAIN = /^(hlavn[íi]\s+j[íi]dl[ao]|hlavn[íi]\s+chody?|j[íi]dla)\s*:?$/i;
  var DAY = new RegExp('^(pond[ěe]l[íi]|[úu]ter[ýy]|st[řr]eda|[čc]tvrtek|p[áa]tek|sobota|ned[ěe]le)' + E, 'i');
  function clean(line) {
    var s = line.replace(/\u00a0/g, ' ').replace(/\t+/g, ' ').trim();
    s = s.replace(/^\s*(\d+\s*[.)]|[-–•*·●▪]+)\s*/, '');
    s = s.replace(/^\s*\d+([.,]\d+)?\s*(g|kg|l|ml|dl|ks)\b\.?\s*/i, '');
    s = s.replace(/\s*[-–]?\s*\d+\s*(,-|,–|kč|kc|czk)\.?\s*$/i, '');
    s = s.replace(/\s*\(\s*[\d,\s]+\)\s*$/, '');
    s = s.replace(/\s+\d+([.,]\d+)?\s*(g|kg|l|ml|dl)\.?$/i, '');
    return s.replace(/\s{2,}/g, ' ').trim();
  }
  function parseDishes(lines) {
    var out = [], mode = null;
    lines.forEach(function (raw) {
      var s = clean(raw); if (!s) return;
      if (HSOUP.test(s)) { mode = 'soup'; return; }
      if (HMAIN.test(s)) { mode = 'main'; return; }
      if (/^(polední\s+)?menu\b/i.test(s) && s.length < 40) return;
      var type = null, m = s.match(/^(pol[ée]vka|pol\.)\s*[:\-–]?\s*(.+)$/i);
      if (m) { type = 'soup'; s = m[2].trim(); }
      if (!type) type = mode || (SOUP.test(s) ? 'soup' : 'main');
      out.push({ type: type, name: s.charAt(0).toUpperCase() + s.slice(1) });
    });
    if (out.length > 1 && !out.some(function (d) { return d.type === 'soup'; })) out[0].type = 'soup';
    return out;
  }
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  $('#week-apply').addEventListener('click', function () {
    var msg = $('#week-msg'), secs = {}, cur = null, buckets = {}, order = [];
    document.querySelectorAll('#menu-form .menu-day').forEach(function (s) { secs[norm(s.dataset.dayname)] = s; });
    $('#week-text').value.split(/\r?\n/).forEach(function (raw) {
      var line = raw.replace(/\u00a0/g, ' ').trim(), m = line.match(DAY);
      if (m) {
        cur = norm(m[1]); if (!buckets[cur]) { buckets[cur] = []; order.push(cur); }
        var rest = line.slice(m[0].length).replace(/^[\s,.:–-]*(\d{1,2}\s*\.\s*\d{1,2}\s*\.?\s*(\d{2,4})?)?[\s:–-]*/, '');
        if (rest) buckets[cur].push(rest); return;
      }
      if (cur) buckets[cur].push(line);
    });
    if (!order.length) { msg.textContent = 'Nenašel jsem žádný den (Pondělí, Úterý…). Pro jeden den použijte „Vložit z Wordu“ u konkrétního dne.'; msg.className = 'paste-msg err'; return; }
    var done = [];
    order.forEach(function (k) { var l = parseDishes(buckets[k]); if (secs[k] && l.length) { fillDay(secs[k], l, false); done.push(secs[k].dataset.dayname); } });
    msg.textContent = 'Rozděleno: ' + done.join(', ') + '. Zkontrolujte a uložte.'; msg.className = 'paste-msg ok';
  });

  /* ---------- Kontakty ---------- */
  function renderContacts() {
    var l = C.list('contacts');
    $('#c-count').textContent = l.filter(function (c) { return c.subscribed; }).length + ' odběratelů z ' + l.length;
    if (!l.length) { $('#c-table').innerHTML = '<p class="empty">Žádné kontakty.</p>'; return; }
    $('#c-table').innerHTML = '<div class="table-wrap"><table class="table"><thead><tr><th>E-mail</th><th>Jméno</th><th>Zdroj</th><th>Přidáno</th><th>Odběr</th><th></th></tr></thead><tbody>' +
      l.map(function (c, i) { return '<tr><td>' + esc(c.email) + '</td><td>' + esc(c.name) + '</td><td><span class="tag">' + esc(c.source) + '</span></td><td>' + esc(c.created) + '</td><td>' + (c.subscribed ? '<span class="status s-vyrizena">Ano</span>' : '<span class="status s-zrusena">Ne</span>') + '</td><td><button class="btn small" data-ctog="' + i + '">' + (c.subscribed ? 'Odhlásit' : 'Přihlásit') + '</button> <button class="btn small" data-cdel="' + i + '">Smazat</button></td></tr>'; }).join('') + '</tbody></table></div>';
  }
  function addContact(email, name, src) {
    email = email.trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return 'bad';
    var l = C.list('contacts'); if (l.some(function (c) { return c.email === email; })) return 'dup';
    C.push('contacts', { email: email, name: name || '', source: src, subscribed: true, created: C.today() }); return 'new';
  }
  $('#c-add').addEventListener('submit', function (e) { e.preventDefault(); var r = addContact(this.email.value, this.name.value, 'ručně'); flash(r === 'new' ? 'Kontakt přidán.' : r === 'dup' ? 'Kontakt už existuje.' : 'Neplatný e-mail.'); this.reset(); renderContacts(); });
  $('#c-import').addEventListener('submit', function (e) {
    e.preventDefault(); var n = { new: 0, dup: 0, bad: 0 };
    this.bulk.value.split(/\r?\n/).forEach(function (line) {
      if (!line.trim()) return;
      var parts = line.split(/[;,\t]/).map(function (x) { return x.trim(); }), em = '', nm = [];
      parts.forEach(function (p) { if (!em && p.indexOf('@') > -1) em = p; else if (p) nm.push(p); });
      n[addContact(em, nm.join(' '), 'import')]++;
    });
    flash('Import hotov: nových ' + n.new + ', už existovalo ' + n.dup + ', neplatných ' + n.bad + '.'); this.reset(); renderContacts();
  });
  $('#c-export').addEventListener('click', function () {
    var csv = '\ufeffE-mail;Jméno;Zdroj;Odběr;Přidáno\n' + C.list('contacts').map(function (c) { return [c.email, c.name, c.source, c.subscribed ? 'ano' : 'ne', c.created].join(';'); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'kontakty.csv'; a.click();
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-ctog]'), d = e.target.closest('[data-cdel]'), l;
    if (t) { l = C.list('contacts'); l[+t.dataset.ctog].subscribed = !l[+t.dataset.ctog].subscribed; C.setList('contacts', l); renderContacts(); }
    if (d && confirm('Smazat kontakt?')) { l = C.list('contacts'); l.splice(+d.dataset.cdel, 1); C.setList('contacts', l); renderContacts(); }
    var cs = e.target.closest('[data-cst]');
    if (cs) { l = C.list('catering'); l[+cs.dataset.i].status = cs.dataset.cst; C.setList('catering', l); renderCat(); }
  });

  /* ---------- Catering ---------- */
  function renderCat() {
    badges();
    var l = C.list('catering');
    if (!l.length) { $('#cat-list').innerHTML = '<p class="empty">Zatím žádné poptávky.</p>'; return; }
    $('#cat-list').innerHTML = l.map(function (r, i) {
      return '<article class="panel cat st-' + r.status + '"><header><h2>' + esc(r.event_type) + ' · ' + (r.event_date ? C.dayName(r.event_date, true) + ' ' + C.dateCz(r.event_date, true) : '') + ' · ' + esc(r.guests) + ' os.</h2><span class="status s-' + r.status + '">' + CSTAT[r.status] + '</span></header>' +
        '<div class="cat-facts"><div><small>Místo</small>' + esc(r.place) + '</div><div><small>Čas</small>' + esc(r.time_from) + ' – ' + esc(r.time_to) + '</div><div><small>Obsluha</small>' + (r.staff === 'ano' ? 'Ano' : 'Ne') + '</div><div><small>Finanční představa</small>' + (esc(r.budget) || '—') + '</div></div>' +
        '<p><strong>' + esc(r.name) + '</strong>' + (r.company ? ', ' + esc(r.company) : '') + ' · <a href="mailto:' + esc(r.email) + '">' + esc(r.email) + '</a> · <a href="tel:' + esc(r.phone) + '">' + esc(r.phone) + '</a> <small class="muted">· přijato ' + esc(r.created) + '</small></p>' +
        (r.message ? '<p class="msg">' + esc(r.message) + '</p>' : '') +
        Object.keys(CSTAT).filter(function (k) { return k !== r.status; }).map(function (k) { return '<button class="btn small" data-cst="' + k + '" data-i="' + i + '">' + CSTAT[k] + '</button>'; }).join(' ') + '</article>';
    }).join('');
  }

  show(location.hash.slice(1));
})();
