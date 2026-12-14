/* Logika Power-Upa „E-mail do BOI”: odczyt opisu karty, wybór sądu i adresu BOI, treść wiadomości. */
(function (root) {
  'use strict';

  var PODPIS = [
    'Z poważaniem',
    'r. pr. Łukasz Kuniewski',
    'Kancelaria Radcy Prawnego',
    'ul. Piotrkowska 132/53, 90-062 Łódź',
    'kancelaria@kuniewski.pl'
  ].join('\n');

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
    ['folder', 'folder akt']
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
        if (etykieta === wzor || etykieta.indexOf(wzor + ' ') === 0 || etykieta.indexOf(wzor + ' (') === 0) {
          if (!wynik[klucz]) wynik[klucz] = wartosc;
          return;
        }
      }
    });
    return wynik;
  }

  function typSadu(tekst) {
    var n = ' ' + norm(tekst).replace(/[.,]/g, ' ') + ' ';
    if (/apelac| sa /.test(n)) return 'SA';
    if (/okreg| so /.test(n)) return 'SO';
    if (/rejon| sr /.test(n)) return 'SR';
    return '';
  }

  function znajdzSad(tekst, sady) {
    if (!tekst) return null;
    var n = norm(tekst);
    var typ = typSadu(tekst);
    var najlepszy = null, wynik = -1;
    (sady || []).forEach(function (s) {
      if (typ && s.typ !== typ) return;
      if (n.indexOf(s.miasto) < 0) return;
      var pkt = 1;
      if (s.dzielnica) {
        if (n.indexOf(s.dzielnica) < 0) return;
        pkt += 2;
      }
      if (typ) pkt += 1;
      if (pkt > wynik) { wynik = pkt; najlepszy = s; }
    });
    return najlepszy;
  }

  function rzymska(wydzial) {
    var m = String(wydzial || '').trim().match(/^([IVXLC]+)\b/i);
    return m ? m[1].toUpperCase() : '';
  }

  var EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/;

  function wybierzBoi(sad, wydzial, nadpisany) {
    var m = String(nadpisany || '').match(EMAIL);
    if (m) return { adres: m[0], zrodlo: 'linia BOI w opisie karty' };
    if (!sad) return { adres: '', zrodlo: '' };
    var r = rzymska(wydzial);
    if (r && sad.wydzialy && sad.wydzialy[r]) {
      return { adres: sad.wydzialy[r], zrodlo: 'BOI dla ' + r + ' Wydziału' };
    }
    var nw = norm(wydzial);
    var reguly = sad.reguly || [];
    for (var i = 0; i < reguly.length; i++) {
      if (nw && new RegExp(reguly[i].wydzial).test(nw)) {
        return { adres: reguly[i].boi, zrodlo: 'BOI według wydziału' };
      }
    }
    if (sad.boi) return { adres: sad.boi, zrodlo: 'BOI sądu' };
    return { adres: '', zrodlo: '' };
  }

  function rodzajNijaki(orzeczenie) {
    return /^(postanowienie|zarzadzenie|orzeczenie)\b/.test(norm(orzeczenie));
  }

  var ROLE = {
    powoda: 'pełnomocnik powoda',
    pozwanego: 'pełnomocnik pozwanego',
    wierzyciela: 'pełnomocnik wierzyciela',
    dluznika: 'pełnomocnik dłużnika'
  };

  var RODZAJE = {
    prawomocnosc: 'Prawomocność orzeczenia',
    doreczenie: 'Doręczenie orzeczenia pozwanemu',
    klauzula: 'Klauzula wykonalności',
    stan: 'Stan sprawy'
  };

  function zbudujWiadomosc(p, rola, rodzaj, nazwaSadu) {
    var sygn = p.sygnatura || '[sygnatura]';
    var kto = ROLE[rola] || ROLE.powoda;
    var orz = p.orzeczenie || '';
    var nijaki = orz ? rodzajNijaki(orz) : true;
    var orzTekst = orz || 'wydane w sprawie orzeczenie';
    var strony = (p.powod && p.pozwany) ? ' (powód: ' + p.powod + ', strona pozwana: ' + p.pozwany + ')' : '';
    var temat, prosba;
    if (rodzaj === 'doreczenie') {
      temat = 'Sygn. akt ' + sygn + ' – zapytanie o doręczenie orzeczenia';
      prosba = 'uprzejmie prosi o informację, czy i kiedy ' + orzTekst + ' ' +
        (nijaki ? 'zostało doręczone' : 'został doręczony') + ' pozwanemu.';
    } else if (rodzaj === 'klauzula') {
      temat = 'Sygn. akt ' + sygn + ' – zapytanie o klauzulę wykonalności';
      prosba = 'uprzejmie prosi o informację, czy wniosek o nadanie klauzuli wykonalności został rozpoznany i czy tytuł wykonawczy został wysłany.';
    } else if (rodzaj === 'stan') {
      temat = 'Sygn. akt ' + sygn + ' – zapytanie o stan sprawy';
      prosba = 'uprzejmie prosi o informację o aktualnym stanie sprawy, w szczególności o wydanych orzeczeniach i wyznaczonych terminach.';
    } else {
      temat = 'Sygn. akt ' + sygn + ' – zapytanie o prawomocność orzeczenia';
      prosba = 'uprzejmie prosi o informację, czy ' + orzTekst + ' ' +
        (nijaki ? 'jest prawomocne' : 'jest prawomocny') + ', a jeśli tak, od jakiej daty.';
    }
    var naglowek = [nazwaSadu || p.sad || '', p.wydzial || '', 'Sygn. akt ' + sygn]
      .filter(function (x) { return x; }).join('\n');
    var tresc = naglowek + '\n\nSzanowni Państwo,\n\n' +
      'w sprawie o sygn. akt ' + sygn + strony + ' ' + kto + ' ' + prosba + '\n\n' + PODPIS;
    return { temat: temat, tresc: tresc };
  }

  function mailto(do_, udw, temat, tresc) {
    var q = [];
    if (udw) q.push('bcc=' + encodeURIComponent(udw));
    q.push('subject=' + encodeURIComponent(temat));
    q.push('body=' + encodeURIComponent(tresc.replace(/\r?\n/g, '\r\n')));
    return 'mailto:' + encodeURIComponent(do_ || '').replace(/%40/g, '@') + '?' + q.join('&');
  }

  var api = {
    norm: norm, parseOpis: parseOpis, typSadu: typSadu, znajdzSad: znajdzSad,
    wybierzBoi: wybierzBoi, zbudujWiadomosc: zbudujWiadomosc, mailto: mailto, ROLE: ROLE, RODZAJE: RODZAJE,
    ADRES_TESTOWY: ADRES_TESTOWY, EMAIL: EMAIL
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BOI = api;
})(this);
