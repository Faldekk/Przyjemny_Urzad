(() => {
  'use strict';

  const form = byId('tax-form');
  const steps = [];
  const controls = new Map();
  const groups = new Map();
  let activeStep = 0;
  let reviewed = false;
  const stepList = byId('pit-steps');
  const panels = byId('pit-panels');

  function element(tag, parent, text) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    parent.append(node);
    return node;
  }

  function button(parent, text, className, action) {
    const node = element('button', parent, text);
    node.className = className;
    node.type = 'button';
    node.onclick = action;
    return node;
  }

  function showStep(index, focus = false) {
    activeStep = index;
    steps.forEach(({panel, tab}, i) => {
      panel.hidden = i !== index;
      if (i === index) tab.setAttribute('aria-current', 'step');
      else tab.removeAttribute('aria-current');
    });
    byId('pit-previous').disabled = index === 0;
    byId('pit-next').hidden = index === steps.length - 1;
    byId('pit-review').hidden = index !== steps.length - 1;
    if (focus) steps[index].heading.focus();
  }

  function isMoney(field) {
    return field.type === 'money' || field.type === 'whole' ||
      (field.type === 'existing' && field.position !== 6);
  }

  function decimals(field) {
    return field.type === 'whole' || field.position === 56 ? 0 : 2;
  }

  function addControl(parent, field, stepIndex) {
    if (field.type === 'existing') {
      const input = field.position === 6 ? byId('tax-office') : elements.get(field.id).input;
      const row = field.position === 6 ? byId('institution-panel') : input.closest('.field');
      parent.append(row);
      if (field.calc) input.readOnly = true;
      const error = field.position === 6 ? byId('office-error') : elements.get(field.id).error;
      controls.set(field.id, {input, row, error, field, stepIndex});
      return;
    }

    const row = element('div', parent);
    row.className = 'field pit-field';
    const head = element('div', row);
    head.className = 'field-head';
    const caption = element('div', head);
    const position = element('div', caption, 'Poz. ' + field.position);
    position.className = 'position';

    const label = element('label', caption, field.label);
    label.htmlFor = field.id;
    const ask = button(head, 'Zapytaj się', 'ask-button', () => openHelp(field));
    ask.setAttribute('aria-label', 'Zapytaj się o pozycję ' + field.position + ' · ' + field.label);
    ask.setAttribute('aria-haspopup', 'dialog');

    const tag = field.type === 'select' || field.type === 'textarea' ? field.type : 'input';
    const input = element(tag, row);
    input.id = field.id;
    input.autocomplete = 'off';
    input.required = Boolean(field.required);
    if (tag === 'select') {
      if (!field.default) input.add(new Option('Wybierz', ''));
      for (const [value, text] of field.options) input.add(new Option(text, value));
    } else if (tag === 'input') {
      if (field.type === 'check') input.type = 'checkbox';
      else if (['email', 'tel', 'date'].includes(field.type)) input.type = field.type;
      else input.type = 'text';
      input.maxLength = isMoney(field) ? 20 : 140;
      if (isMoney(field)) input.inputMode = decimals(field) ? 'decimal' : 'numeric';
      if (['taxid', 'krs', 'count'].includes(field.type)) input.inputMode = 'numeric';
    } else {
      input.rows = 2;
      input.maxLength = 300;
    }
    input.value = field.default || (field.type === 'check' ? '1' : '');
    if (field.type === 'official') {
      input.disabled = true;
      input.placeholder = 'Wypełnia urząd';
    }
    if (field.calc || field.type === 'fixed') input.readOnly = true;
    const error = element('p', row);
    error.className = 'error';
    error.id = field.id + '-error';
    error.hidden = true;
    input.setAttribute('aria-describedby', error.id);
    controls.set(field.id, {input, row, error, field, stepIndex});
  }

  function renderGroup(parent, group, stepIndex) {
    const wrapper = element('details', parent);
    wrapper.className = 'pit-group';
    wrapper.open = ['A','B','C1','D','E1','F','G','I','J','O','Q'].includes(group.id);
    const title = group.id.replace(/^([CE])(\d)$/, '$1.$2') + ' · ' + group.title;
    element('summary', wrapper, title);
    const content = element('div', wrapper);
    content.className = 'pit-group-content';
    const guide = element('p', content, group.help);
    guide.className = 'meta';
    groups.set(group.id, wrapper);

    let lineName;
    let grid = content;
    for (const field of group.fields) {
      if (field.line && field.line !== lineName) {
        lineName = field.line;
        const line = element('details', content);
        line.className = 'pit-line';
        line.open = lineName === 'Etat' || lineName === 'Razem';
        element('summary', line, lineName);
        grid = element('div', line);
        grid.className = 'pit-grid';
      }
      const addressField = group.id === 'C1' && field.position >= 13 && field.position <= 21;
      addControl(addressField ? byId('pit-address-fields') : grid, field, stepIndex);
    }
  }

  const amountFields = {52: 'revenue', 53: 'costs', 54: 'income', 56: 'advance'};

  function inputAt(position) {
    const fieldId = amountFields[position] || 'pit-' + position;
    return controls.get(fieldId)?.input;
  }

  function amount(position) {
    const input = inputAt(position);
    if (!input || input.disabled || !input.value) return 0;
    return parseMoney(input.value, decimals(fullFieldsByPosition.get(position))) ?? 0;
  }

  const sum = positions => positions.reduce((total, position) => total + amount(position), 0);

  function put(position, cents, blank = false) {
    const input = inputAt(position);
    if (!input || input.disabled) return;
    const field = fullFieldsByPosition.get(position);
    input.value = blank ? '' : formatMoney(cents, decimals(field));
  }

  function calculateIncome(entry) {
    let revenue = 0;
    let costs = 0;
    let income = 0;
    let advances = 0;
    for (const row of entry.groups) {
      const earned = sum(row.income);
      const cost = sum(row.cost);
      const difference = earned - cost;
      const advance = amount(row.advance);
      const blank = !row.income.concat(row.cost, row.advance).some(position => inputAt(position).value.trim());
      put(row.profit, Math.max(0, difference), blank || difference < 0);
      if (row.loss) put(row.loss, Math.max(0, -difference), blank || difference >= 0);
      revenue += earned;
      costs += cost;
      income += Math.max(0, difference);
      advances += advance;
    }
    [revenue, costs, income, advances].forEach((value, i) => put(entry.total[i], value));
  }

  function refresh() {
    const mode = byId('pit-9').value;
    const joint = mode === '2';
    const spouse = joint || mode === '3';
    const prefer = mode !== '1';
    const enabled = {spouse, joint, spouseIdentity:spouse, correction:byId('pit-7').value === '2'};
    for (const {input, row, field} of controls.values()) {
      if (!field.when) continue;
      row.hidden = !enabled[field.when];
      input.disabled = !enabled[field.when];
    }
    groups.get('C2').hidden = !enabled.spouseIdentity;
    groups.get('E2').hidden = !spouse;

    put(50, sum([42,44,46,48]));
    put(51, sum([43,45,47,49]));
    for (const entry of fullSchema.incomeGroups) calculateIncome(entry);
    const taxable = Math.max(0, sum([87,124]) - sum([126,127,128,129,130]));
    put(131, taxable);
    const base = Math.round(Math.max(0, taxable - amount(132)) / (prefer ? 200 : 100));
    put(133, base * 100);
    const bracketTax = base <= 120000 ? Math.max(0, base * 12 - 360000) : 1080000 + (base - 120000) * 32;
    const scaleTax = bracketTax * (prefer ? 2 : 1);
    put(134, scaleTax);
    const afterRelief = Math.max(0, scaleTax + amount(136) - sum([137,138]));
    put(139, afterRelief);
    const due = Math.round(Math.max(0, afterRelief - amount(140)) / 100) * 100;
    put(141, due);
    const difference = due - sum([88,125]);
    put(142, Math.max(0, difference), difference < 0);
    put(143, Math.max(0, -difference), difference >= 0);
    const childRefund = Math.min(sum([144,145]), sum([146,147]));
    put(148, childRefund, childRefund === 0);
    put(149, Math.max(0, -difference) + childRefund);
    byId('pit-balance').textContent = difference > 0
      ? 'Do zapłaty: ' + formatMoney(difference, 0) + ' zł'
      : difference < 0 || childRefund ? 'Łączny zwrot: ' + formatMoney(-Math.min(difference, 0) + childRefund, 2) + ' zł'
      : 'Saldo: 0 zł';
    if (difference > 0 && childRefund) {
      byId('pit-balance').textContent += ' · dodatkowy zwrot: ' + formatMoney(childRefund, 2) + ' zł';
    }
  }

  function validIban(value) {
    let iban = value.replace(/\s+/g, '').toUpperCase();
    if (/^\d{26}$/.test(iban)) iban = 'PL' + iban;
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban) || (iban.startsWith('PL') && !/^PL\d{26}$/.test(iban))) return false;
    const ordered = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, letter => String(letter.charCodeAt(0) - 55));
    return [...ordered].reduce((remainder, digit) => (remainder * 10 + Number(digit)) % 97, 0) === 1;
  }

  function validate(focus) {
    const errors = new Map();
    const errorAt = (n, message) => errors.set('pit-' + n, message);
    for (const [id, {input, field}] of controls) {
      if (input.disabled || input.readOnly || field.type === 'check') continue;
      const value = input.value.trim();
      if (!value && (field.required || field.position === 6 || field.position === 8)) {
        errors.set(id, 'Uzupełnij to pole.');
      } else if (!value) {
        continue;
      } else if (isMoney(field) && parseMoney(value, decimals(field)) === null) {
        errors.set(id, decimals(field) ? 'Wpisz kwotę bez znaku i z maksymalnie dwoma miejscami po przecinku.' : 'Wpisz kwotę w pełnych złotych.');
      } else if (field.type === 'taxid' && !/^(?:\d{10}|\d{11})$/.test(value)) {
        errors.set(id, 'Wpisz 10 cyfr NIP albo 11 cyfr PESEL.');
      } else if (field.type === 'krs' && !/^\d{10}$/.test(value)) {
        errors.set(id, 'Wpisz numer KRS składający się z 10 cyfr.');
      } else if (field.type === 'count' && !/^\d{1,3}$/.test(value)) {
        errors.set(id, 'Wpisz nieujemną liczbę załączników.');
      } else if (field.type === 'iban' && !validIban(value)) {
        errors.set(id, 'Sprawdź format i cyfry kontrolne rachunku.');
      } else if (field.type === 'swift' && !/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/i.test(value)) {
        errors.set(id, 'Kod SWIFT (BIC) ma 8 lub 11 znaków.');
      } else if (field.type === 'currency' && !/^[A-Z]{3}$/i.test(value)) {
        errors.set(id, 'Wpisz trzyliterowy kod waluty, np. PLN.');
      } else if (!input.validity.valid) {
        errors.set(id, 'Sprawdź format pola.');
      }
    }
    const office = byId('tax-office').value.trim();
    if (office && matchedOffice && office.toLocaleLowerCase('pl') !== matchedOffice.name.toLocaleLowerCase('pl')) {
      errors.set('tax-office', 'Według zasięgu KAS właściwy jest ' + matchedOffice.name + '.');
    }
    for (const [limit, position] of [
      [amount(87),126], [amount(124),127],
      [amount(87)-amount(126),128], [amount(124)-amount(127),129],
      [sum([87,124])-sum([126,127,128,129]),130], [amount(131),132],
      [sum([134,136]),137], [Math.max(0,sum([134,136])-amount(137)),138], [amount(139),140]
    ]) {
      if (amount(position) > Math.max(0, limit)) errorAt(position, 'Kwota przekracza limit dostępny w tym rozliczeniu.');
    }
    if (amount(50) > 8552800) errorAt(48, 'Suma przychodów zwolnionych podatnika przekracza 85 528 zł.');
    if (amount(51) > 8552800) errorAt(49, 'Suma przychodów zwolnionych małżonka przekracza 85 528 zł.');
    if (amount(50) && ![34,36,38,40].some(n => inputAt(n).checked)) errorAt(34, 'Wskaż przysługującą ulgę podatnika.');
    if (amount(51) && ![35,37,39,41].some(n => inputAt(n).checked)) errorAt(35, 'Wskaż przysługującą ulgę małżonka.');
    if ((amount(128) || amount(129) || amount(137) || amount(138) || amount(146) || amount(147) || inputAt(38).checked ||
        (!inputAt(39).disabled && inputAt(39).checked)) && !(Number(inputAt(155).value) > 0)) {
      errorAt(155, 'Wskaż liczbę załączników PIT/O.');
    }
    if (amount(136) && !inputAt(135).value.trim()) errorAt(135, 'Podaj tytuł doliczenia.');
    if (amount(152) > Math.floor(amount(141) * 3 / 2000) * 10 || amount(152) % 10) {
      errorAt(152, 'Kwota to maksymalnie 1,5% należnego podatku, w pełnych dziesiątkach groszy.');
    }
    if (amount(152) && !inputAt(151).value.trim()) errorAt(151, 'Wpisz numer KRS wybranej organizacji.');
    if (inputAt(151).value.trim() && !inputAt(152).value.trim()) errorAt(152, 'Wpisz kwotę dla wybranej organizacji.');
    if (byId('pit-165a').value.trim() && !byId('pit-162a').checked && (byId('pit-162b').disabled || !byId('pit-162b').checked)) {
      errors.set('pit-162a', 'Wskaż osobę zgłaszającą rachunek.');
    }
    if (byId('pit-165a').value.trim() && inputAt(163).value.trim() && !byId('pit-165b').value.trim()) {
      errors.set('pit-165b', 'Podaj kod SWIFT dla wskazanego rachunku zagranicznego.');
    }

    for (const [id, {input, error}] of controls) {
      const message = errors.get(id);
      error.textContent = message || '';
      error.hidden = !message;
      if (message) input.setAttribute('aria-invalid','true');
      else input.removeAttribute('aria-invalid');
    }
    const result = byId('form-result');
    result.dataset.error = String(errors.size > 0);
    result.textContent = errors.size
      ? 'Sprawdź zaznaczone pola (' + errors.size + ').'
      : 'Wprowadzone dane przeszły kontrole formularza roboczego.';
    if (focus && errors.size) {
      const first = [...controls.entries()].find(([id]) => errors.has(id))?.[1];
      if (first) {
        showStep(first.stepIndex);
        let parent = first.row.parentElement;
        while (parent && parent !== form) {
          if (parent.tagName === 'DETAILS') parent.open = true;
          parent = parent.parentElement;
        }
        first.input.focus();
      }
    }
    return errors.size === 0;
  }

  for (const [index, step] of fullSchema.steps.entries()) {
    const tab = button(stepList, step.title, 'secondary pit-tab', () => showStep(index,true));
    const panel = element('section',panels);
    const heading = element('h3', panel, step.title);
    heading.className = 'pit-step-title';
    heading.tabIndex = -1;
    for (const id of step.groups) renderGroup(panel, fullSchema.sections.find(group => group.id === id), index);
    steps.push({panel, tab, heading});
  }

  byId('pit-previous').onclick = () => showStep(activeStep - 1, true);
  byId('pit-next').onclick = () => showStep(activeStep + 1, true);
  form.onsubmit = event => {
    event.preventDefault();
    reviewed = true;
    refresh();
    validate(true);
  };
  function processChange() {
    refresh();
    if (reviewed) validate(false);
  }
  form.addEventListener('input', processChange);
  form.addEventListener('change', processChange);
  let previousCity = '';
  function updateAddressFields() {
    const region = byId('region').value;
    const municipality = byId('municipality').value;
    const district = matchedCity?.district || matchedOffice?.district;
    const automatic = {
      14: region,
      15: district,
      16: municipality && municipality !== 'other',
      20: matchedCity
    };
    for (const [position, filled] of Object.entries(automatic)) {
      controls.get('pit-' + position).row.hidden = Boolean(filled);
    }
    const summary = byId('residence-summary');
    summary.hidden = !district;
    summary.replaceChildren();
    if (district) {
      element('span', summary, 'Powiat');
      summary.append(': ' + district);
    }
  }

  function copyResidence() {
    const municipality = byId('municipality').value;
    inputAt(14).value = byId('region').value;
    inputAt(15).value = matchedOffice?.district || matchedCity?.district || '';
    inputAt(16).value = municipality === 'other' ? '' : municipality;
    const city = inputAt(20);
    if (matchedCity) city.value = matchedCity.municipality;
    else if (previousCity && city.value === previousCity) city.value = '';
    previousCity = matchedCity?.municipality || '';
    updateAddressFields();
    processChange();
  }
  byId('set-residence-example').addEventListener('click', () => {
    if (!inputAt(13).value) inputAt(13).value = 'Polska';
    copyResidence();
  });
  byId('region').addEventListener('change', copyResidence);
  byId('municipality').addEventListener('change', copyResidence);
  form.addEventListener('pit-source-loaded', processChange);

  setupDemoProfiles(byId('demo-profiles'), profile => {
    const cityName = (profile.gmina || profile.miejscowosc).replace(/^m\.\s*(?:st\.\s*)?/i, '');
    const city = tax.cities.find(entry =>
      (!profile.wojewodztwo || entry.region === profile.wojewodztwo)
      && entry.municipality.toLocaleLowerCase('pl') === cityName.toLocaleLowerCase('pl'));
    setResidence(city?.region || profile.wojewodztwo, city?.municipality || profile.gmina);
    previousCity = matchedCity?.municipality || '';
    const values = {
      1: profile.pesel,
      10: profile.nazwisko,
      11: profile.imie.split(/\s+/)[0],
      12: profile.data_urodzenia,
      13: 'Polska',
      14: city?.region || profile.wojewodztwo,
      15: matchedOffice?.district || matchedCity?.district || '',
      16: city?.municipality || profile.gmina,
      17: profile.ulica,
      18: profile.numer_domu,
      19: profile.numer_lokalu,
      20: city?.municipality || profile.miejscowosc,
      21: profile.kod_pocztowy
    };
    for (const [position, value] of Object.entries(values)) inputAt(position).value = value;
    updateAddressFields();
    processChange();
  }, 'pit', regions);

  byId('pit-export').onclick = () => {
    refresh();
    const entries = Object.fromEntries([...controls.entries()]
      .filter(([, {input}]) => !input.disabled && (input.type === 'checkbox' ? input.checked : input.value.trim()))
      .map(([id, {input, field}]) => [id, {position:field.position, value:input.value}]));
    const json = JSON.stringify({formularz:'PIT-37', wariant:fullSchema.version, rok:fullSchema.year, pola:entries},null,2);
    const url = URL.createObjectURL(new Blob([json],{type:'application/json'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'PIT-37-2025-roboczy.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  };
  showStep(0);
  refresh();
})();
