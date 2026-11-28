'use strict';

(() => {
  const screens = new Set([
    '/start.html', '/pit.html', '/prawo-jazdy.html', '/rejestracja-auta.html', '/sprawa.html', '/demo.html'
  ]);
  const preview = '/telefon.html';

  function previewUrl(screen, archive = new URL(location.href)) {
    const url = new URL(preview, location.origin);
    url.search = archive.search;
    url.searchParams.set('ekran', screen.pathname + screen.search + screen.hash);
    return url.pathname + url.search;
  }

  const phone = document.querySelector('#app.phone');
  if (!phone) {
    if (window.frameElement?.id === 'mobile-screen') {
      document.documentElement.classList.add('office-embedded');
    }
    if (window.top === window && screens.has(location.pathname)) {
      location.replace(previewUrl(location));
    }
    return;
  }

  let archiveUrl = new URL(location.href);
  if (archiveUrl.pathname === preview) {
    archiveUrl.pathname = '/aplikacja/';
    archiveUrl.searchParams.delete('ekran');
  }

  window.currentOfficePerson = OS.id;
  let frame = null;
  let opener = null;

  function readScreen() {
    const value = new URL(location.href).searchParams.get('ekran');
    try {
      const url = new URL(value || '/start.html', location.origin);
      if (url.origin === location.origin && screens.has(url.pathname)) return url;
    } catch { /* Nieprawidłowy adres otwiera katalog formularzy. */ }
    return new URL('/start.html', location.origin);
  }

  function regularClick(event) {
    return !event.defaultPrevented && event.button === 0 && !event.ctrlKey &&
      !event.metaKey && !event.shiftKey && !event.altKey;
  }

  function closeScreen() {
    if (!frame) return;
    frame.remove();
    frame = null;
    phone.classList.remove('przyjemny-open');
    layout();
    (opener || document.getElementById('homeBtn')).focus({preventScroll:true});
    opener = null;
  }

  function returnToArchive(event) {
    const link = event.target.closest('a[href]');
    if (!regularClick(event) || !link || link.origin !== location.origin ||
        !['/aplikacja', '/aplikacja/'].includes(link.pathname)) return;
    event.preventDefault();
    history.replaceState(null, '', archiveUrl);
    closeScreen();
  }

  function openScreen(url) {
    if (frame) {
      if (frame.contentWindow.location.href !== url.href) frame.src = url.href;
      return;
    }

    const screen = document.createElement('iframe');
    screen.id = 'mobile-screen';
    screen.title = 'Przyjemny Urząd – formularze';
    screen.src = url.href;
    frame = screen;

    function sync() {
      if (frame !== screen) return;
      const current = screen.contentWindow.location;
      if (current.origin === location.origin && screens.has(current.pathname)) {
        const next = previewUrl(current, archiveUrl);
        if (next !== location.pathname + location.search) history.replaceState(null, '', next);
      }
    }

    screen.addEventListener('load', () => {
      if (frame !== screen || !screen.contentDocument) return;
      sync();
      screen.contentWindow.addEventListener('hashchange', sync);
      screen.contentDocument.addEventListener('click', returnToArchive);
    });
    phone.classList.add('przyjemny-open');
    phone.append(screen);
    screen.focus();
  }

  phone.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!regularClick(event) || !link || link.origin !== location.origin || !screens.has(link.pathname)) return;
    if (link.target && link.target !== '_self') return;
    event.preventDefault();
    if (!frame) archiveUrl = new URL(location.href);
    opener = link;
    const screen = new URL(link.href);
    history.pushState(null, '', previewUrl(screen, archiveUrl));
    openScreen(screen);
  });

  window.addEventListener('popstate', () => {
    if (location.pathname === preview) openScreen(readScreen());
    else closeScreen();
  });

  phone.addEventListener('office-close-form', () => {
    if (!frame) return;
    history.replaceState(null, '', archiveUrl);
    closeScreen();
  });

  new ResizeObserver(layout).observe(phone);
  if (location.pathname === preview) openScreen(readScreen());
})();

