// Narzędzie pomocnicze do sprawdzania bazy adresów BOI (wersja z przeszukiwaniem dwóch poziomów).
// Zbiera adresy e-mail ze strony głównej sądu, z jego podstron kontaktowych
// i z podstron, do których prowadzą te podstrony (np. menu "Obsługa interesanta").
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
  function waga(t) {
    if (/formularz|cookie|rodo|ochrona danych|administrator/i.test(t)) return 0;
    if (/biuro obs|boi\b|obs[lł]ug[ai] interes/i.test(t)) return 3;
    if (/kontakt|teleadres/i.test(t)) return 2;
    if (/interesant|informacj/i.test(t)) return 1;
    return 0;
  }
  var odwiedzone = [location.origin + location.pathname];
  // Bez Array.from: niektóre strony (np. z biblioteką Prototype) nadpisują tę funkcję.
  function kandydaci(d) {
    var w = [], dl = d.querySelectorAll('a[href]');
    for (var i = 0; i < dl.length; i++) {
      var x = dl[i], u;
      try { u = new URL(x.getAttribute('href'), d.baseURI); } catch (e) { continue; }
      if (u.host !== location.host) continue;
      var p = waga(x.textContent + ' ' + decodeURIComponent(u.pathname));
      var adr = u.origin + u.pathname + (/,/.test(u.pathname) ? '' : u.search);
      if (p && odwiedzone.indexOf(adr) < 0) w.push({ u: adr, p: p });
    }
    w.sort(function (a, b) { return b.p - a.p; });
    var wynik = [];
    w.forEach(function (k) { if (wynik.indexOf(k.u) < 0) wynik.push(k.u); });
    return wynik;
  }
  async function pobierz(lista) {
    var nowe = [];
    await Promise.race([
      Promise.all(lista.map(function (u) {
        odwiedzone.push(u);
        return fetch(u).then(function (r) { return r.text(); }).then(function (h) {
          var d = new DOMParser().parseFromString(h, 'text/html');
          var b = d.createElement('base'); b.href = u; d.head.appendChild(b);
          skanuj(d, h);
          kandydaci(d).forEach(function (k) { if (nowe.indexOf(k) < 0) nowe.push(k); });
        }).catch(function () { return 0; });
      })),
      new Promise(function (r) { setTimeout(r, 8000); })
    ]);
    return nowe;
  }
  skanuj(document, document.documentElement.outerHTML);
  var drugi = await pobierz(kandydaci(document).slice(0, 8));
  drugi = drugi.filter(function (u) { return odwiedzone.indexOf(u) < 0; }).slice(0, 8);
  if (drugi.length) await pobierz(drugi);
  var wszystkie = [];
  o.forEach(function (e) { wszystkie.push(String(e)); });
  var boi = wszystkie.filter(function (e) { return /^(boi|informac|poi|punkt|obslug|kontakt|biuro|sekretariat|sad[@.])/.test(e); });
  var dom = location.host.replace(/^(www|bip)\./, '');
  var inne = boi.length ? [] : wszystkie.filter(function (e) { return e.split('@')[1] === dom && !/^(iod|abi|ado|rodo|webadmin|admin|redak)/.test(e); }).slice(0, 5);
  return location.host + '|' + boi.join(' ') + '|' + o.size + '|s' + odwiedzone.length + (inne.length ? '|inne: ' + inne.join(' ') : '');
}
