/* W gotowych scenariuszach działa paczka, a pytania informacyjne trafiają do Bielika. */
(() => {
  const home = document.getElementById('homeBtn');
  const exitLabel = document.createElement('span');
  const english = document.documentElement.lang === 'en';
  exitLabel.className = 'zip-chat-back-label';
  exitLabel.textContent = english ? '← Back' : '← Wróć';
  home.append(exitLabel);

  function updateBackLabel() {
    const inChat = app.classList.contains('chatting');
    home.setAttribute('aria-label', inChat
      ? (english ? 'Back to documents' : 'Wróć do dokumentów')
      : (english ? 'Home screen' : 'Ekran główny'));
  }
  new MutationObserver(updateBackLabel).observe(app, {attributes:true, attributeFilter:['class']});
  updateBackLabel();

  const forms = {
    pit: {url:'/pit.html', label:'Wypełnij PIT-37'},
    drive: {url:'/prawo-jazdy.html#application', label:'Wypełnij wniosek o prawo jazdy'},
    car: {url:'/rejestracja-auta.html#application', label:'Wypełnij wniosek o rejestrację auta'}
  };
  const remindersButton = document.querySelector('#tiles .rsum');
  const officeTitle = 'Nasz Przyjemny Urząd';
  const bell = document.getElementById('bellBtn');
  const notificationLink = el(
    '<a class="zip-notification" href="/start.html#formularze">' +
    '<span class="ti" aria-hidden="true">' + svg('doc') + '</span>' +
    '<span class="tx"><b>' + officeTitle + '</b><small>' +
    (english ? 'Browse and fill in forms' : 'Przeglądaj i wypełniaj formularze') +
    '</small></span>' + svg('chev') + '</a>'
  );
  notificationLink.lastElementChild.setAttribute('aria-hidden', 'true');

  function openNotifications() {
    openTodo();
    const list = document.querySelector('#todo .tl');
    list.append(notificationLink);
    const letterIndex = TILES.findIndex(tile => tile.k === 'letter');
    const letterButton = list.querySelector('button[data-i="' + letterIndex + '"]');
    if (letterButton) {
      letterButton.querySelector('em').textContent = english ? 'Summary and reply help' : 'Podsumowanie i pomoc w odpowiedzi';
      letterButton.onclick = () => {
        closeTodo();
        scriptStartTopic(TILES[letterIndex].h, S.letter);
      };
    }
    requestAnimationFrame(() => {
      if (app.classList.contains('todo')) document.getElementById('todoClose').focus();
    });
  }

  remindersButton.onclick = openNotifications;
  bell.onclick = openNotifications;
  layout();

  const originalEvents = renderEvents;
  renderEvents = (events, voice) => originalEvents(events.map(event =>
    event.t === 'text' && typeof event.md === 'string'
      ? {...event, html: answerMarkdown.element(event.md).outerHTML}
      : event
  ), voice);

  const scriptedRoute = route;
  const scriptedFallback = S.fallback;
  let currentQuestion = '';

  async function answerFromCards(question, form) {
    inflight++;
    try {
      const headers = {'Content-Type':'application/json'};
      if (displayPrefs.remoteAllowed()) headers['X-Allow-Remote-Chat'] = 'yes';
      const response = await fetch('/wiedza-chat', {
        method:'POST',
        headers,
        body:JSON.stringify({question})
      });
      if (!response.ok) throw Error('Baza niedostępna');
      const answer = await response.json();
      await say(answerMarkdown.element(answer.answer).outerHTML);
      if (form || answer.archiveSources?.length) {
        const links = await card('<div class="msg bot zip-odnosniki"></div>');
        if (form) addLink(links, form.url, form.label, 'zip-form-action');
        for (const source of answer.archiveSources ?? []) addLink(links, source.url, source.title);
      }
    } catch {
      if (form) {
        await say('Formularz znajdziesz w sekcji Formularze.');
        addLink(await card('<div class="msg bot zip-odnosniki"></div>'), form.url, form.label, 'zip-form-action');
      } else {
        await scriptedFallback();
      }
    } finally {
      settle();
    }
  }

  async function firstDrivingLicence() {
    const steps = [
      'Przy pierwszym prawie jazdy kat. B:',
      '',
      '1. Przygotuj **orzeczenie lekarskie i zdjęcie**.',
      '2. Złóż wniosek w wydziale komunikacji i uzyskaj **numer PKK**.',
      '3. Z tym numerem przejdziesz do szkolenia i zapisów na egzamin w **WORD**.'
    ];
    await say(answerMarkdown.element(steps.join('\n')).outerHTML);
    const links = await card('<div class="msg bot zip-odnosniki"></div>');
    addLink(links, forms.drive.url, forms.drive.label, 'zip-form-action');
    addLink(links, 'https://www.gov.pl/web/gov/uzyskaj-prawo-jazdy', 'Instrukcja na Gov.pl');
  }

  function addLink(parent, url, label, className) {
    const link = document.createElement('a');
    link.href = url;
    link.textContent = label;
    if (className) link.className = className;
    if (link.origin !== location.origin) {
      if (link.protocol !== 'https:') return;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    parent.append(link);
  }

  function answerFromProfile(question) {
    const text = norm(question).trim();
    const procedure = /\b(zastrze[cz]\w*|cofnij|uzyskac|otrzymac|zlozyc|wyrobic|wymienic|zgubic|odblokowac|uniewaznic|przedluzyc|nadac|zmienic)\b/;
    const somebodyElse = /\b(dzieck\w*|cork\w*|syna|zon\w*|meza|obcej|innej osoby|cudzy|czyjs|innego auta)\b/;
    if (procedure.test(text) || somebodyElse.test(text)) return '';
    const asksForValue = /^(jaki\w*|kiedy|ile|podaj|pokaz|przypomnij|do kiedy|na jaki\w*)\b/.test(text)
      || /\b(moj\w*|swoj\w*|mam|urodzil\w*)\b/.test(text);
    const fields = [
      [/\b(?:numer )?pesel\b/, 'dowod', ['PESEL'], 'PESEL'],
      [/\b(imie|imiona)\b/, 'dowod', ['Imię'], 'Imię'],
      [/\bnazwisk\w*\b/, 'dowod', ['Nazwisko'], 'Nazwisko'],
      [/data urodzenia|kiedy sie urodzil/, 'dowod', ['Data urodzenia'], 'Data urodzenia'],
      [/numer (?:mojego )?(?:m?dowodu|dokumentu tozsamosci)|seria (?:i numer )?dowodu/, 'dowod', ['Dowód osobisty'], 'Numer dowodu'],
      [/(?:wazn\w*|wygas\w*).*(?:m?dowod)|(?:m?dowod).*(?:wazn\w*|wygas\w*)/, 'dowod', ['Ważne do', 'Dowód ważny do'], 'Ważność dowodu'],
      [/punkt\w* karn\w*/, 'pj', ['Punkty karne'], 'Punkty karne'],
      [/kategor\w*.*praw\w* jazdy|praw\w* jazdy.*kategor/, 'pj', ['Kategorie'], 'Kategorie prawa jazdy'],
      [/numer (?:mojego )?(?:blankietu|prawa jazdy)/, 'pj', ['Numer blankietu'], 'Numer prawa jazdy'],
      [/praw\w* jazdy.*(?:wazn\w*|wygas\w*)|(?:wazn\w*|wygas\w*).*praw\w* jazdy/, 'pj', ['Ważne do', 'Ważne'], 'Ważność prawa jazdy'],
      [/numer rejestracyjn\w*|\btablic\w*\b/, 'auto', ['Nr rejestracyjny'], 'Numer rejestracyjny'],
      [/\bvin\b/, 'auto', ['VIN'], 'VIN'],
      [/\boc\b/, 'auto', ['OC'], 'Ubezpieczenie OC'],
      [/badani\w* techniczn\w*|\bprzeglad\w*\b/, 'auto', ['Badanie techniczne'], 'Badanie techniczne'],
      [/\bprzebieg\w*\b|odczyt licznika/, 'auto', ['Ostatni odczyt licznika'], 'Ostatni odczyt licznika'],
      [/numer albumu/, 'leg', ['Numer albumu'], 'Numer albumu'],
      [/numer (?:kdr|karty duzej rodziny)/, 'kdr', ['Numer karty'], 'Numer Karty Dużej Rodziny']
    ];
    const found = fields.filter(([pattern]) => pattern.test(text));
    if (!found.length || (!asksForValue && !/^(?:numer )?pesel\??$/.test(text))) return '';

    return found.map(([, id, keys, label]) => {
      const document = OS.docs.find(item => item.id === id);
      const row = keys.map(key => [...(document?.f || []), ...(document?.rows || [])].find(([name]) => name === key))
        .find(Boolean);
      let value = row?.[1];
      if (value && label === 'Numer dowodu') value = value.split(',')[0].trim();
      return value ? '**' + label + '** · ' + value : 'W dokumentach tego profilu brakuje pola „' + label + '”.';
    }).join('\n\n');
  }

  window.answerFromOfficeProfile = answerFromProfile;
  S.fallback = () => answerFromCards(currentQuestion);
  route = question => {
    currentQuestion = question;
    const localAnswer = answerFromProfile(question);
    if (localAnswer) return say(answerMarkdown.element(localAnswer).outerHTML);
    const text = norm(question);
    const topics = {
      'paszport': ['Dla kogo ma być paszport?', [
        ['Dla mnie', 'Jak uzyskać paszport dla osoby dorosłej?'],
        ['Dla dziecka', 'Jak uzyskać paszport dla dziecka?']]],
      'prawo jazdy': ['Co chcesz zrobić z prawem jazdy?', [
        ['Pierwsze prawo jazdy', 'Jak uzyskać pierwsze prawo jazdy?'],
        ['Wymiana', 'Jak wymienić prawo jazdy?'],
        ['Zgubiony dokument', 'Jak uzyskać wtórnik zgubionego prawa jazdy?']]]
    };
    const topic = topics[text.trim().replace(/[?!.]+$/, '')];
    if (!pending && Array.isArray(topic)) {
      const reply = detail => answerFromCards(detail, detail.includes('pierwsze') ? forms.drive : null);
      pending = typed => {
        const match = topic[1].find(([label]) => norm(label) === norm(typed.trim()));
        return reply(match ? match[1] : question + ' — ' + typed);
      };
      return say(topic[0]).then(() => chips(topic[1].map(([label, detail]) => ({
        label, go: () => reply(detail)
      }))));
    }
    const licence = /praw[oa] jazdy|prawk\w*|\bpkk\b/.test(text);
    const first = /pierwsz|(?:^|\s)(?:robie|zrobic|zdac|zdaje|wyrobic|uzyskac|dostac|zdobyc|zaczac|starac|wniosek|formularz|kurs|pkk)\b|nie mam/.test(text);
    const existing = /odzysk|zatrzym|utrac|zgubil|wymien|wymiana|wtornik|przedlu|pokaz/.test(text);
    if (licence && first && !existing) {
      pending = null;
      return firstDrivingLicence();
    }
    if (pending) return scriptedRoute(question);
    if (/\bskrzynk|\bmoje pisma\b/.test(text)) return S.inbox();
    if (/\bpit[- ]?37\b|rozlicz\w* (?:roczn\w* )?pit\b/.test(text)) {
      return answerFromCards(question, forms.pit);
    }
    if (/wniosek.*rejestr|formularz.*rejestr|jak zarejestrowac/.test(text)) {
      return answerFromCards(question, forms.car);
    }
    return scriptedRoute(question);
  };
})();

