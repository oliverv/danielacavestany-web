const standalone = matchMedia('(display-mode: standalone)');
const smallScreen = matchMedia('(max-width: 767px)');
const footer = document.querySelector('.foot-right');
if (footer && !standalone.matches && !navigator.standalone) {
  const english = document.documentElement.lang === 'en';
  const button = document.createElement('button');
  button.className = 'foot-link mobile-app';
  button.textContent = 'Mobile App';
  const hint = document.createElement('p');
  hint.className = 'mobile-app-hint';
  hint.hidden = true;
  hint.id = 'mobile-app-help';
  hint.textContent = english ? 'Use Share or the browser menu, then choose Add to Home Screen.' :
    'Abre Compartir o el menú del navegador y elige Añadir a la pantalla de inicio.';
  button.setAttribute('aria-controls', hint.id);
  button.setAttribute('aria-expanded', 'false');
  footer.append(button, hint);
  const sizeChanged = () => {
    button.hidden = !smallScreen.matches;
    if (button.hidden) {
      hint.hidden = true;
      button.setAttribute('aria-expanded', 'false');
    }
  };
  sizeChanged();
  smallScreen.addEventListener('change', sizeChanged);
  let installPrompt;
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
  });
  button.onclick = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      installPrompt = null;
    } else {
      hint.hidden = !hint.hidden;
      button.setAttribute('aria-expanded', String(!hint.hidden));
    }
  };
  window.addEventListener('appinstalled', () => { button.remove(); hint.remove(); });
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/mobile-sw.js').catch(() => {});
