'use strict';

(() => {
  const samples = 'Gdzie mogę znaleźć te informacje?';
  const language = displayPrefs.get().language === 'en' ? 'en' : 'pl';
  const root = document.documentElement;
  const translations = new Map(window.prototypeEnglish);
  const textNodes = new WeakMap();
  const attributes = new WeakMap();
  const fallbackElements = new WeakSet();
  const localize = (pl, en) => language === 'en' ? en : pl;
  const ignored = 'script,style,textarea,code,pre,.ui-toolbar,.ui-dialog:not(.profile-dialog),.ui-feedback,#log .turn > strong';

  function english(text) {
    if (translations.has(text)) return translations.get(text);
    const count = text.match(/^Dostępne sprawy: (\d+)$/);
    if (count) return 'Available services: ' + count[1];
    const step = text.match(/^Krok (\d+) z (\d+)$/);
    if (step) return 'Step ' + step[1] + ' of ' + step[2];
    const fieldQuestion = text.match(/^Gdzie mogę znaleźć te informacje\? (.+)$/);
    if (fieldQuestion) return 'Where can I find this information? ' + english(fieldQuestion[1]);
    const progress = text.match(/^Przygotowane: (\d+) z (\d+)$/);
    if (progress) return 'Prepared: ' + progress[1] + ' of ' + progress[2];
    for (const [prefix, translated] of [['Zapytaj się o dokument: ', 'Ask about this document: '], ['Mam dokument: ', 'I have this document: ']]) {
      if (text.startsWith(prefix)) return translated + english(text.slice(prefix.length));
    }
    return text;
  }

  const translate = text => language === 'en' ? english(text) : text;
  window.prototypeText = translate;
  window.prototypeSampleQuestion = samples;
  window.prototypeChat = (input, options) => {
    if (!displayPrefs.remoteAllowed()) return fetch(input, options);
    const headers = new Headers(options.headers);
    headers.set('X-Allow-Remote-Chat', 'yes');
    return fetch(input, {...options, headers});
  };

  function translateNode(node) {
    const parent = node.parentElement;
    if (!parent || parent.closest(ignored)) return;
    const current = node.nodeValue;
    const record = textNodes.get(node);
    const original = record?.rendered === current ? record.original : current;
    const content = original.trim();
    if (!content) return;
    const output = translate(content);
    const rendered = original.replace(content, () => output);
    textNodes.set(node, {original, rendered});
    if (current !== rendered) node.nodeValue = rendered;
    if (parent.childNodes.length === 1 && parent !== root && parent !== document.body) {
      if (language === 'en' && output === content && /[ąćęłńóśźż]/i.test(content) && !parent.hasAttribute('lang')) {
        parent.lang = 'pl';
        fallbackElements.add(parent);
      } else if ((language === 'pl' || output !== content) && fallbackElements.has(parent)) {
        parent.removeAttribute('lang');
        fallbackElements.delete(parent);
      }
    }
  }

  function translateAttributes(element) {
    if (element.closest(ignored)) return;
    for (const name of ['aria-label', 'placeholder', 'title']) {
      const current = element.getAttribute(name);
      if (!current) continue;
      const previous = attributes.get(element) ?? {};
      const original = previous[name]?.rendered === current ? previous[name].original : current;
      const rendered = translate(original);
      previous[name] = {original, rendered};
      attributes.set(element, previous);
      if (current !== rendered) element.setAttribute(name, rendered);
    }
  }

  function translateTree(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      translateNode(node);
      return;
    }
    if (!node || node.nodeType !== Node.ELEMENT_NODE || node.closest(ignored)) return;
    translateAttributes(node);
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const child = walker.currentNode;
      if (child.nodeType === Node.TEXT_NODE) translateNode(child);
      else translateAttributes(child);
    }
  }

  function build(parent, tag, properties = {}) {
    const element = document.createElement(tag);
    for (const [name, value] of Object.entries(properties)) element.setAttribute(name, value);
    parent.append(element);
    return element;
  }

  const toolbar = document.createElement('div');
  toolbar.className = 'ui-toolbar';
  const row = build(toolbar, 'div', {class:'ui-toolbar-row', role:'group'});
  const note = build(toolbar, 'p', {class:'ui-lang-note'});
  toolbar.id = 'ustawienia';
  document.body.prepend(toolbar);

  const back = build(row, 'a', {class:'mobile-back', href:'start.html'});
  row.prepend(back);
  back.textContent = '← Cofnij';
  const startPage = ['/', '/start.html'].includes(location.pathname);
  const isFormPage = /\/(pit|prawo-jazdy|rejestracja-auta)\.html$/.test(location.pathname);
  const referrer = document.referrer ? new URL(document.referrer) : null;
  const appPages = ['/', '/start.html', '/sprawa.html', '/demo.html', '/pit.html', '/prawo-jazdy.html', '/rejestracja-auta.html'];
  const fromApp = referrer?.origin === location.origin && appPages.includes(referrer.pathname)
    && referrer.pathname !== location.pathname;
  if (!startPage && fromApp) {
    back.href = referrer.href;
    back.addEventListener('click', event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (window.navigation ? !window.navigation.canGoBack : history.length < 2) return;
      event.preventDefault();
      history.back();
    });
  } else if (isFormPage) {
    back.href = 'start.html#formularze';
  }
  function updateBack() {
    back.hidden = startPage && location.hash !== '#formularze';
  }
  updateBack();
  window.addEventListener('hashchange', updateBack);

  const mobileNav = build(document.body, 'nav', {class:'mobile-nav', 'aria-label':'Nawigacja mobilna'});
  const services = build(mobileNav, 'a', {href:'start.html'});
  const forms = build(mobileNav, 'a', {href:'start.html#formularze'});
  for (const [element, symbol, label] of [
    [services, '⌂', 'Sprawy'], [forms, '▤', 'Formularze']
  ]) {
    build(element, 'span', {class:'mobile-nav-icon', 'aria-hidden':'true'}).textContent = symbol;
    build(element, 'span').textContent = label;
  }
  function markMobileSection() {
    const onForm = /\/(pit|prawo-jazdy|rejestracja-auta)\.html$/.test(location.pathname)
      || location.hash === '#formularze';
    const selected = onForm ? forms : services;
    const previous = onForm ? services : forms;
    previous.removeAttribute('aria-current');
    selected.setAttribute('aria-current', 'location');
  }
  markMobileSection();
  window.addEventListener('hashchange', markMobileSection);
  root.lang = language;
  back.textContent = localize('← Cofnij', '← Back');
  note.textContent = 'Official forms and some detailed instructions are provided in Polish.';
  note.hidden = language !== 'en';
  translateTree(document.head.querySelector('title'));
  translateTree(document.body);

  new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData') translateNode(record.target);
      else if (record.type === 'attributes') translateAttributes(record.target);
      else for (const node of record.addedNodes) translateTree(node);
    }
  }).observe(root, {
    subtree:true, childList:true, characterData:true, attributes:true,
    attributeFilter:['aria-label', 'placeholder', 'title']
  });
})();
