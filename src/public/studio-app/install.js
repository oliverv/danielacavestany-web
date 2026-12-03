const standalone = matchMedia('(display-mode: standalone)');
let pendingPrompt;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  pendingPrompt = event;
});
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/admin/studio-sw.js', {scope:'/admin/'}).catch(() => {});
}
const bar = document.querySelector('.studio-install');
if (bar) {
  const button = bar.querySelector('button');
  const help = bar.querySelector('p');
  const sync = () => { bar.hidden = standalone.matches || !!navigator.standalone; };
  standalone.addEventListener('change', sync);
  sync();
  window.addEventListener('appinstalled', () => { pendingPrompt = null; bar.hidden = true; });
  button.addEventListener('click', async () => {
    if (pendingPrompt) {
      const prompt = pendingPrompt;
      pendingPrompt = null;
      try { await prompt.prompt(); return; } catch { /* Show the browser instructions below. */ }
    }
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const safari = /Safari/.test(navigator.userAgent) && !/Chrome|Chromium|Android/.test(navigator.userAgent);
    help.textContent = ios ? 'En Safari, abre Compartir y elige Añadir a la pantalla de inicio.' :
      safari ? 'En Safari para Mac, abre Archivo y elige Añadir al Dock si está disponible.' :
      'En Chrome o Edge, busca el icono de instalación en la barra de direcciones o la opción de instalar esta página como aplicación en el menú del navegador.';
    help.hidden = !help.hidden;
    button.setAttribute('aria-expanded', String(!help.hidden));
  });
}
