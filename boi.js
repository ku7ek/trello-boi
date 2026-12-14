/* Logika Power-Upa „E-mail do BOI”: odczyt opisu karty, wybór sądu, adres BOI albo wydziału, treść wiadomości. */
(function (root) {
  'use strict';

  var ADRES_TESTOWY = 'kancelaria@kuniewski.pl';

  function norm(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/ł/g, 'l')
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  var POLA = [
    ['powod', 'powod / wierzyciel'],
    ['pozwany', 'pozwany / dluznik'],
    ['sad', 'sad'],
    ['wydzial', 'wydzial'],
    ['sygnaturanakazu', 'sygnatura nakazu'],
    ['sygnatura', 'sygnatura'],
    ['tryb', 'tryb'],
    ['wps', 'wps'],
    ['orzeczenie', 'orzeczenie'],
    ['doreczenie', 'doreczenie pozwanemu'],
    ['prawomocnosc', 'prawomocnosc od'],
    ['klauzula', 'klauzula wykonalnosci'],
    ['komornik', 'komornik'],
    ['krz', 'krz'],
    ['boi', 'boi'],
    ['folder', 'folder akt'],
    ['wniesienie', 'wniesienie']
  ];

  function parseOpis(desc) {
    var wynik = {};
    String(desc || '').split(/\r?\n/).forEach(function (linia) {
      var i = linia.indexOf(':');
      if (i < 1) return;
      var etykieta = norm(linia.slice(0, i)).replace(/[*_#>]/g, '').trim();
      var wartosc = linia.slice(i + 1).trim();
      if (!wartosc) return;
      for (var k = 0; k < POLA.length; k++) {
        var klucz = POLA[k][0], wzor = POLA[k][1];
        if (etykieta === wzor || etykieta.indexOf(wzor + ' ') === 0) {
          if (!wynik[klucz]) wynik[klucz] = wartosc;
          return;
        }
      }
    });
    // Po sprzeciwie sprawa dostaje nową sygnaturę. Linia „Sygnatura:” to sygnatura aktualna,
    // a „Sygnatura nakazu:” to sygnatura z postępowania nakazowego albo upominawczego.
    if (!wynik.sygnatura && wynik.sygnaturanakazu) wynik.sygnatura = wynik.sygnaturanakazu;
    if (wynik.sygnaturanakazu && norm(wynik.sygnaturanakazu) !== norm(wynik.sygnatura)) wynik.poprzednia = wynik.sygnaturanakazu;
    return wynik;
  }

  function typSadu(tekst) {
    var n = ' ' + norm(tekst).replace(/[.,]/g, ' ') + ' ';
    if (/naczeln| nsa /.test(n)) return 'NSA';
    if (/administrac|wojewodzk| wsa /.test(n)) return 'WSA';
    if (/apelac| sa /.test(n)) return 'SA';
    if (/okreg| so /.test(n)) return 'SO';
    if (/rejon| sr /.test(n)) return 'SR';
    return '';
  }

  var STOP = { sad: 1, rejonowy: 1, okregowy: 1, apelacyjny: 1, wojewodzki: 1, administracyjny: 1, naczelny: 1,
    dla: 1, w: 1, we: 1, z: 1, i: 1, siedziba: 1, miasta: 1, stolecznego: 1, sr: 1, so: 1, sa: 1, wsa: 1, nsa: 1,
    wydzial: 1, cywilny: 1, karny: 1, gospodarczy: 1 };

  function klucze(tekst) {
    var k = {};
    norm(tekst).split(/[^a-z]+/).forEach(function (w) {
      if (w.length < 3 || STOP[w]) return;
      k[w] = 1;
    });
    return Object.keys(k);
  }

  function wspolnyPoczatek(a, b) {
    var i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    return i;
  }

  // Dopasowanie po początkach słów (co najmniej 4 litery), dłuższy wspólny początek wygrywa:
  // „Słupsku” trafia w SR w Słupsku, a nie w SR w Słupcy, „Łódź” trafia w „Łodzi”.
  function znajdzSad(tekst, sady) {
    if (!tekst) return null;
    var typ = typSadu(tekst);
    var kt = klucze(tekst);
    var najlepszy = null, wynik = 0;
    (sady || []).forEach(function (s) {
      if (typ && s.typ !== typ) return;
      if (s.typ === 'NSA') { if (typ === 'NSA' && wynik < 1000) { wynik = 1000; najlepszy = s; } return; }
      var ks = s._k || (s._k = klucze(s.nazwa));
      var pkt = 0, traf = 0, uzyte = {};
      kt.forEach(function (u) {
        var m = 0;
        ks.forEach(function (c) {
          var l = wspolnyPoczatek(u, c);
          if (l >= 4 || (l === c.length && l === u.length)) { if (l > m) m = l; uzyte[c] = 1; }
        });
        if (m) { traf++; pkt += 10 + m; }
      });
      ks.forEach(function (c) { if (!uzyte[c]) pkt -= 3; });
      if (!traf) return;
      if (pkt > wynik) { wynik = pkt; najlepszy = s; }
    });
    return najlepszy;
  }

  // Sygnatury sądów administracyjnych: „II SA/Wa 123/26” (WSA w Warszawie), „I OSK 45/26” (NSA).
  var WSA_SYGN = { bk: 'bialy', bd: 'bydg', gd: 'gdan', gl: 'gliw', go: 'gorz', ke: 'kiel', kr: 'krak', lu: 'lubl',
    ld: 'lodz', ol: 'olsz', op: 'opol', po: 'pozn', rz: 'rzes', sz: 'szcz', wa: 'wars', wr: 'wroc' };

  function sadZSygnatury(sygnatura, sady) {
    var s = norm(sygnatura);
    var m = s.match(/\bs[a-z]{0,3}\/([a-z]{2})\b/);
    if (m && WSA_SYGN[m[1]]) {
      var k = WSA_SYGN[m[1]];
      return (sady || []).filter(function (x) {
        return x.typ === 'WSA' && norm(x.nazwa).split(/[^a-z]+/).some(function (w) { return w.indexOf(k) === 0; });
      })[0] || null;
    }
    if (/\b(osk|fsk|gsk|oz|fz|gz|ops|fps|gps|ow|oss|fss|gss)\b/.test(s)) {
      return (sady || []).filter(function (x) { return x.typ === 'NSA'; })[0] || null;
    }
    return null;
  }

  function rzymska(wydzial) {
    var m = String(wydzial || '').trim().match(/^([IVXLC]+)\b/i);
    return m ? m[1].toUpperCase() : '';
  }

  var EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/;

  function symbolRepertorium(sygnatura) {
    var t = String(sygnatura || '').trim();
    var m = t.match(/^[IVXLC]+\s+([A-Za-zŁłŚśŻżŹźĆćŃńÓóĘęĄą-]+)/) || t.match(/^([A-Za-z-]+)\s+\d/);
    return m ? m[1] : '';
  }

  function wybierzBoi(sad, wydzial, nadpisany, sygnatura) {
    var m = String(nadpisany || '').match(EMAIL);
    if (m) return { adres: m[0], zrodlo: 'linia BOI w opisie karty' };
    if (!sad) return { adres: '', zrodlo: '' };
    var r = rzymska(wydzial) || rzymska(sygnatura);
    if (r && sad.wydzialy && sad.wydzialy[r]) {
      return { adres: sad.wydzialy[r], zrodlo: 'BOI dla ' + r + ' Wydziału' };
    }
    var nw = norm(wydzial), sym = symbolRepertorium(sygnatura);
    var reguly = sad.reguly || [];
    for (var i = 0; i < reguly.length; i++) {
      var g = reguly[i];
      if ((nw && g.wydzial && new RegExp(g.wydzial).test(nw)) || (sym && g.sygn && new RegExp(g.sygn).test(sym))) {
        return { adres: g.boi, zrodlo: 'BOI według wydziału' };
      }
    }
    if (sad.boi) return { adres: sad.boi, zrodlo: 'BOI sądu' };
    return { adres: '', zrodlo: '' };
  }

  function wybierzWydzial(sad, wydzial, sygnatura) {
    if (!sad || !sad.wydzialyEmail) return { adres: '', zrodlo: '' };
    var r = rzymska(wydzial) || rzymska(sygnatura);
    if (r && sad.wydzialyEmail[r]) return { adres: sad.wydzialyEmail[r], zrodlo: r + ' Wydział, ' + (sad.wydzialyZrodlo ? 'adres sprawdzony na stronie sądu' : 'adres z dlajurysty.pl') };
    if (!r && sad.wydzialyEmail['_']) return { adres: sad.wydzialyEmail['_'], zrodlo: 'sekretariat sądu' };
    return { adres: '', zrodlo: '' };
  }

  function rodzajOrzeczenia(lista, p, typ) {
    var l = norm(lista);
    if (typ === 'WSA' || typ === 'NSA') return 'wyrok';
    if (l.indexOf('nakaz') === 0) return 'nakaz zapłaty';
    if (l.indexOf('spor') === 0) return 'wyrok';
    var o = norm(p.orzeczenie);
    if (/^nakaz/.test(o)) return 'nakaz zapłaty';
    if (/^wyrok/.test(o)) return 'wyrok';
    if (/^postanowienie/.test(o)) return 'postanowienie';
    if (p.poprzednia) return 'wyrok';
    if (/\bg?nc\b/.test(norm(p.sygnatura))) return 'nakaz zapłaty';
    return '';
  }

  var ROLE = {
    powodowej: { kto: 'strony powodowej', druga: 'stronie pozwanej', etykieta: 'pełnomocnik strony powodowej' },
    pozwanej: { kto: 'strony pozwanej', druga: 'stronie powodowej', etykieta: 'pełnomocnik strony pozwanej' },
    skarzacej: { kto: 'strony skarżącej', druga: 'organowi', etykieta: 'pełnomocnik strony skarżącej' },
    wierzyciela: { kto: 'wierzyciela', druga: 'dłużnikowi', etykieta: 'pełnomocnik wierzyciela' }
  };

  var RODZAJE = {
    boi: 'BOI: prawomocność i doręczenie',
    boinowa: 'BOI: nowa wiadomość',
    sygnatura: 'BOI: sygnatura akt po wysłaniu pisma',
    wydzial: 'Wydział: nowa wiadomość'
  };

  // Zapytanie o sygnaturę: rodzaj pisma (z rodzajem gramatycznym) i sposób wniesienia.
  var PISMA = {
    pozew: { nazwa: 'pozew', r: 'm' },
    wniosek: { nazwa: 'wniosek', r: 'm' },
    skarga: { nazwa: 'skarga', r: 'f' },
    pismo: { nazwa: 'pismo', r: 'n' }
  };
  function forma(rdzen, r) { return rdzen + ({ m: 'y', f: 'a', n: 'e' }[r] || 'y'); }
  var SPOSOBY = {
    poczta: { etykieta: 'poczta (operator wyznaczony)', tekst: function (r) { return forma('nadan', r) + ' w placówce pocztowej operatora wyznaczonego'; } },
    portal: { etykieta: 'Portal Informacyjny', tekst: function (r) { return forma('złożon', r) + ' za pośrednictwem Portalu Informacyjnego Sądów Powszechnych'; } },
    biuro: { etykieta: 'biuro podawcze sądu', tekst: function (r) { return forma('złożon', r) + ' w biurze podawczym Sądu'; } },
    organ: { etykieta: 'za pośrednictwem organu', tekst: function (r) { return forma('wniesion', r) + ' za pośrednictwem organu'; } },
    epuap: { etykieta: 'ePUAP', tekst: function (r) { return forma('wniesion', r) + ' przez ePUAP'; } }
  };

  function domyslnePismo(rola, typ) {
    if (typ === 'WSA' || typ === 'NSA' || rola === 'skarzacej') return 'skarga';
    if (rola === 'wierzyciela') return 'wniosek';
    return 'pozew';
  }

  // Data „rrrr-mm-dd” albo „d.m.rrrr” → „dd.mm.rrrr r.”
  function dataPl(d) {
    var m = String(d || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/) || null;
    if (m) return ('0' + m[3]).slice(-2) + '.' + ('0' + m[2]).slice(-2) + '.' + m[1] + ' r.';
    m = String(d || '').match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
    if (m) return ('0' + m[1]).slice(-2) + '.' + ('0' + m[2]).slice(-2) + '.' + m[3] + ' r.';
    return '';
  }

  // Linia „Wniesienie:” z karty, np. „10.12.2026, poczta, nr nadania 00759007731234567890”.
  function rozbierzWniesienie(tekst) {
    var t = String(tekst || ''), n = norm(t), w = {};
    var d = t.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
    if (d) w.data = d[3] + '-' + ('0' + d[2]).slice(-2) + '-' + ('0' + d[1]).slice(-2);
    if (/portal/.test(n)) w.sposob = 'portal';
    else if (/epuap/.test(n)) w.sposob = 'epuap';
    else if (/organ/.test(n)) w.sposob = 'organ';
    else if (/biur|podawcz|osobisc/.test(n)) w.sposob = 'biuro';
    else if (/poczt|nadan|polecon/.test(n)) w.sposob = 'poczta';
    var nr = t.replace(/(\d{1,2})\.(\d{1,2})\.(\d{4})/, '').match(/\b[A-Z]{0,2}\d{10,}[A-Z]{0,2}\b/);
    if (nr) w.nr = nr[0];
    return w;
  }

  function kropka(zdanie) { return /\.$/.test(zdanie) ? zdanie : zdanie + '.'; }

  function wiadomoscSygnatura(p, o) {
    var rola = ROLE[o.rola] || ROLE.powodowej;
    var w = o.wniesienie || {};
    var klucz = PISMA[w.pismo] ? w.pismo : domyslnePismo(o.rola, o.typ);
    var pismo = PISMA[klucz], r = pismo.r;
    var data = dataPl(w.data) || '[data]';
    var sposob = (SPOSOBY[w.sposob] || SPOSOBY.poczta).tekst(r);
    var nr = (w.sposob || 'poczta') === 'poczta' && w.nr ? ' (nr nadania: ' + w.nr + ')' : '';
    // Nazwy stron zostają w mianowniku, bo program nie odmienia nazwisk ani nazw firm.
    var strony = klucz === 'skarga'
      ? 'stroną skarżącą jest ' + (p.powod || '[skarżący]') + ', a organem ' + (p.pozwany || '[organ]')
      : klucz === 'wniosek'
        ? 'wnioskodawcą jest ' + (p.powod || '[wnioskodawca]') + (p.pozwany ? ', a uczestnikiem ' + p.pozwany : '')
        : 'stroną powodową jest ' + (p.powod || '[powód]') + ', a stroną pozwaną ' + (p.pozwany || '[pozwany]') +
          (p.wps ? ' (wartość przedmiotu sporu: ' + p.wps + ')' : '');
    var zostal = { m: 'został', f: 'została', n: 'zostało' }[r];
    var wplynal = { m: 'wpłynął', f: 'wpłynęła', n: 'wpłynęło' }[r];
    var Pismo = pismo.nazwa.charAt(0).toUpperCase() + pismo.nazwa.slice(1);
    return {
      temat: 'Zapytanie o sygnaturę akt | ' + (p.powod && p.pozwany ? p.powod + ' - ' + p.pozwany + ', ' : '') +
        pismo.nazwa + ' z ' + data,
      tresc: 'Dzień dobry,\n\n' +
        kropka('jako pełnomocnik ' + rola.kto + ' uprzejmie proszę o podanie sygnatury akt oraz wydziału, który rozpoznaje sprawę, ' +
        'w której ' + strony) + '\n\n' +
        kropka(Pismo + ' ' + zostal + ' ' + sposob + ' w dniu ' + data + nr) + '\n\n' +
        'Jeżeli sprawa nie ma jeszcze sygnatury, proszę o informację, czy ' + pismo.nazwa + ' ' + wplynal +
        ' do Sądu, a jeśli tak, to kiedy.'
    };
  }

  function zbudujWiadomosc(p, o) {
    o = o || {};
    var sygn = (p.sygnatura || '[sygnatura]') + (p.poprzednia ? ' (poprzednio ' + p.poprzednia + ')' : '');
    var rola = ROLE[o.rola] || ROLE.powodowej;
    if (o.rodzaj === 'sygnatura') return wiadomoscSygnatura(p, o);
    // Wiadomość ogólna do wydziału albo do BOI: początek z sygnaturą, dalszą treść dopisuje pełnomocnik.
    if (o.rodzaj === 'wydzial' || o.rodzaj === 'boinowa') {
      return {
        temat: sygn,
        tresc: 'Dzień dobry,\n\njako pełnomocnik ' + rola.kto + ' w sprawie o sygn. akt ' + sygn + ' '
      };
    }
    var strony = (p.powod && p.pozwany) ? ', ' + p.powod + ' - ' + p.pozwany : '';
    var orz = rodzajOrzeczenia(o.lista, p, o.typ);
    return {
      temat: sygn + strony + ' | zapytanie o prawomocność',
      tresc: 'Dzień dobry,\n\n' +
        'jako pełnomocnik ' + rola.kto + ' w sprawie o sygn. akt ' + sygn +
        ' uprzejmie proszę o informację, czy wydane w sprawie orzeczenie' + (orz ? ' – ' + orz : '') + ':\n\n' +
        '1. jest prawomocne, a jeśli tak, od jakiej daty;\n' +
        '2. proszę także o informację, kiedy doręczono orzeczenie ' + rola.druga + '.'
    };
  }

  function mailto(do_, udw, temat, tresc) {
    var q = [];
    if (udw) q.push('bcc=' + encodeURIComponent(udw));
    q.push('subject=' + encodeURIComponent(temat));
    q.push('body=' + encodeURIComponent(tresc.replace(/\r?\n/g, '\r\n')));
    return 'mailto:' + encodeURIComponent(do_ || '').replace(/%40/g, '@') + '?' + q.join('&');
  }

  var api = {
    norm: norm, parseOpis: parseOpis, typSadu: typSadu, znajdzSad: znajdzSad, sadZSygnatury: sadZSygnatury,
    wybierzBoi: wybierzBoi, wybierzWydzial: wybierzWydzial, rodzajOrzeczenia: rodzajOrzeczenia,
    zbudujWiadomosc: zbudujWiadomosc, mailto: mailto, ROLE: ROLE, RODZAJE: RODZAJE,
    PISMA: PISMA, SPOSOBY: SPOSOBY, domyslnePismo: domyslnePismo, rozbierzWniesienie: rozbierzWniesienie, dataPl: dataPl,
    ADRES_TESTOWY: ADRES_TESTOWY, EMAIL: EMAIL
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BOI = api;
})(this);
