
'use strict';
const byId = id => document.getElementById(id);
const lifeData = byId('life-data');
const config = lifeData
  ? JSON.parse(lifeData.textContent).cases.find(item =>
      item.id === new URLSearchParams(location.search).get('sprawa') && (item.documents || item.guide))
  : JSON.parse(byId('checklist-config').textContent);

if (lifeData && !config) {
  byId('life-title').textContent = 'Nie znaleziono tej sprawy';
  byId('life-first').textContent = 'Wróć do listy i wybierz sprawę, którą chcesz załatwić.';
  byId('life-content').hidden = true;
} else {
  if (lifeData) {
    document.title = config.title;
    byId('life-title').textContent = config.title;
    byId('life-formal').textContent = config.formal;
    byId('life-first').textContent = config.first;
  }
  if (config.guide) showGuide(config);
  if (config.documents) setupChecklist(config);
}

function showGuide(config) {
  const panel = byId('life-guide');
  for (const section of byId('life-content').children) section.hidden = section !== panel;
  for (const text of config.guide) {
    const step = document.createElement('li');
    step.textContent = text;
    byId('life-guide-steps').append(step);
  }
  const link = byId('life-guide-source');
  link.href = config.source;
  link.textContent = config.sourceLabel;
}

function setupChecklist(config) {
  const live = document.querySelector('meta[name="pit-chat"]').content === 'live';
  const entries = new Map();
  let active;
  let request;
  let checked = false;

  function append(parent, tag, text) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    parent.append(node);
    return node;
  }
  function addLink(parent, documentSource) {
    const link = append(parent, 'a', documentSource.link);
    link.href = documentSource.url;
    link.target = '_blank';
    link.rel = 'noopener';
  }
  function helpfulText(doc) {
    return [doc.help, doc.knowledge].filter(Boolean).join('\n\n');
  }

  function openHelp(documentSource, fieldLabel) {
    active = documentSource;
    byId('help-title').textContent = fieldLabel || documentSource.title;
    byId('help-text').textContent = helpfulText(documentSource);
    byId('help-source').textContent = documentSource.link;
    byId('help-source').href = documentSource.url;
    document.querySelector('#ask-form label strong').textContent =
      fieldLabel ? 'Dopytaj o to pole' : 'Dopytaj o dokument';
    byId('question').value = '';
    renderAnswer('', []);
    byId('question').dataset.fieldLabel = fieldLabel || '';
    byId('help').showModal();
  }
  function renderAnswer(answer, sourceIds, archiveSources = []) {
    answerMarkdown.show(byId('reply'), answer);
    const links = byId('reply-sources');
    links.replaceChildren();
    for (const source of archiveSources) addLink(links, {link: source.title, url: source.url});
    for (const id of sourceIds) {
      const entry = entries.get(id);
      if (entry) addLink(links, entry.doc);
    }
  }
  function refresh() {
    const applicable = [];
    for (const entry of entries.values()) {
      const condition = entry.doc.condition;
      const unless = entry.doc.unless;
      entry.row.hidden = Boolean((condition && !byId(condition).checked) || (unless && byId(unless).checked));
      if (!entry.row.hidden) applicable.push(entry);
    }
    const remaining = applicable.filter(entry => !entry.box.checked);
    const ready = applicable.length - remaining.length;
    byId('doc-count').textContent = 'Przygotowane: ' + ready + ' z ' + applicable.length;
    byId('progress').max = applicable.length;
    byId('progress').value = ready;
    const result = byId('check-result');
    result.hidden = !checked;
    if (!checked) return;
    result.dataset.complete = String(!remaining.length);
    result.replaceChildren();
    append(result,'strong', remaining.length ? 'Jeszcze do przygotowania' : 'Wszystkie pozycje na liście są zaznaczone.');
    if (remaining.length) {
      const list = append(result,'ul');
      for (const {doc} of remaining) append(list,'li',doc.title);
    } else {
      append(result,'div',config.complete);
    }
  }

  for (const doc of config.documents) {
    const row = append(byId('documents'),'article');
    row.className = 'doc';
    const heading = append(row,'div');
    heading.className = 'doc-head';
    append(heading,'h3',doc.title);
    const ask = append(heading,'button','Zapytaj się');
    ask.type = 'button';
    ask.className = 'assist';
    ask.setAttribute('aria-label','Zapytaj się o dokument: ' + doc.title);
    ask.setAttribute('aria-haspopup','dialog');
    ask.onclick = () => openHelp(doc);
    append(row,'p',doc.summary).className = 'meta';
    addLink(row,doc);
    const label = append(row,'label');
    label.className = 'check';
    const box = append(label,'input');
    box.type = 'checkbox';
    box.setAttribute('aria-label','Mam dokument: ' + doc.title);
    box.onchange = refresh;
    append(label,'span','Mam przygotowane');
    entries.set(doc.id,{row,doc,box});
  }
  for (const step of (lifeData ? [] : config.steps)) {
    const item = append(byId('office-steps'),'li');
    append(item,'strong',step.title);
    append(item,'p',step.description).className = 'meta';
  }
  byId('official-service').href = config.source;
  byId('options-title').closest('section').hidden = config.options.length === 0;
  for (const option of config.options) {
    const label = append(byId('checklist-options'),'label');
    label.className = 'check';
    const toggle = append(label,'input');
    toggle.type = 'checkbox';
    toggle.id = option.id;
    toggle.onchange = refresh;
    append(label,'span',option.label);
  }
  if (config.guide) {
    const ask = append(byId('life-guide'), 'button', 'Zapytaj o tę sprawę');
    ask.className = 'secondary';
    ask.type = 'button';
    ask.setAttribute('aria-haspopup', 'dialog');
    ask.onclick = () => openHelp(config.documents[0]);
  }
  if (config.application) {
    setupApplication(config, () => [...entries.values()]
      .filter(entry => !entry.row.hidden && entry.box.checked)
      .map(entry => entry.doc.id), (id, label) => openHelp(entries.get(id).doc, label));
  }
  byId('check-list').onclick = () => { checked = true; refresh(); };
  const form = byId('ask-form');
  const sample = document.createElement('button');
  sample.type = 'button';
  sample.className = 'assist';
  sample.textContent = 'Gdzie mogę znaleźć te informacje?';
  form.querySelector('.question-row').insertAdjacentElement('afterend', sample);
  sample.onclick = () => {
    if (byId('send').disabled) return;
    byId('question').value = window.prototypeSampleQuestion ?? sample.textContent;
    form.requestSubmit();
  };
  byId('chat-mode').textContent = live ? 'Bielik podpowiada w sprawach urzędowych i przy dokumentach.' : 'Podpowiedzi z lokalnej bazy dokumentów.';
  byId('help').addEventListener('close', () => { if (!byId('help').open) request?.abort(); });
  byId('ask-form').onsubmit = async event => {
    event.preventDefault();
    const questionInput = byId('question');
    const question = questionInput.value.trim();
    if (!question || !active) return;
    const doc = active;
    const sampleQuestion = window.prototypeSampleQuestion ?? 'Gdzie mogę znaleźć te informacje?';
    const context = questionInput.dataset.fieldLabel;
    const fullQuestion = context && question !== sampleQuestion
      ? ('Pole formularza: ' + context + '. ' + question).slice(0, 500)
      : question;
    if (location.protocol === 'file:') {
      renderAnswer(helpfulText(doc), [doc.id]);
      return;
    }
    request?.abort();
    const controller = new AbortController();
    request = controller;
    byId('send').disabled = true;
    renderAnswer('Szukam w instrukcji…', []);
    try {
      const response = await (window.prototypeChat ?? fetch)(config.endpoint, {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          question: fullQuestion,
          fieldId:doc.id
        }),
        signal:controller.signal
      });
      if (!response.ok) throw Error();
      const result = await response.json();
      if (!controller.signal.aborted && byId('help').open) renderAnswer(result.answer, result.sourceIds, result.archiveSources);
    } catch {
      if (!controller.signal.aborted && byId('help').open) renderAnswer(helpfulText(doc), [doc.id]);
    } finally {
      if (request === controller) {
        request = null;
        byId('send').disabled = false;
      }
    }
  };
  refresh();
}
