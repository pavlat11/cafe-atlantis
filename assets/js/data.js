/* Café Atlantis – UKÁZKOVÁ verze: data se ukládají jen v tomto prohlížeči (localStorage). */
window.CA = (function () {
  'use strict';
  var DAY = ['Neděle', 'Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota'];
  var SHORT = ['Ne', 'Po', 'Út', 'St', 'Čt', 'Pá', 'So'];
  var MONTH = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
  var DEADLINE = (window.CA_BOOT && window.CA_BOOT.state.cutoff) || '09:00'; // nastavuje se v režimu úprav webu (index.html?edit)
  var NOTIFY_EMAIL = 'Info@cafeatlantis.cz'; // kam chodí e-maily o nových rezervacích
  var PRICES = { soup: 45, main: 165, combo: 170, box: 10, bag: 2 };

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return ymd(d); }
  function today() { return ymd(new Date()); }
  function mondayOf(s) { var d = parse(s), wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return ymd(d); }
  function dayName(s, short) { var w = parse(s).getDay(); return short ? SHORT[w] : DAY[w]; }
  function dateCz(s, year) { var d = parse(s); return d.getDate() + '. ' + (d.getMonth() + 1) + '.' + (year ? ' ' + d.getFullYear() : ''); }
  function monthGen(s) { return MONTH[parse(s).getMonth()]; }
  function isWeekend(s) { var w = parse(s).getDay(); return w === 0 || w === 6; }
  function nowHM() { var d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function cutoffPassed(s) { var t = today(); return s < t || (s === t && nowHM() >= DEADLINE); }

  var SAMPLE = [
    [['soup', 'Frankfurtská s párkem'], ['main', 'Vepřové „gyros“ nudličky s pečeným bramborem a tvarohovým dipem'], ['main', 'Kuřecí prsa v barbecue marinádě se smetanovými gnocchi'], ['main', 'Palačinka s pršutem, hermelínem, rukolou a kukuřicí']],
    [['soup', 'Hovězí vývar s nudlemi'], ['main', 'Čevabčiči s karamelizovanou cibulkou, vařeným bramborem a hořčicí'], ['main', 'Trhané kuře na paprice s čerstvými těstovinami'], ['main', 'Pečená treska na bylinkách s bramborovou kaší a citronovým dipem']],
    [['soup', 'Cizrnová s pečenou cibulkou'], ['main', 'Španělský rozstřelený ptáček s rýží'], ['main', 'Smažený sýr s vařeným bramborem, tatarkou a salátkem'], ['main', 'Tortelliny se sýrovou omáčkou a chorizem']],
    [['soup', 'Rajčatová s mozzarellou'], ['main', 'Pomalu tažená krkovička s červeným zelím a vídeňským nokem'], ['main', 'Špagety Bolognese s parmezánem'], ['main', 'Francouzské zapékané brambory s coleslaw salátkem']],
    [['soup', 'Gulášová'], ['main', 'Jemný katův šleh s bramboráčky'], ['main', 'Špikovaná vepřová kýta na smetaně s houskovým knedlíkem'], ['main', 'Grilovaná kuřecí prsa s nivou a šťouchaným bramborem']]
  ];

  function load(key, def) { try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? def : v; } catch (e) { return def; } }
  function store(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }

  function defaultWeek(mon) {
    var days = {};
    for (var i = 0; i < 5; i++) {
      days[addDays(mon, i)] = { closed: false, note: '', dishes: SAMPLE[i].map(function (d) { return { type: d[0], name: d[1] }; }) };
    }
    return days;
  }
  function getWeek(mon) { var w = load('ca_menu_' + mon, null); return w || defaultWeek(mon); }
  function saveWeek(mon, days) { store('ca_menu_' + mon, days); }
  function displayMonday() {
    var t = today(), mon = mondayOf(t);
    return isWeekend(t) ? addDays(mon, 7) : mon;
  }
  function dishes(day) {
    if (!day || day.closed) return [];
    var list = (day.dishes || []).filter(function (d) { return d.name && d.name.trim(); });
    return list.filter(function (d) { return d.type === 'soup'; }).concat(list.filter(function (d) { return d.type !== 'soup'; }));
  }
  function list(key) { return load('ca_' + key, []); }
  function push(key, obj) { var l = list(key); l.unshift(obj); store('ca_' + key, l); return l; }
  function setList(key, l) { store('ca_' + key, l); }
  /* UKÁZKA: web bez serveru e-maily odeslat neumí, proto se jen zapíšou do "odeslané e-maily" (viz admin → E-maily).
     V ostré verzi tady místo zápisu volá web skript na serveru (PHP mail / SMTP). */
  function queueMail(to, subject, body, kind) {
    var l = list('outbox'); l.unshift({ to: [].concat(to), subject: subject, body: body, kind: kind, created: ymd(new Date()) + ' ' + nowHM() });
    store('ca_outbox', l.slice(0, 200));
  }
  function calc(S, M, take, bag) {
    var c = Math.min(S, M), t = c * PRICES.combo + (S - c) * PRICES.soup + (M - c) * PRICES.main;
    if (take && S + M) t += (S + M) * PRICES.box + (bag ? PRICES.bag : 0);
    return t;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function resetAll() { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('ca_') === 0) localStorage.removeItem(k); }); }

  return { DEADLINE: DEADLINE, NOTIFY_EMAIL: NOTIFY_EMAIL, queueMail: queueMail, PRICES: PRICES, ymd: ymd, parse: parse, addDays: addDays, today: today, mondayOf: mondayOf,
    dayName: dayName, dateCz: dateCz, monthGen: monthGen, isWeekend: isWeekend, cutoffPassed: cutoffPassed,
    getWeek: getWeek, saveWeek: saveWeek, displayMonday: displayMonday, dishes: dishes,
    list: list, push: push, setList: setList, calc: calc, esc: esc, resetAll: resetAll, load: load, store: store };
})();
