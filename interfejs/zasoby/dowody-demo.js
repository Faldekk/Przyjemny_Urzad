'use strict';

function setupDemoProfiles(container, fillForm) {
  container.innerHTML = '<button type="button" class="primary">Uzupełnij swoimi danymi</button><p class="meta" role="status"></p>';
  const button = container.querySelector('button');
  const status = container.querySelector('[role="status"]');
  button.onclick = async () => {
    button.disabled = true;
    try {
      const person = window.parent.document.querySelector('#app') && window.parent.currentOfficePerson
        || localStorage.getItem('mobOsoba') || 'marta';
      const response = await fetch('/profil-formularza?osoba=' + encodeURIComponent(person));
      if (!response.ok) throw Error();
      const profile = await response.json();
      fillForm(profile);
      status.textContent = 'Wstawiono dane z profilu: ' + profile.imie + ' ' + profile.nazwisko + '.';
    } catch {
      status.textContent = 'Nie udało się odczytać profilu. Spróbuj ponownie.';
    } finally {
      button.disabled = false;
    }
  };
}
