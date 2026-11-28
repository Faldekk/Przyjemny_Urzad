'use strict';

(() => {
  const groups = [
    ['Ochrona danych', 'id', [
      'Bezpiecznie w sieci', 'Sprawdź dowód', 'Sprawdź PESEL', 'Zastrzeż dokument', 'Zastrzeż PESEL'
    ]],
    ['Bezpieczeństwo', 'check', ['Poradnik bezpieczeństwa', 'Szkolenia obronne']],
    ['Zdrowie', 'doc', ['Recepty', 'Zagrożenia zdrowia publicznego']],
    ['Sprawy urzędowe', 'doc', [
      'Przyjemny Urząd', 'E-wizyta w ZUS', 'Księgi wieczyste', 'Podpis kwalifikowany',
      'Sprawdź zdjęcie paszportowe', 'Odbiór dowodu', 'Odbiór paszportu', 'Podpis osobisty', 'Twoje sprawy', 'Wybory', 'Załatw sprawę'
    ]],
    ['Kierowca i pojazdy', 'car', ['Parking miejski', 'Pożyczam auto', 'Historia pojazdu', 'mStłuczka', 'Punkty karne', 'Sprawdź OC', 'Uprawnienia kierowcy']],
    ['Opłaty i podatki', 'coin', ['ePłatności', 'Mandaty']],
    ['Przedsiębiorca', 'doc', ['Dane w KRS', 'Firma']],
    ['Środowisko', 'alert', ['Alert powodziowy', 'Jakość powietrza', 'Naruszenie środowiskowe']],
    ['Podróż', 'car', ['Karta na wyjazd', 'Bezpieczny autobus', 'Bilkom', 'Małopolska Karta Aglomeracyjna', 'Odyseusz']],
    ['Inne', 'dots', ['Dostęp do internetu', 'Skrzynka osobista (e-Doręczenia, ePUAP)', 'Wirtualny asystent']]
  ];

  const catalog = 'https://info.mobywatel.gov.pl/uslugi';
  const officialPaths = {
    'Bezpiecznie w sieci': '/bezpiecznie-w-sieci',
    'Sprawdź dowód': '/sprawdz-dowod',
    'Załatw sprawę': '/zalatw-sprawe',
    'Księgi wieczyste': '/ksiegi-wieczyste',
    'Odbiór paszportu': '/odbior-paszportu',
    'Podpis osobisty': '/podpisz-dokument',
    'Historia pojazdu': '/historia-pojazdu',
    'Uprawnienia kierowcy': '/uprawnienia-kierowcy',
    'Mandaty': '/mandaty',
    'Małopolska Karta Aglomeracyjna': '/malopolska-karta-aglomeracyjna',
    'Skrzynka osobista (e-Doręczenia, ePUAP)': '/skrzynka-osobista'
  };
  const aliases = {Recepty: 'e-recepta mojeIKP', Firma: 'CEIDG', 'ePłatności': 'e-płatności', 'mStłuczka': 'kolizja'};

  function serviceUrl(name) {
    const path = officialPaths[name];
    return path ? catalog + path : catalog + '#:~:text=' + encodeURIComponent(name).replaceAll('-', '%2D');
  }

  const services = el(`
    <section class="office-services" hidden aria-labelledby="services-title">
      <div class="services-header">
        <button type="button" class="services-back">← Dokumenty</button>
        <h1 id="services-title" tabindex="-1">Usługi</h1>
        <label for="services-search">Szukaj usługi</label>
        <input id="services-search" type="search" placeholder="Np. paszport, recepty, OC">
      </div>
      <div class="service-groups"></div>
    </section>
  `);
  const search = services.querySelector('input');
  const list = services.querySelector('.service-groups');
  const dialog = el(`
    <dialog class="zip-settings service-detail" aria-labelledby="service-detail-title">
      <h2 id="service-detail-title"></h2>
      <p></p>
      <div class="service-actions">
        <button type="button" data-ask>Zapytaj Bielika</button>
        <a data-official target="_blank" rel="noopener noreferrer">Zobacz w mObywatelu</a>
        <a data-ikp href="https://info.mobywatel.gov.pl/aktualnosci/przejdz-do-apki-mojeikp-z-mobywatela" target="_blank" rel="noopener noreferrer" hidden>Sprawdź też mojeIKP</a>
        <form method="dialog"><button>Zamknij</button></form>
      </div>
    </dialog>
  `);
  const navigation = el('<nav class="office-navigation" aria-label="Menu aplikacji"></nav>');
  const more = el(`
    <dialog class="zip-settings office-more" aria-labelledby="office-more-title">
      <div class="office-more-header">
        <h2 id="office-more-title" tabindex="-1" autofocus>Inne</h2>
        <form method="dialog"><button type="submit" aria-label="Zamknij">×</button></form>
      </div>
      <div class="office-more-actions"></div>
    </dialog>
  `);
  for (const [target, icon, title, description] of [
    ['mailBtn', 'mail', 'Skrzynka', 'Pisma urzędowe i skanowanie dokumentów'],
    ['bellBtn', 'bell', 'Powiadomienia', 'Terminy i sprawy do załatwienia'],
    ['qrBtn', 'qr', 'Skaner kodu QR', 'Otwórz podgląd skanera']
  ]) {
    more.querySelector('.office-more-actions').append(el(
      '<button type="button" class="office-more-item" data-open="' + target + '">' +
      '<span class="service-icon" aria-hidden="true">' + svg(icon) + '</span>' +
      '<span><strong>' + title + '</strong><small>' + description + '</small></span>' +
      '<span class="service-arrow" aria-hidden="true">›</span></button>'
    ));
  }
  app.append(services, navigation, dialog, more);
  app.classList.add('has-office-navigation');
  input.placeholder = document.documentElement.lang === 'en' ? 'Message Bielik' : 'Napisz do Bielika';

  const historyTab = document.getElementById('qrBtn');
  historyTab.setAttribute('aria-label', 'Moje karty');
  historyTab.setAttribute('aria-haspopup', 'dialog');
  historyTab.title = 'Moje karty';
  historyTab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7V6a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8"/><rect x="3" y="8" width="15" height="12" rx="2.5"/><path d="M6.5 12.5h8m-8 4h4"/></svg>';
  const historyPrefix = () => 'personal-card:' + OS.id + ':';

  function historyEntries() {
    const entries = [];
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(historyPrefix())) continue;
      const entry = JSON.parse(localStorage.getItem(key));
      entries.push({...entry, key});
    }
    const legacyKey = 'travel-card:' + OS.id;
    const legacy = JSON.parse(localStorage.getItem(legacyKey));
    if (Array.isArray(legacy) && legacy.some(Boolean)) {
      entries.push({name:'Karta na wyjazd', values:legacy, key:legacyKey, created:0});
    }
    return entries.sort((a,b) => b.created - a.created);
  }

  historyTab.onclick = () => {
    const history = el('<dialog class="zip-settings personal-card" aria-label="Moje karty"><header><h2>Moje karty</h2><button aria-label="Zamknij">×</button></header><div class="service-actions"></div></dialog>');
    const list = history.querySelector('.service-actions');
    function refresh() {
      list.replaceChildren();
      try {
        for (const entry of historyEntries()) {
          const button = document.createElement('button');
          const date = entry.created ? new Date(entry.created).toLocaleString('pl-PL') : 'Wcześniejszy zapis';
          button.textContent = [entry.name, entry.values[entry.name === 'Pożyczam auto' ? 0 : 2], date].filter(Boolean).join(' · ');
          button.onclick = () => openPersonalCard(entry.name, entry, refresh);
          list.append(button);
        }
        if (!list.children.length) list.textContent = 'Tu pojawią się karty zapisane po wybraniu „Utwórz kartę”.';
      } catch { list.textContent = 'Nie udało się odczytać zapisanych kart.'; }
    }
    history.querySelector('header button').onclick = () => history.close();
    history.onclose = () => history.remove();
    app.append(history);
    refresh();
    history.showModal();
  };

  function openPersonalCard(name, saved, onClose) {
    const car = name === 'Pożyczam auto';
    const vehicle = DOCS.find(doc => doc.id === 'auto');
    const fields = car ? ['Pojazd', 'Numer rejestracyjny', 'Telefon assistance', 'Paliwo', 'Miejsce zwrotu']
      : ['Numer polisy', 'Telefon do ubezpieczyciela', 'Adres noclegu', 'Telefon osoby kontaktowej'];
    let key = saved?.key;
    const created = saved?.created || Date.now();
    const values = saved ? [...saved.values] : car ? [vehicle?.model, vehicle?.plate] : [];
    const panel = el('<dialog class="zip-settings personal-card" aria-labelledby="personal-title"><header><h2 id="personal-title"></h2><button type="button" aria-label="Zamknij">×</button></header><p class="card-hint"></p><form><section></section><p role="status"></p><div class="service-actions"></div></form></dialog>');
    app.append(panel);
    panel.querySelector('h2').textContent = name;
    const section = panel.querySelector('section');
    const actions = panel.querySelector('.service-actions');
    const status = panel.querySelector('[role=status]');
    panel.querySelector('header button').onclick = () => panel.close();
    const hint = panel.querySelector('.card-hint');
    const selected = fields.map((_, i) => !saved || Boolean(values[i]));
    function button(text, action) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = text; b.onclick = action; actions.append(b);
    }
    function edit() {
      section.replaceChildren(); actions.replaceChildren(); status.textContent = '';
      hint.textContent = car ? 'Zaznacz dane, które chcesz przekazać kierowcy.' : 'Wpisz dane, które chcesz mieć pod ręką w podróży.';
      fields.forEach((title, i) => {
        const label = document.createElement('label');
        if (car) {
          const check = document.createElement('input');
          check.type = 'checkbox'; check.checked = selected[i];
          check.setAttribute('aria-label', 'Udostępnij: ' + title);
          check.onchange = () => { selected[i] = check.checked; };
          section.append(check);
        }
        const field = document.createElement('input');
        field.type = /Telefon/.test(title) ? 'tel' : 'text';
        field.value = values[i] || '';
        field.oninput = () => { values[i] = field.value; };
        label.append(title, field); section.append(label);
      });
      button('Podgląd karty', preview);

    }
    function preview() {
      const rows = fields.map((label,i) => [label, selected[i] && values[i]?.trim()]).filter(row => row[1]);
      if (!rows.length) { status.textContent = 'Uzupełnij przynajmniej jedno wybrane pole.'; return; }
      section.replaceChildren(); actions.replaceChildren(); status.textContent = '';
      hint.textContent = car ? 'Te dane zobaczy drugi kierowca.' : 'Twoje dane na wyjazd';
      for (const [label,value] of rows) {
        const line = document.createElement('p');
        const caption = document.createElement('small');
        caption.textContent = label;
        const content = document.createElement('strong');
        content.textContent = value;
        line.append(caption, content);
        section.append(line);
        if (label.startsWith('Telefon') && /^\+?[\d ()-]{3,25}$/.test(value)) {
          const call = document.createElement('a');
          call.href = 'tel:' + value.replace(/[ ()-]/g,''); call.textContent = 'Zadzwoń'; line.append(call);
        }
      }
      const text = [name, ...rows.map(row => row.join(': '))].join('\n');
      const saveButton = key ? 'Zapisz zmiany' : 'Utwórz kartę';
      button(saveButton, () => {
        try {
          const data = fields.map((_, i) => selected[i] ? (values[i] || '').trim() : '');
          const nextKey = key || historyPrefix() + crypto.randomUUID();
          const record = nextKey.startsWith(historyPrefix()) ? {name, created, values:data} : data;
          localStorage.setItem(nextKey, JSON.stringify(record));
          key = nextKey;
          preview();
          status.textContent = 'Zapisano w Dokumenty → Moje karty.';
        } catch { status.textContent = 'Nie udało się zapisać karty na urządzeniu.'; }
      });
      if (key) button('Usuń z historii', () => {
        try { localStorage.removeItem(key); panel.close(); }
        catch { status.textContent = 'Nie udało się usunąć karty.'; }
      });
      if (car && navigator.share) {
        button('Udostępnij', async () => {
          try { await navigator.share({text}); } catch (e) { if (e.name !== 'AbortError') status.textContent = 'Możesz pobrać kartę jako plik.'; }
        });
      }
      button('Pobierz kartę offline', () => {
        const url = URL.createObjectURL(new Blob([text], {type:'text/plain;charset=utf-8'}));
        const a = document.createElement('a'); a.href = url; a.download = car ? 'karta-auta.txt' : 'karta-wyjazdu.txt';
        a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
      if (car) button('Opłać parking', () => openCityTool('parking', selected[1] ? values[1] : ''));
      button('Edytuj dane', edit);
    }
    panel.querySelector('form').onsubmit = event => { event.preventDefault(); preview(); };
    panel.onclose = () => { panel.remove(); onClose?.(); };
    if (saved) preview(); else edit();
    panel.showModal();
  }

  document.addEventListener('open-car-card', () => openPersonalCard('Pożyczam auto'));

  function showDetail(name) {
    if (name === 'Parking miejski') return openCityTool('parking', DOCS.find(d=>d.id==='auto')?.plate);
    if (name === 'Sprawdź zdjęcie paszportowe') return openCityTool('photo');
    if (['Pożyczam auto','Karta na wyjazd'].includes(name)) return openPersonalCard(name);
    dialog.querySelector('h2').textContent = name;
    const qr = name === 'Skaner kodu QR';
    dialog.querySelector('p').textContent = qr ? 'Podgląd skanera kodu QR.' : '';
    const officialLink = dialog.querySelector('[data-official]');
    officialLink.hidden = qr;
    dialog.querySelector('[data-ikp]').hidden = name !== 'Recepty';
    dialog.querySelector('[data-ask]').hidden = qr;
    if (!qr) officialLink.href = serviceUrl(name);
    dialog.querySelector('[data-ask]').onclick = () => {
      dialog.close();
      selectTab('chat');
      input.value = 'Jak skorzystać z usługi ' + name + ' w mObywatelu?';
      input.focus();
    };
    dialog.showModal();
  }

  function render() {
    const query = norm(search.value.trim());
    list.replaceChildren();
    for (const [category, icon, entries] of groups) {
      const results = entries.filter(name => norm([category, name, aliases[name]].join(' ')).includes(query));
      if (!results.length) continue;
      const group = el('<section class="service-group"><h2></h2><div></div></section>');
      group.querySelector('h2').textContent = category;
      for (const name of results) {
        const item = name === 'Przyjemny Urząd'
          ? el('<a class="service-item service-office" aria-label="Przyjemny Urząd" href="/start.html"></a>')
          : el('<button type="button" class="service-item"></button>');
        const label = item.classList.contains('service-office')
          ? el('<span><strong>Przyjemny Urząd</strong><small>Formularze i pomoc krok po kroku</small></span>')
          : name;
        item.append(el('<span class="service-icon" aria-hidden="true">' + svg(icon) + '</span>'), label,
          el('<span class="service-arrow" aria-hidden="true">›</span>'));
        if (item.tagName === 'BUTTON') item.onclick = () => showDetail(name);
        group.lastElementChild.append(item);
      }
      list.append(group);
    }
    if (!list.children.length) list.append(el('<p>Brak pasujących usług.</p>'));
  }

  function selectTab(key) {
    app.dispatchEvent(new Event('office-close-form'));
    if (app.classList.contains('voicing')) exitVoice();
    closeTodo();
    closeMenu();
    document.getElementById('detail').classList.remove('on');
    if (key !== 'chat') exitChat();
    services.hidden = key !== 'services';
    app.classList.toggle('office-services-open', !services.hidden);
    if (key === 'chat') {
      enterChat();
      input.focus();
    }
    if (key === 'services') services.querySelector('h1').focus();
    layout();
  }

  const tabs = [
    ['documents', 'Dokumenty', 'id', () => selectTab('documents')],
    ['services', 'Usługi', 'doc', () => selectTab('services')],
    ['chat', 'Bielik', 'mail', () => selectTab('chat')],
    ['more', 'Inne', 'dots', () => more.showModal()]
  ];
  for (const [key, label, icon, action] of tabs) {
    const button = el('<button type="button" data-tab="' + key + '"><span aria-hidden="true">' + svg(icon) + '</span>' + label + '</button>');
    button.onclick = action;
    navigation.append(button);
  }

  const settingsButton = document.querySelector('.zip-settings-button');
  settingsButton.classList.remove('ico');
  settingsButton.dataset.tab = 'settings';
  settingsButton.append('Ustawienia');
  navigation.append(settingsButton);

  function markActive() {
    const active = app.classList.contains('przyjemny-open') || !services.hidden ? 'services'
      : app.classList.contains('chatting') ? 'chat' : 'documents';
    for (const button of navigation.children) {
      if (button.dataset.tab === active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
  }

  for (const button of more.querySelectorAll('[data-open]')) {
    button.onclick = () => {
      more.close();
      selectTab('documents');
      if (button.dataset.open === 'qrBtn') showDetail('Skaner kodu QR');
      else document.getElementById(button.dataset.open).click();
    };
  }

  services.querySelector('.services-back').onclick = () => {
    selectTab('documents');
    document.getElementById('homeBtn').focus();
  };
  search.oninput = render;
  new MutationObserver(() => {
    if (app.classList.contains('chatting') && !services.hidden && !app.classList.contains('przyjemny-open')) {
      services.hidden = true;
      app.classList.remove('office-services-open');
    }
    markActive();
  }).observe(app, {attributes:true, attributeFilter:['class']});
  markActive();
  render();
  layout();
})();
