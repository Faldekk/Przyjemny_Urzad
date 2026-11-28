'use strict';

(() => {
  const translate = (pl, en) => document.documentElement.lang === 'en' ? en : pl;
  const gear = el('<button class="ico zip-settings-button" type="button" aria-haspopup="dialog">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">' +
    '<path d="M9.5 3h5l.6 2.6 2 .9 2.4-1 2 4.2-2.2 1.5v1.6l2.2 1.5-2 4.2-2.4-1-2 .9-.6 2.6h-5l-.6-2.6-2-.9-2.4 1-2-4.2 2.2-1.5v-1.6L2.5 9.7l2-4.2 2.4 1 2-.9L9.5 3z"/><circle cx="12" cy="12" r="3"/></svg></button>');
  gear.setAttribute('aria-label', translate('Ustawienia', 'Settings'));
  document.getElementById('top').append(gear);

  const panel = el('<dialog class="zip-settings office-preferences" aria-labelledby="zip-settings-title">' +
    '<div class="zip-settings-heading office-more-header"><h2 id="zip-settings-title"></h2><button type="button" autofocus>×</button></div><div class="office-settings-fields"></div></dialog>');
  app.append(panel);
  const fields = panel.querySelector('.office-settings-fields');
  panel.querySelector('h2').textContent = translate('Ustawienia', 'Settings');

  function add(parent, tag, text) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    parent.append(element);
    return element;
  }

  function addSelect(title, values, selected, onChange) {
    const label = add(fields, 'label', title);
    const select = add(label, 'select');
    for (const [value, name] of values) select.add(new Option(name, value));
    select.value = selected;
    select.onchange = () => onChange(select.value);
    return select;
  }

  function addToggle(title, checked, onChange, parent = fields) {
    const label = add(parent, 'label', title);
    const checkbox = add(label, 'input');
    checkbox.type = 'checkbox';
    checkbox.checked = checked;
    checkbox.onchange = () => onChange(checkbox.checked);
    return checkbox;
  }

  const preferences = displayPrefs.get();
  addSelect(translate('Motyw', 'Appearance'), [
    ['system', translate('Jak w telefonie', 'System default')],
    ['light', translate('Jasny', 'Light')],
    ['dark', translate('Ciemny', 'Dark')]
  ], preferences.theme || 'system', theme => displayPrefs.save({theme}));

  const font = addSelect(translate('Wielkość tekstu', 'Text size'), [
    ['normal', translate('Zwykły', 'Standard')],
    ['large', translate('Duży', 'Large')],
    ['xlarge', translate('Bardzo duży', 'Extra large')]
  ], preferences.senior ? 'xlarge' : preferences.size || 'normal', size => {
    displayPrefs.save({size, senior: senior.checked && size === 'xlarge'});
    senior.checked = Boolean(displayPrefs.get().senior);
    layout();
  });

  const senior = addToggle(translate('Tryb dla seniorów', 'Senior mode'), !!preferences.senior, enabled => {
    displayPrefs.save({senior:enabled});
    font.value = enabled ? 'xlarge' : displayPrefs.get().size || 'normal';
    layout();
  });

  addSelect(translate('Język', 'Language'), [
    ['pl', 'Polski'], ['en', 'English']
  ], document.documentElement.lang === 'en' ? 'en' : 'pl', language => {
    displayPrefs.save({language});
    const url = new URL(location.href);
    url.searchParams.set('lang', language);
    location.replace(url);
  });

  const layoutSelect = addSelect(translate('Układ dokumentów', 'Document layout'), LAYOUTS.map(
    ([value, title]) => [value, window.T ? window.T(title) : title]
  ), VARIANT, setVariant);

  const privacy = add(panel, 'details');
  add(privacy, 'summary', translate('Prywatność i kontrola danych', 'Privacy and data controls'));
  add(privacy, 'p', translate(
    'Pisma demonstracyjne i szkice odpowiedzi pozostają w aplikacji. Formularze i rozmowy możesz wyczyścić w tej karcie.',
    'Demo letters and reply drafts stay in the app. You can clear forms and conversations in this tab.'
  ));
  const remote = addToggle(translate('Zezwól na zewnętrzny model w tej karcie', 'Allow an external model in this tab'),
    displayPrefs.remoteAllowed(), displayPrefs.setRemote, privacy);
  const clear = add(privacy, 'button', translate('Wyczyść dane tej karty', 'Clear data in this tab'));
  clear.type = 'button';
  clear.onclick = () => {
    if (!confirm(translate('Usunąć rozmowy, wpisane dane i podglądy z tej karty?', 'Clear conversations, form entries and previews from this tab?'))) return;
    displayPrefs.setRemote(false);
    location.reload();
  };

  const close = panel.querySelector('.zip-settings-heading button');
  close.setAttribute('aria-label', translate('Zamknij', 'Close'));
  close.onclick = () => panel.close();
  gear.onclick = () => {
    layoutSelect.value = VARIANT;
    remote.checked = displayPrefs.remoteAllowed();
    panel.showModal();
  };
})();
