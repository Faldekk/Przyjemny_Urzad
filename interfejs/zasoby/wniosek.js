'use strict';

function setupApplication(config, selectedDocuments, openHelp) {
  const spec = config.application;
  const t = text => window.prototypeText ? window.prototypeText(text) : text;
  const section = document.getElementById('application');
  const editor = document.getElementById('application-editor');
  const form = document.getElementById('application-form');
  const preview = document.getElementById('application-preview');
  const doc = document.getElementById('application-document');
  const mobilePreview = document.getElementById('mobile-pdf');
  const controls = new Map();
  const groups = [];
  const guided = section.hasAttribute('data-step-by-step');
  let step = 0;
  const previous = document.getElementById('application-previous');
  const stepLabel = document.getElementById('application-step');
  const previewStep = document.getElementById('application-preview-step');
  const fieldSources = {
    pesel: 'tozsamosc',
    citizenship: 'tozsamosc',
    postcode: 'adres',
    medical: 'lekarskie',
    medicalDate: 'lekarskie',
    psychological: 'psychologiczne',
    psychologicalDate: 'psychologiczne'
  };
  const title = document.getElementById('application-preview-title');
  const print = document.getElementById('application-print');
  const download = document.getElementById('application-download');
  const official = document.getElementById('application-official');
  official.href = spec.official;

  function add(parent, tag, text) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    parent.append(node);
    return node;
  }

  function today() {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-CA', {
      year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Europe/Warsaw'
    }).formatToParts(now);
    const date = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return [date.year, date.month, date.day].join('-');
  }

  for (const section of spec.sections) {
    const group = add(form.querySelector('#application-fields'), 'fieldset');
    groups.push(group);
    const legend = add(group, 'legend', section.title);
    legend.tabIndex = -1;
    for (const field of section.fields) {
      const wrapper = add(group, 'div');
      wrapper.className = 'application-field';
      const label = add(wrapper, 'label', field.label);
      const control = add(wrapper, field.options ? 'select' : 'input');
      control.id = 'application-' + field.id;
      label.htmlFor = control.id;
      control.required = Boolean(field.required);
      if (field.options) {
        control.add(new Option('Wybierz', ''));
        for (const value of field.options) control.add(new Option(value, value));
      } else {
        control.type = field.type ?? 'text';
        control.autocomplete = field.autocomplete ?? 'off';
        if (field.pattern) control.pattern = field.pattern;
        if (field.inputmode) control.inputMode = field.inputmode;
        if (control.type === 'date') control.max = today();
        else control.maxLength = field.maxlength ?? 180;
        if (field.id === 'signed') {
          control.readOnly = true;
          control.value = control.max;
          const hint = add(wrapper, 'small', 'Data jest ustalana automatycznie przy tworzeniu PDF-a.');
          hint.id = control.id + '-hint';
          control.setAttribute('aria-describedby', hint.id);
        }
      }
      if (field.hint) {
        const hint = add(wrapper, 'small', field.hint);
        hint.id = control.id + '-hint';
        control.setAttribute('aria-describedby', hint.id);
      }
      controls.set(field.id, control);
      if (guided && fieldSources[field.id]) {
        const help = add(wrapper, 'button', 'Gdzie mogę znaleźć te informacje?');
        help.type = 'button';
        help.className = 'assist';
        help.setAttribute('aria-haspopup', 'dialog');
        help.setAttribute('aria-label', help.textContent + ' ' + field.label);
        help.onclick = () => openHelp(fieldSources[field.id], field.label);
      }
    }
  }

  let pdfUrl;
  let request;
  const status = document.getElementById('application-status');
  const submit = form.querySelector('button[type="submit"]');

  function showStep(index, focus = false) {
    step = index;
    for (const [i, group] of groups.entries()) group.hidden = i !== step;
    stepLabel.textContent = 'Krok ' + (step + 1) + ' z ' + (groups.length + 1);
    previous.hidden = step === 0;
    submit.textContent = step === groups.length - 1 ? 'Dalej do podglądu' : 'Dalej';
    if (focus) {
      stepLabel.scrollIntoView({block: 'center'});
      groups[step].querySelector('legend').focus({preventScroll: true});
    }
  }

  if (guided) {
    previewStep.textContent = 'Krok ' + (groups.length + 1) + ' z ' + (groups.length + 1);
    previous.onclick = () => showStep(step - 1, true);
    showStep(0);
  }

  function showEditor(focus = false) {
    request?.abort();
    doc.removeAttribute('src');
    doc.hidden = false;
    mobilePreview.replaceChildren();
    mobilePreview.hidden = true;
    print.removeAttribute('href');
    download.removeAttribute('href');
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    pdfUrl = undefined;
    editor.hidden = false;
    preview.hidden = true;
    section.setAttribute('aria-labelledby', 'application-title');
    if (focus && guided) showStep(step, true);
    else if (focus) document.getElementById('application-title').focus();
  }

  function validate(currentGroupOnly = false) {
    const date = today();
    for (const [id, control] of controls) {
      if (control.type === 'date') control.max = date;
      if (id === 'signed') control.value = date;
      control.setCustomValidity(control.required && control.value && !control.value.trim() ? t('Uzupełnij to pole.') : '');
    }
    if (spec.identityAlternative) {
      const pesel = controls.get('pesel');
      const birth = controls.get('birth');
      if (!pesel.value.trim() && !birth.value) pesel.setCustomValidity(t('Podaj PESEL albo datę urodzenia.'));
      if (pesel.value.trim() && birth.value) birth.setCustomValidity(t('Datę urodzenia podaj tylko wtedy, gdy nie masz PESEL.'));
    }
    if (!guided) return form.reportValidity();
    const invalid = [...controls.values()].find(control =>
      (!currentGroupOnly || groups[step].contains(control)) && !control.validity.valid);
    if (!invalid) return true;
    showStep(groups.indexOf(invalid.closest('fieldset')));
    invalid.reportValidity();
    return false;
  }

  function invalidate() {
    if (request || !preview.hidden) showEditor();
    status.textContent = '';
  }

  document.getElementById('application-edit').onclick = () => showEditor(true);
  for (const id of ['checklist-options', 'documents']) {
    document.getElementById(id).addEventListener('change', invalidate);
  }
  form.addEventListener('input', invalidate);

  setupDemoProfiles(document.getElementById('demo-profiles'), profile => {
    invalidate();
    let values;
    if (spec.identityAlternative) {
      values = {
        surname: profile.nazwisko,
        surname2: profile.nazwisko2 || '',
        givenNames: profile.imie,
        pesel: profile.pesel,
        birth: profile.pesel ? '' : profile.data_urodzenia,
        birthplace: profile.miejsce_urodzenia,
        citizenship: profile.obywatelstwo,
        postcode: profile.kod_pocztowy,
        city: profile.miejscowosc,
        street: profile.ulica,
        building: profile.numer_domu,
        apartment: profile.numer_lokalu,
        phone: profile.telefon,
        email: profile.email
      };
    } else {
      let building = profile.numer_domu;
      if (profile.numer_lokalu) building += '/' + profile.numer_lokalu;
      values = {
        name: profile.imie + ' ' + profile.nazwisko,
        ownerId: profile.pesel,
        address: [
          [profile.ulica, building].filter(Boolean).join(' '),
          [profile.kod_pocztowy, profile.miejscowosc].filter(Boolean).join(' ')
        ].filter(Boolean).join(', ')
      };
    }
    for (const [id, value] of Object.entries(values)) {
      const control = controls.get(id);
      if (!value) continue;
      control.value = value;
      control.setCustomValidity('');
    }
  }, spec.identityAlternative ? 'driver' : 'vehicle');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (request) return;
    if (guided && step < groups.length - 1) {
      if (validate(true)) showStep(step + 1, true);
      return;
    }
    if (!validate()) return;
    if (location.protocol === 'file:') {
      status.textContent = 'Otwórz formularz przez lokalny serwer aplikacji, aby wygenerować PDF.';
      return;
    }
    const controller = new AbortController();
    request = controller;
    status.textContent = 'Przygotowuję PDF…';
    submit.disabled = true;
    try {
      const mobile = window.matchMedia('(max-width: 720px)').matches;
      const values = {};
      for (const [id, control] of controls) {
        if (id !== 'signed') values[id] = control.value.trim();
      }
      const response = await fetch('/application-pdf', {
        method: 'POST',
        headers: {'Content-Type': 'application/json', 'Accept': mobile ? 'application/json' : 'application/pdf'},
        body: JSON.stringify({
          template: spec.template,
          values,
          documents: selectedDocuments(),
          keepPlates: Boolean(document.getElementById('keep-plates')?.checked)
        }),
        signal: controller.signal
      });
      if (!response.ok) {
        const error = await response.json();
        status.textContent = error.message;
        return;
      }
      let file;
      let pages = [];
      if (mobile) {
        const result = await response.json();
        file = await (await fetch('data:application/pdf;base64,' + result.pdf)).blob();
        pages = result.pages;
      } else {
        file = await response.blob();
      }
      if (controller.signal.aborted) return;
      pdfUrl = URL.createObjectURL(file);
      doc.src = pdfUrl;
      if (mobile) {
        doc.hidden = true;
        mobilePreview.hidden = false;
        if (pages.length) {
          for (const [index, image] of pages.entries()) {
            const page = add(mobilePreview, 'figure');
            page.className = 'mobile-pdf-page';
            const img = add(page, 'img');
            img.alt = t('Strona') + ' ' + (index + 1);
            img.src = 'data:image/png;base64,' + image;
          }
        } else {
          add(mobilePreview, 'p', 'Użyj przycisku „Otwórz PDF do druku”, aby obejrzeć dokument.');
        }
      }
      print.href = pdfUrl;
      download.href = pdfUrl;
      download.download = spec.filename;
      editor.hidden = true;
      preview.hidden = false;
      section.setAttribute('aria-labelledby', title.id);
      status.textContent = '';
      title.focus();
    } catch (error) {
      if (error.name !== 'AbortError') status.textContent = 'Nie udało się przygotować PDF-a. Spróbuj ponownie.';
    } finally {
      request = undefined;
      submit.disabled = false;
    }
  });
}

