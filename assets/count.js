// The visitor numbers on the homepage. Each browser counts once per number; no cookies, totals only.
// Counters live at a free counting service. If it is down, the visitor figures stay hidden.
(function () {
  var API = 'https://abacus.jasoncameron.dev/', NS = '/tcdbef8ec0fc7/', KEY = 'ml-counted';
  var done = {}; try { done = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  // Add ?nocount to any address once to leave this browser out of the numbers for good.
  if (/[?&]nocount\b/.test(location.search)) { done.off = 1; keep(); }
  var counting = /^(www\.)?moduslab\.in$/.test(location.hostname) && !navigator.webdriver && !navigator.globalPrivacyControl && !done.off && canKeep();

  function keep() { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) {} }
  function canKeep() { try { localStorage.setItem(KEY + '-t', '1'); localStorage.removeItem(KEY + '-t'); return true; } catch (e) { return false; } }
  function ask(what, key) {
    return fetch(API + what + NS + key, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { return d.value; });
  }
  // group: "guess" counts one answer per browser, whichever button it was
  function count(key, group) {
    group = group || key;
    if (!counting || done[group]) return Promise.resolve(null);
    done[group] = 1; keep();
    return ask('hit', key).catch(function () { delete done[group]; keep(); return null; });
  }

  var first = count('visitors');

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-guess]');
    if (!b) return;
    var key = { 'half a tonne': 'guess-half', 'one tonne': 'guess-one', 'over two tonnes': 'guess-over' }[b.getAttribute('data-guess')];
    if (key) count(key, 'guess').then(bump(key));
  });
  document.addEventListener('input', function (e) {
    if (!e.isTrusted) return;
    if (e.target.closest('.dock')) count('pulled').then(bump('pulled'));
    else if (e.target.closest('.quick') || /^\/bolt(ed-joint|-torque)-calculator\//.test(location.pathname)) count('calc').then(bump('calc'));
  });

  /* ---------- Homepage: show the numbers ---------- */
  var box = document.querySelector('[data-counts]'), n = {};
  if (!box) return;
  function bump(key) { return function (v) { if (v != null && box && n.visitors != null) { n[key] = v; paint(); } }; }
  var SHOW_FROM = 100;   // a visitor figure stays hidden until it is really this big
  function paint() {
    ['visitors', 'calc', 'pulled'].forEach(function (k) {
      box.querySelector('[data-n="' + k + '"]').textContent = n[k].toLocaleString('en-IN');
      box.querySelector('[data-cell="' + k + '"]').hidden = n[k] < SHOW_FROM;
    });
    var g = ['guess-half', 'guess-one', 'guess-over'], total = g.reduce(function (s, k) { return s + n[k]; }, 0);
    box.querySelector('[data-votes]').hidden = total < SHOW_FROM;
    if (total) g.forEach(function (k) {
      box.querySelector('[data-n="' + k + '"]').textContent = Math.round(n[k] / total * 100) + '%';
      box.querySelector('[data-bar="' + k + '"]').style.setProperty('--w', n[k] / total);
    });
  }
  first.then(function () {
    var keys = ['visitors', 'pulled', 'calc', 'guess-half', 'guess-one', 'guess-over'];
    return Promise.all(keys.map(function (k) { return ask('get', k); })).then(function (v) {
      keys.forEach(function (k, i) { n[k] = v[i]; }); paint();
    });
  }).catch(function () {});
})();
