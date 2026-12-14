// Narzędzie pomocnicze do sprawdzania bazy adresów BOI.
// Zbiera adresy e-mail ze strony głównej sądu i z jego podstron kontaktowych.
// Obsługuje zaciemnione adresy: data-email (base64), href="encrypted:",
// Cloudflare data-cfemail, zapis "(at)" oraz ciągi szesnastkowe w skryptach.
export default async function (czekaj) {
  await new Promise(function (r) { setTimeout(r, czekaj || 900); });
  var R = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, o = new Set();
  function b64(s) { try { return atob(s); } catch (e) { return ''; } }
  function hex(s, xor) {
    var k = xor ? parseInt(s.substr(0, 2), 16) : 0, t = '';
    for (var i = xor ? 2 : 0; i + 1 < s.length; i += 2) t += String.fromCharCode(parseInt(s.substr(i, 2), 16) ^ k);
    return t;
  }
  function dodaj(t) { (t.match(R) || []).forEach(function (m) { o.add(m.toLowerCase()); }); }
  function skanuj(d, h) {
    dodaj(h.replace(/\s*[\[(]at[\])]\s*/gi, '@'));
    d.querySelectorAll('[data-email],a[href^="encrypted:"]').forEach(function (x) {
      dodaj(b64(x.dataset.email || (x.getAttribute('href') || '').slice(10)).replace(/@@/g, '.'));
    });
    d.querySelectorAll('[data-cfemail]').forEach(function (x) { dodaj(hex(x.dataset.cfemail, true)); });
    d.querySelectorAll('a[href*="email-protection#"]').forEach(function (x) { dodaj(hex(x.getAttribute('href').split('#')[1] || '', true)); });
    (h.match(/["']((?:[0-9a-f]{2}){10,})["']/gi) || []).forEach(function (m) { dodaj(hex(m.slice(1, -1), false)); });
  }
  skanuj(document, document.documentElement.outerHTML);
  function waga(x) {
    var t = x.textContent + x.pathname;
    return /kontakt|teleadres/i.test(t) ? 2 : /boi|interesant|informacj/i.test(t) ? 1 : 0;
  }
  // Bez Array.from: niektóre strony (np. z biblioteką Prototype) nadpisują tę funkcję.
  var kand = [], dl = document.links;
  for (var i = 0; i < dl.length; i++) {
    var x = dl[i];
    if (x.host === location.host && waga(x) && !/formularz/i.test(x.textContent + x.pathname)) kand.push(x);
  }
  kand.sort(function (p, q) { return waga(q) - waga(p); });
  var linki = [];
  kand.forEach(function (x) { var u = x.origin + x.pathname; if (linki.indexOf(u) < 0) linki.push(u); });
  linki = linki.slice(0, 6);
  await Promise.race([
    Promise.all(linki.map(function (u) {
      return fetch(u).then(function (r) { return r.text(); })
        .then(function (h) { skanuj(new DOMParser().parseFromString(h, 'text/html'), h); })
        .catch(function () { return 0; });
    })),
    new Promise(function (r) { setTimeout(r, 9000); })
  ]);
  var wszystkie = [];
  o.forEach(function (e) { wszystkie.push(String(e)); });
  var boi = wszystkie.filter(function (e) { return /^(boi|informac|poi|punkt|obslug|kontakt|biuro|sekretariat|sad[@.])/.test(e); });
  var dom = location.host.replace(/^www\./, '');
  var inne = boi.length ? [] : wszystkie.filter(function (e) { return e.split('@')[1] === dom && !/^(iod|abi|ado|rodo)/.test(e); }).slice(0, 5);
  return location.host + '|' + boi.join(' ') + '|' + o.size + (inne.length ? '|inne: ' + inne.join(' ') : '');
}
