(function () {
  'use strict';
  var C = window.CA, I = window.CA_ICONS, esc = C.esc;
  var MAX = 20;

  /* ---------- Data týdne ---------- */
  var mon = C.displayMonday(), week = C.getWeek(mon), today = C.today();
  var days = [];
  for (var i = 0; i < 7; i++) {
    var d = C.addDays(mon, i), row = week[d];
    if (C.isWeekend(d) && !(row && C.dishes(row).length)) continue;
    days.push({ date: d, row: row, dishes: C.dishes(row) });
  }
  var openDays = days.filter(function (x) { return x.dishes.length; });
  var wl = document.getElementById('week-label');
  if (wl) wl.textContent = openDays.length ? C.dateCz(openDays[0].date).replace(/\.$/, '') + ' – ' + C.dateCz(openDays[openDays.length - 1].date, true) : 'připravujeme';

  /* ---------- Karta Dnes v menu ---------- */
  var tc = document.getElementById('today-card');
  var hero = openDays.filter(function (x) { return x.date === today; })[0] || openDays.filter(function (x) { return x.date > today; })[0];
  if (tc) {
    if (hero) {
      var h = '<div class="tc-head"><span class="live-dot"></span><strong>' + (hero.date === today ? 'Dnes v menu' : 'Menu – ' + C.dayName(hero.date).toLowerCase()) + '</strong><span class="tc-date">' + C.dateCz(hero.date) + '</span></div>', n = 0;
      hero.dishes.forEach(function (x) { if (x.type === 'soup') h += '<p class="tc-soup">' + I.bowl + ' ' + esc(x.name) + '</p>'; });
      h += '<ol class="tc-list">';
      hero.dishes.forEach(function (x) { if (x.type !== 'soup') { n++; h += '<li><span>' + n + '</span>' + esc(x.name) + '</li>'; } });
      h += '</ol><div class="tc-foot"><span>Rezervace do ' + C.DEADLINE + '</span><span>' + I.clock + ' 11:00–14:00</span></div>';
      tc.innerHTML = h;
    } else {
      tc.innerHTML = '<div class="tc-head"><strong>Káva a zákusky</strong></div><p class="tc-soup">Polední menu podáváme Po–Pá 11:00–14:00.</p>';
    }
  }

  /* ---------- Týdenní tabule ---------- */
  var board = document.getElementById('week-board');
  if (board) {
    var html = '';
    days.forEach(function (x) {
      var d = x.date, isToday = d === today, past = d < today, book = x.dishes.length && !C.cutoffPassed(d);
      var label = C.dayName(d, true) + ' ' + C.dateCz(d), tag = past ? 'details' : 'article';
      html += '<' + tag + ' class="dcard' + (isToday ? ' is-today' : '') + (past ? ' is-past' : '') + (!book ? ' is-locked' : '') + '" data-day="' + d + '" data-label="' + label + '" id="den-' + d + '">';
      if (past) html += '<summary class="dcard-sum"><span><b>' + C.dayName(d) + '</b> ' + C.dateCz(d) + '</span><span class="muted small">Proběhlo · zobrazit menu</span></summary>';
      html += '<div class="dcard-in"><div class="dcard-side"><span class="dc-wd">' + C.dayName(d) + '</span><span class="dc-num">' + C.parse(d).getDate() + '</span><span class="dc-mon">' + C.monthGen(d) + '</span>' + (isToday ? '<span class="dc-flag">Dnes</span>' : '') + '</div><div class="dcard-body">';
      if (x.dishes.length) {
        html += '<ul class="dlist">';
        var n = 0;
        x.dishes.forEach(function (dish, idx) {
          var soup = dish.type === 'soup';
          if (!soup) n++;
          html += '<li class="ditem' + (soup ? ' is-soup' : '') + '" data-type="' + (soup ? 'soup' : 'main') + '"><span class="di-no">' + (soup ? I.bowl : n) + '</span>' +
            '<span class="di-name">' + (soup ? '<small>Polévka</small>' : '') + '<span class="di-text">' + esc(dish.name) + '</span></span>';
          if (book) html += '<span class="qty"><button type="button" class="q-btn q-minus" data-step="-1" aria-label="Ubrat: ' + esc(dish.name) + '">−</button>' +
            '<input type="number" data-idx="' + idx + '" value="0" min="0" max="' + MAX + '" inputmode="numeric" aria-label="Počet porcí: ' + esc(dish.name) + '">' +
            '<button type="button" class="q-btn q-plus" data-step="1" aria-label="Rezervovat: ' + esc(dish.name) + '"><span class="q-ico">+</span><span class="q-txt">Rezervovat</span></button></span>';
          html += '</li>';
        });
        html += '</ul>';
        if (x.row && x.row.note) html += '<p class="dc-note">' + I.sparkle + ' <span>' + esc(x.row.note) + '</span></p>';
        if (!book && !past) html += '<p class="dc-lock">' + I.clock + ' <span>Online rezervace na tento den skončila v ' + C.DEADLINE + '. Volejte <a href="tel:+420777162301">777 162 301</a>.</span></p>';
      } else {
        html += '<p class="dc-empty">' + (x.row && x.row.closed ? 'Zavřeno' + (x.row.note ? ' – ' + esc(x.row.note) : '') : 'Menu na tento den připravujeme.') + '</p>';
      }
      html += '</div></div></' + tag + '>';
    });
    board.innerHTML = html || '<p class="dc-empty">Menu na tento týden připravujeme.</p>';
  }

  /* ---------- Navigace ---------- */
  var bar = document.querySelector('.demo-bar');
  function barH() { document.documentElement.style.setProperty('--demo-h', (bar ? bar.offsetHeight : 0) + 'px'); }
  barH(); window.addEventListener('resize', barH);
  var nav = document.querySelector('.nav'), heroEl = document.querySelector('.hero');
  function onScroll() { if (nav) nav.classList.toggle('solid', window.scrollY > (heroEl ? heroEl.offsetHeight - 120 : 40)); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  var burger = document.querySelector('.burger'), links = document.getElementById('site-nav');
  if (burger) {
    burger.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) nav.classList.add('solid'); else onScroll();
    });
    links.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { links.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }); });
  }
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -60px 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else reveals.forEach(function (el) { el.classList.add('in'); });

  /* ---------- Validace ---------- */
  function validate(form) {
    var first = null;
    form.querySelectorAll('[required]').forEach(function (el) {
      var bad = el.type === 'checkbox' ? !el.checked : !el.checkValidity();
      if (el.type === 'radio') { var seg = el.closest('.seg'); if (seg) seg.classList.toggle('invalid', bad); }
      else el.classList.toggle('invalid', bad);
      if (bad && !first) first = el;
    });
    var msg = form.querySelector('.form-msg');
    if (first) { msg.textContent = 'Vyplňte prosím zvýrazněná pole.'; msg.className = 'form-msg err'; first.focus(); return false; }
    msg.textContent = ''; msg.className = 'form-msg';
    return true;
  }
  document.addEventListener('input', function (e) { if (e.target.classList) e.target.classList.remove('invalid'); });
  document.addEventListener('change', function (e) {
    if (e.target.classList) e.target.classList.remove('invalid');
    var seg = e.target.closest && e.target.closest('.seg'); if (seg) seg.classList.remove('invalid');
  });
  function data(form) { var o = {}; new FormData(form).forEach(function (v, k) { o[k] = v; }); return o; }
  function stamp() { var d = new Date(); return C.ymd(d) + ' ' + d.toTimeString().slice(0, 5); }

  /* ---------- Catering + odběr ---------- */
  document.querySelectorAll('form[data-kind]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate(form)) return;
      var o = data(form), kind = form.dataset.kind, msg = form.querySelector('.form-msg');
      o.created = stamp();
      if (kind === 'catering') {
        o.status = 'nova'; C.push('catering', o);
        msg.textContent = 'Děkujeme, poptávku jsme přijali. Ozveme se vám co nejdříve. (Ukázka: najdete ji v administraci.)';
      } else {
        var list = C.list('contacts'), exists = list.some(function (c) { return c.email === o.email.toLowerCase(); });
        if (!exists) C.push('contacts', { email: o.email.toLowerCase(), name: '', source: 'web', subscribed: true, created: o.created });
        msg.textContent = exists ? 'Tento e-mail už menu odebírá.' : 'Hotovo! Menu vám budeme posílat každý týden.';
      }
      msg.className = 'form-msg ok';
      form.reset();
    });
  });

  /* ---------- Objednávka ---------- */
  var form = document.getElementById('rez-form');
  if (!form) return;
  var cards = Array.prototype.slice.call(form.querySelectorAll('.dcard[data-day]'));
  var mbar = document.getElementById('mbar'), lastCount = 0;
  var emptyHtml = '<div class="cart-empty">' + I.bag + '<p>Zatím prázdné.<br>Jídla přidáte tlačítkem <b>Rezervovat</b> v menu – klidně na více dní.</p></div>';
  function val(inp) { var v = parseInt(inp.value, 10); if (!isFinite(v) || v < 0) v = 0; return Math.min(v, MAX); }
  function mode() { var m = form.querySelector('[name="mode"]:checked'); return m ? m.value : 'here'; }
  function porce(n) { return n + (n === 1 ? ' porce' : n < 5 ? ' porce' : ' porcí'); }

  function collect() {
    var out = [];
    cards.forEach(function (card) {
      var items = [], S = 0, M = 0;
      card.querySelectorAll('.ditem').forEach(function (li) {
        var inp = li.querySelector('input'); if (!inp) return;
        var n = val(inp); li.classList.toggle('on', n > 0);
        if (!n) return;
        if (li.dataset.type === 'soup') S += n; else M += n;
        items.push({ qty: n, type: li.dataset.type, name: li.querySelector('.di-text').textContent });
      });
      card.classList.toggle('has-items', S + M > 0);
      if (S + M) out.push({ day: card.dataset.day, label: card.dataset.label, items: items, S: S, M: M });
    });
    return out;
  }
  function render() {
    var orders = collect(), body = document.getElementById('cart-body'), portions = 0;
    body.innerHTML = '';
    orders.forEach(function (o) {
      portions += o.S + o.M;
      var h = '<div class="cday"><div class="cday-h"><a href="#den-' + o.day + '">' + o.label + '</a></div><ul>';
      o.items.forEach(function (it) { h += '<li><b>' + it.qty + '×</b><span>' + esc(it.name) + '</span></li>'; });
      body.insertAdjacentHTML('beforeend', h + '</ul></div>');
    });
    if (!portions) body.innerHTML = emptyHtml;
    var cnt = document.getElementById('cart-count');
    cnt.textContent = portions;
    if (portions !== lastCount) { cnt.classList.remove('bump'); void cnt.offsetWidth; cnt.classList.add('bump'); lastCount = portions; }
    document.getElementById('co-days').textContent = portions ? porce(portions) + ' · ' + orders.map(function (o) { return o.label; }).join(', ') : 'Nic nevybráno';
    var go = document.getElementById('cart-go');
    go.classList.toggle('is-disabled', !portions); go.setAttribute('aria-disabled', portions ? 'false' : 'true');
    if (mbar) { mbar.hidden = !portions; document.getElementById('mbar-count').textContent = porce(portions); }
    return orders;
  }
  form.addEventListener('click', function (e) {
    var b = e.target.closest('[data-step]'); if (!b) return;
    var inp = b.parentElement.querySelector('input');
    inp.value = Math.max(0, Math.min(MAX, val(inp) + parseInt(b.dataset.step, 10)));
    render();
  });
  form.addEventListener('input', render);
  form.addEventListener('change', function () { form.querySelector('.bag-opt').hidden = mode() !== 'takeaway'; render(); });
  var checkout = document.getElementById('checkout');
  if (mbar && 'IntersectionObserver' in window) new IntersectionObserver(function (en) { mbar.classList.toggle('away', en[0].isIntersecting); }, { threshold: 0.15 }).observe(checkout);

  var success = document.getElementById('rez-success');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = form.querySelector('.form-msg'), orders = render();
    if (!orders.length) { msg.textContent = 'Vyberte alespoň jedno jídlo – tlačítkem Rezervovat v menu.'; msg.className = 'form-msg err'; return; }
    if (!validate(form)) return;
    var o = data(form), seq = (C.load('ca_seq', 0) || 0) + 1; C.store('ca_seq', seq);
    var code = 'A' + String(seq).padStart(5, '0'), take = o.mode === 'takeaway';
    orders.forEach(function (or) {
      C.push('reservations', { code: code, day: or.day, name: o.name, phone: o.phone, email: o.email, time: o.pickup_time, takeaway: take, bag: !!o.bag,
        note: o.note || '', items: or.items, total: C.calc(or.S, or.M, take, !!o.bag), status: 'nova', created: stamp() });
    });
    C.queueMail(C.NOTIFY_EMAIL, 'Nová rezervace ' + code + ' – ' + o.name,
      'Rezervace č. ' + code + '\nJméno: ' + o.name + '\nTelefon: ' + o.phone + '\nE-mail: ' + o.email + '\nČas: ' + o.pickup_time + ' · ' + (take ? 's sebou' : 'na místě') + (o.bag ? ' + taška' : '') +
      (o.note ? '\nPoznámka: ' + o.note : '') + '\n\n' + orders.map(function (or) {
        return or.label + ':\n' + or.items.map(function (it) { return '  ' + it.qty + '× ' + it.name; }).join('\n') + '\n  Cena: ' + C.calc(or.S, or.M, take, !!o.bag) + ' Kč';
      }).join('\n\n'), 'rezervace');
    if (o.newsletter) {
      var cl = C.list('contacts');
      if (!cl.some(function (c) { return c.email === o.email.toLowerCase(); })) C.push('contacts', { email: o.email.toLowerCase(), name: o.name, source: 'rezervace', subscribed: true, created: stamp() });
    }
    document.getElementById('rez-success-msg').textContent = 'Rezervace č. ' + code + ' (' + orders.map(function (x) { return x.label; }).join(', ') + ', ' + o.pickup_time + ') je přijatá. Potvrzení pošleme na ' + o.email + '.';
    form.hidden = true; success.hidden = false; if (mbar) mbar.hidden = true;
    success.focus(); success.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  document.getElementById('rez-again').addEventListener('click', function () {
    form.querySelectorAll('.ditem input').forEach(function (i) { i.value = 0; });
    form.querySelector('[name="note"]').value = '';
    success.hidden = true; form.hidden = false; render();
    form.scrollIntoView({ behavior: 'smooth' });
  });
  render();
})();
