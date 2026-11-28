'use strict';

(() => {
  const key = 'mobywatel-display';
  const consentKey = 'mobywatel-remote-chat';
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  const root = document.documentElement;

  function read() {
    try { return JSON.parse(localStorage.getItem(key)) || {}; }
    catch { return {}; }
  }

  let current = read();

  function apply() {
    const {theme = 'system', size = 'normal', senior = false} = current;
    root.dataset.theme = theme === 'system' ? (systemTheme.matches ? 'dark' : 'light') : theme;
    root.dataset.textSize = size;
    root.toggleAttribute('data-senior', senior);
  }

  function save(changes) {
    current = {...current, ...changes};
    try { localStorage.setItem(key, JSON.stringify(current)); }
    catch { /* Ustawienia nadal działają w otwartej karcie. */ }
    apply();
  }

  systemTheme.addEventListener('change', apply);
  window.addEventListener('storage', event => {
    if (event.key === key) {
      current = read();
      apply();
    }
  });

  if (document.currentScript?.hasAttribute('data-package')) {
    const url = new URL(location.href);
    if (current.language === 'en' && !url.searchParams.has('lang')) {
      url.searchParams.set('lang', 'en');
      history.replaceState(history.state, '', url);
    }
  }
  apply();

  window.displayPrefs = {
    get: () => ({...current}),
    save,
    remoteAllowed: () => sessionStorage.getItem(consentKey) === 'yes',
    setRemote: allowed => {
      if (allowed) sessionStorage.setItem(consentKey, 'yes');
      else sessionStorage.removeItem(consentKey);
    }
  };
})();
