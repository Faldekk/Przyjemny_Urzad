'use strict';

(() => {
  const english = document.documentElement.lang === 'en';
  const letterText = (pl, en) => english ? en : pl;

  function letterDate(value) {
    return value.split('-').reverse().join('.');
  }

  async function readLetterData(params = {}) {
    const query = new URLSearchParams({osoba: OS.id, ...params});
    const response = await fetch('/pomoc-pismo?' + query);
    if (!response.ok) throw Error();
    return response.json();
  }

  function drivingApplication(text) {
    const words = norm(text).replace(/\s+/g, ' ');
    return /\bwniosek\b/.test(words) && /prawo jazdy/.test(words)
      && /wypelnia urzad|zaznaczyc wlasciwe kwadraty/.test(words)
      && /ubiegam sie o|wydany dokument/.test(words);
  }

  function scanEntry(list) {
    const box = el(`
      <details class="letter-tools">
        <summary>Zeskanuj pismo</summary>
        <label>Zdjęcie lub PDF (do 12 MB)<input type="file" accept="image/*,application/pdf"></label>
        <p role="status"></p>
        <form hidden>
          <label>Nadawca<input name="sender"></label>
          <label>Termin z pisma, jeśli podano<input name="deadline" type="date"></label>
          <label>Sprawdź odczytaną treść<textarea name="body" rows="6" required></textarea></label>
          <button class="btn primary">Zatwierdź i podsumuj</button>
        </form>
      </details>
    `);
    list.prepend(box);
    const input = box.querySelector('input');
    const status = box.querySelector('[role=status]');
    const form = box.querySelector('form');
    input.onchange = async () => {
      form.hidden = true;
      const file = input.files[0];
      if (!file) return;
      if (file.size > 12_000_000) {
        status.textContent = 'Wybierz plik do 12 MB.';
        return;
      }
      input.disabled = true;
      status.textContent = 'Odczytuję pismo…';
      try {
        const response = await fetch('/skan-pisma', {method:'POST', body:file});
        const result = await response.json();
        if (!response.ok) throw Error(result.message);
        form.elements.body.value = result.text;
        const lines = result.text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
        const application = drivingApplication(result.text);
        form.elements.sender.value = application ? '' : lines.slice(0, 12).find(line =>
          /^(?:urząd|starostwo|prezydent miasta|zakład ubezpieczeń|ministerstwo)\s+\S/i.test(line)) || '';
        const date = result.text.match(/(?:termin|do dnia|odpowiedź do)[^\n\d]{0,30}(\d{2})[.-](\d{2})[.-](\d{4})/i);
        form.elements.deadline.value = !application && date ? [date[3],date[2],date[1]].join('-') : '';
        form.oninput = updateType;
        function updateType() {
          const isForm = drivingApplication(form.elements.body.value);
          for (const field of ['sender', 'deadline']) form.elements[field].closest('label').hidden = isForm;
          status.textContent = isForm ? 'Rozpoznano wniosek dotyczący prawa jazdy. Sprawdź odczytaną treść.'
            : 'Sprawdź tekst. Uzupełnij nadawcę i termin, jeśli podano je w piśmie.';
        }
        updateType();
        form.hidden = false;
      } catch (error) {
        status.textContent = error.message || 'Odczyt nie powiódł się.';
      } finally {
        input.disabled = false;
      }
    };
    form.onsubmit = event => {
      event.preventDefault();
      const text = form.elements.body.value.trim();
      if (drivingApplication(text)) {
        return S.letter(null, {
          title: 'Wniosek dotyczący prawa jazdy', text,
          summary: 'Ten formularz obejmuje kilka spraw, m.in. wydanie prawa jazdy, wydanie wtórnika i zmianę danych. Wybierz wariant odpowiadający Twojej sprawie.',
          note: 'Przy pierwszym prawie jazdy druk wskazuje części C, F i G po podaniu danych osobowych. Przy wtórniku lub zmianie danych wskazuje E, F i G. Część oznaczoną „Wypełnia urząd” zostaw urzędowi.',
          formUrl: '/prawo-jazdy.html'
        });
      }
      const sentences = text.split(/(?<=[.!?])\s+|\n+/).map(x=>x.trim()).filter(Boolean);
      if (!sentences.length) return;
      const relevant = sentences.filter(x=>/wzywa|prosi|należy|przyzn|decyzj|termin|zobowiąz|informuj|wnosimy/i.test(x));
      const summary = (relevant.length ? relevant : sentences).slice(0,3).join(' ');
      S.letter(null, {title:'Zeskanowane pismo', sender:form.elements.sender.value, text, summary,
        deadline:form.elements.deadline.value, note:'Sprawdź wymagania i sposób odpowiedzi w treści pisma.',
        draft:'Szanowni Państwo,\n\nw odpowiedzi na pismo [sygnatura] przekazuję następujące informacje: [uzupełnij wyjaśnienia dotyczące sprawy].\n\n[Imię i nazwisko]'});
    };
  }

  function letterActions(panel, letter) {
    const actions = el('<div class="letter-tools"></div>');
    panel.querySelector('.body').append(actions);
    if ('speechSynthesis' in window) {
      for (const [label, text] of [['Odsłuchaj podsumowanie',letter.summary],['Przeczytaj całe pismo',letter.text],['Zatrzymaj odczyt','']]) {
        const button = document.createElement('button');
        button.className = 'btn ghost';
        button.textContent = label;
        button.onclick = () => {
          speechSynthesis.cancel();
          if (text) {
            const speech = new SpeechSynthesisUtterance(text);
            speech.lang = 'pl-PL';
            speechSynthesis.speak(speech);
          }
        };
        actions.append(button);
      }
    }
    if (!letter.deadline) return;
    actions.append(reminderOptions(letter.deadline));
  }

  function reminderOptions(deadline) {
    const box = el(`
      <details>
        <summary>Przypomnij mi</summary>
        <label>Kiedy?
          <select>
            <option value="1">Dzień przed terminem</option>
            <option value="2">Dwa dni przed terminem</option>
            <option value="0">W dniu terminu</option>
          </select>
        </label>
        <button type="button" class="btn ghost">Dodaj do kalendarza</button>
        <p role="status"></p>
      </details>
    `);
    const daysBefore = box.querySelector('select');
    const status = box.querySelector('[role=status]');
    box.querySelector('button').onclick = () => {
      const date = new Date(deadline + 'T09:00:00');
      date.setDate(date.getDate() - Number(daysBefore.value));
      downloadReminder(date);
      status.textContent = 'Otwórz plik w kalendarzu i zatwierdź wydarzenie.'
        + (date < new Date() ? ' Wybrana data już minęła.' : '');
    };
    return box;
  }

  function downloadReminder(date) {
    const stamp = time => time.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Przyjemny Urzad//PL',
      'BEGIN:VEVENT',
      'UID:' + crypto.randomUUID() + '@przyjemny-urzad',
      'DTSTAMP:' + stamp(new Date()),
      'DTSTART:' + stamp(date),
      'SUMMARY:Sprawdź termin pisma',
      'BEGIN:VALARM',
      'TRIGGER:PT0M',
      'ACTION:DISPLAY',
      'DESCRIPTION:Sprawdź termin pisma',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
      ''
    ];
    const file = new Blob([lines.join('\r\n')], {type: 'text/calendar;charset=utf-8'});
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'przypomnienie.ics';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }

  async function showInbox() {
    inflight++;
    try {
      const letters = await readLetterData({lista: '1'});
      if (!letters.length) {
        await say(letterText('Skrzynka jest pusta.', 'Your inbox is empty.'));
        return;
      }
      const title = letterText('Pisma w skrzynce', 'Letters in your inbox');
      const list = await card('<div class="ui list zip-inbox">' + hd('mail', title) + '</div>');
      scanEntry(list);
      for (const letter of letters) {
        const row = el('<button type="button" class="it"><span class="x"><b></b><small></small></span><span class="go">' +
          letterText('Otwórz', 'Open') + '</span></button>');
        row.querySelector('b').textContent = letter.title;
        row.querySelector('small').textContent = letter.sender + ' · ' + letterDate(letter.received);
        row.onclick = () => act(() => S.letter(letter.id));
        list.append(row);
      }
      end();
    } catch {
      await say(letterText('Nie udało się otworzyć skrzynki. Spróbuj ponownie.', 'Could not open the inbox. Try again.'));
    } finally {
      settle();
    }
  }

  document.getElementById('mailBtn').onclick = () => {
    closeHist();
    scriptStartTopic(letterText('Pokaż moje pisma', 'Show my letters'), showInbox);
  };

  S.letter = async (id, scan) => {
    inflight++;
    try {
      const letter = scan || await readLetterData(id ? {id} : {});
      const heading = letterText('Pomoc Przyjemnego Urzędu', 'Przyjemny Urząd assistance');
      const panel = await card('<div class="ui zip-letter">' + hd('mail', heading) +
        '<div class="body"><p data-letter-title></p><div data-letter-help></div><details>' +
        '<summary>' + letterText('Pokaż treść pisma', 'Show letter') + '</summary><p data-letter-text></p>' +
        '</details></div>' + srcH(scan ? 'Twój plik' : letterText('Skrzynka demonstracyjna z paczki', 'Demo inbox from the package')) + '</div>');
      panel.querySelector('[data-letter-title]').textContent = letter.title;
      panel.querySelector('[data-letter-text]').textContent = letter.text;
      const timing = [
        letter.sender ? '**' + letterText('Nadawca', 'Sender') + '** · ' + letter.sender : '',
        letter.received ? '**' + letterText('Doręczono', 'Received') + '** · ' + letterDate(letter.received) : ''
      ];
      if (letter.deadline) timing.push('**' + letterText('Termin z pisma', 'Deadline stated in the letter') + '** · ' + letterDate(letter.deadline));
      const markdown = [
        '### ' + letterText('W skrócie', 'Summary'),
        letter.summary,
        timing.join('  \n')
      ];
      if (letter.steps) {
        markdown.push('### ' + letterText('Jak odpowiedzieć', 'How to reply'));
        markdown.push(letter.steps.map((text, index) => (index + 1) + '. ' + text).join('\n'));
      }
      if (letter.note) markdown.push(letter.note);
      else if (!letter.steps) {
        markdown.push(letterText('W przytoczonej treści nadawca nie prosi o odpowiedź.', 'The letter excerpt does not request a reply.'));
      }
      answerMarkdown.show(panel.querySelector('[data-letter-help]'), markdown.join('\n\n'));

      if (letter.formUrl) {
        const link = document.createElement('a');
        link.href = letter.formUrl;
        link.textContent = 'Wypełnij wniosek o prawo jazdy';
        panel.querySelector('[data-letter-help]').append(link);
      }
      letterActions(panel, letter);
      if (letter.draft) {
        const details = el('<details class="zip-letter-draft"><summary>' +
          letterText('Przygotuj szkic odpowiedzi', 'Prepare a draft reply') +
          '</summary><label>' + letterText('Szkic do edycji', 'Editable draft') +
          '<textarea rows="8" spellcheck="true"></textarea></label><button type="button" class="btn ghost">' +
          letterText('Kopiuj szkic', 'Copy draft') + '</button><span role="status"></span></details>');
        const draft = details.querySelector('textarea');
        const status = details.querySelector('[role="status"]');
        draft.value = letter.draft;
        details.querySelector('button').onclick = async () => {
          try {
            await navigator.clipboard.writeText(draft.value);
            status.textContent = letterText('Szkic skopiowany.', 'Draft copied.');
          } catch {
            draft.focus();
            draft.select();
            status.textContent = letterText('Tekst zaznaczony. Możesz go skopiować.', 'Text selected. You can copy it.');
          }
        };
        panel.querySelector('.body').append(details);
      }
      end();
    } catch {
      await say(letterText('Nie udało się odczytać pisma. Otwórz je ponownie z powiadomień.', 'Could not read the letter. Open it again from notifications.'));
    } finally {
      settle();
    }
  };
  S.inbox = showInbox;
})();
