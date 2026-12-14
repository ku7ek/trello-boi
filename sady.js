/* Lista sądów: adresy BOI i wydziałów. BOI sprawdzone na stronach sądów 13.12.2026 (sądy używane w kancelarii).
   Pozostałe sądy oraz WSA i NSA zostaną dopisane po weryfikacji. */
window.SADY = [
 {
  "id": "lodz-srodmiescie",
  "typ": "SR",
  "miasto": "lodz",
  "nazwa": "Sąd Rejonowy dla Łodzi-Śródmieścia w Łodzi",
  "boi": "boi@lodz.sr.gov.pl",
  "dzielnica": "srodmiesc",
  "zrodlo": "https://lodz.sr.gov.pl",
  "wydzialyEmail": {
   "I": "1.cywilny@lodz.sr.gov.pl",
   "II": "2.cywilny@lodz.sr.gov.pl",
   "XII": "12.gospodarczy@lodz.sr.gov.pl",
   "XIV": "14.gospodarczy@lodz.sr.gov.pl",
   "XVI": "16.kw@lodz.sr.gov.pl",
   "XVIII": "18.cywilny@lodz.sr.gov.pl",
   "XX": "20.gospodarczy@lodz.sr.gov.pl"
  },
  "wydzialyZrodlo": "dlajurysty.pl (stan 26.10.2026), do sprawdzenia na stronie sądu"
 },
 {
  "id": "lodz-widzew",
  "typ": "SR",
  "miasto": "lodz",
  "nazwa": "Sąd Rejonowy dla Łodzi-Widzewa w Łodzi",
  "boi": "boi.kopcinskiego@widzew.sr.gov.pl",
  "dzielnica": "widzew",
  "wydzialy": {
   "I": "boi.kopcinskiego@widzew.sr.gov.pl",
   "II": "boi.kopcinskiego@widzew.sr.gov.pl",
   "V": "boi.kopcinskiego@widzew.sr.gov.pl",
   "III": "boi.pilsudskiego@widzew.sr.gov.pl",
   "IV": "boi.pilsudskiego@widzew.sr.gov.pl",
   "VIII": "boi.pilsudskiego@widzew.sr.gov.pl"
  },
  "uwagi": "BOI ul. Kopcińskiego 56: I i II WC, V WRiN, Sekcja Nakazowa VIII WC. BOI al. Piłsudskiego 143: III i IV WK, VIII WC.",
  "zrodlo": "https://widzew.sr.gov.pl/biuro-obslugi-interesantow,m,mg,193"
 },
 {
  "id": "lodz-so",
  "typ": "SO",
  "miasto": "lodz",
  "nazwa": "Sąd Okręgowy w Łodzi",
  "boi": "boi@lodz.so.gov.pl",
  "zrodlo": "https://lodz.so.gov.pl"
 },
 {
  "id": "lodz-sa",
  "typ": "SA",
  "miasto": "lodz",
  "nazwa": "Sąd Apelacyjny w Łodzi",
  "boi": "boi@lodz.sa.gov.pl",
  "zrodlo": "https://lodz.sa.gov.pl"
 },
 {
  "id": "zgierz-sr",
  "typ": "SR",
  "miasto": "zgierz",
  "nazwa": "Sąd Rejonowy w Zgierzu",
  "boi": "boi@zgierz.sr.gov.pl",
  "zrodlo": "https://zgierz.sr.gov.pl"
 },
 {
  "id": "pabianice-sr",
  "typ": "SR",
  "miasto": "pabianic",
  "nazwa": "Sąd Rejonowy w Pabianicach",
  "boi": "boi@pabianice.sr.gov.pl",
  "zrodlo": "https://pabianice.sr.gov.pl"
 },
 {
  "id": "warszawa-so",
  "typ": "SO",
  "miasto": "warszaw",
  "nazwa": "Sąd Okręgowy w Warszawie",
  "boi": "boi@warszawa.so.gov.pl",
  "reguly": [
   {
    "wydzial": "gospodar",
    "boi": "boi.gosp@warszawa.so.gov.pl"
   },
   {
    "wydzial": "pracy|ubezpiecz",
    "boi": "boi.plocka@warszawa.so.gov.pl"
   }
  ],
  "uwagi": "BOI al. Solidarności 127 (cywilne, karne), ul. Czerniakowska 100 (gospodarcze), ul. Płocka 9 (pracy i ubezpieczeń społecznych).",
  "zrodlo": "https://bip.warszawa.so.gov.pl"
 },
 {
  "id": "warszawa-sa",
  "typ": "SA",
  "miasto": "warszaw",
  "nazwa": "Sąd Apelacyjny w Warszawie",
  "boi": "boi@waw.sa.gov.pl",
  "uwagi": "BOI pl. Krasińskich 2/4/6: boi@waw.sa.gov.pl. BOI ul. Inflancka 4c bud. D: boiinflancka@waw.sa.gov.pl (przypisanie wydziałów do sprawdzenia).",
  "zrodlo": "https://waw.sa.gov.pl"
 },
 {
  "id": "lublin-so",
  "typ": "SO",
  "miasto": "lublin",
  "nazwa": "Sąd Okręgowy w Lublinie",
  "boi": "boi@lublin.so.gov.pl",
  "zrodlo": "https://lublin.so.gov.pl/biuro-obslugi-interesantow-boi,m,mg,3,192"
 },
 {
  "id": "lublin-sa",
  "typ": "SA",
  "miasto": "lublin",
  "nazwa": "Sąd Apelacyjny w Lublinie",
  "boi": "boi@lublin.sa.gov.pl",
  "zrodlo": "https://lublin.sa.gov.pl"
 },
 {
  "id": "lublin-zachod-sr",
  "typ": "SR",
  "miasto": "lublin",
  "nazwa": "Sąd Rejonowy Lublin-Zachód w Lublinie",
  "boi": "",
  "dzielnica": "zachod",
  "wydzialy": {
   "VI": "w6@lublin-zachod.sr.gov.pl"
  },
  "uwagi": "BOI nie publikuje adresu e-mail. VI Wydział Cywilny (e-Sąd, EPU): w6@lublin-zachod.sr.gov.pl.",
  "zrodlo": "https://www.lublin-zachod.sr.gov.pl/vi-wydzial-cywilny-e-sad,m,mg,228,333",
  "wydzialyEmail": {
   "VI": "w6@lublin-zachod.sr.gov.pl"
  }
 }
];
