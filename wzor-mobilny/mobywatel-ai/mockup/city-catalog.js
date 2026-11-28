(() => {
  const towns = [
    {name:'Warszawa', parkingSource:'https://zdm.waw.pl/sprawy/parkowanie/oplata-za-postoj/', lat:52.23, lon:21.01, zones:['Strefa Płatnego Parkowania Niestrzeżonego (SPPN)'], rates:[5], waiting:[5,3]},
    {name:'Kraków', parkingSource:'https://zdmk.krakow.pl/parkowanie/strefa-platnego-parkowania/informacje-ogolne-i-oplaty/', lat:50.06, lon:19.94, zones:['OPP – podstrefa A','OPP – podstrefa B','OPP – podstrefa C'], rates:[6,5,4], waiting:[4,2]},
    {name:'Wrocław', parkingSource:'https://spp.zdium.wroc.pl/index.php/wysokosc-oplat-za-postoj/', lat:51.11, lon:17.03, zones:['ŚSPP – obszar A','ŚSPP – obszar B','Strefa Płatnego Parkowania (SPP)'], rates:[5,4,3], waiting:[3,4]}
  ];
  const cases = ['Prawo jazdy','Rejestracja pojazdu'];
  const samples = [[8,10,12],[12,14,16]];
  const history = [[18,25,17],[28,36,20]];
  const queueGroups = {
  "Prawo jazdy": {
    "7535525": "Prawo jazdy – złożenie wniosku",
    "7535494": "Prawo jazdy – odbiór"
  },
  "Pojazdy": {
    "7535578": "Rejestracja pojazdu – złożenie wniosku",
    "7535378": "Dowód rejestracyjny – odbiór",
    "7535667": "Zmiana danych w dokumentach pojazdu",
    "7535634": "Wpis gazu, haka, taxi lub VAT",
    "7535855": "Zgłoszenie zbycia pojazdu",
    "7535822": "Wyrejestrowanie pojazdu"
  },
  "Dokumenty tożsamości": {
    "7534944": "Dowód osobisty – złożenie wniosku",
    "7534913": "Dowód osobisty – odbiór",
    "7535463": "Paszport – złożenie wniosku",
    "7535432": "Paszport – odbiór"
  },
  "Meldunek i stan cywilny": {
    "7535206": "Zameldowanie na pobyt stały",
    "7535173": "Zameldowanie na pobyt czasowy",
    "7550016": "Odpis aktu stanu cywilnego"
  }
};
  window.cityCatalog = {queueGroups, towns, cases, samples, history};
})();
