export function initHeroVideo() {
  const hero = document.querySelector('[data-hero-video]');
  const video = hero?.querySelector('video');
  if (!video) return;

  const english = document.documentElement.lang === 'en';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'hero-video-toggle';
  hero.append(toggle);

  function sync() {
    toggle.textContent = video.paused ? '▶' : 'Ⅱ';
    const play = english ? 'Play video' : 'Reproducir vídeo';
    const pause = english ? 'Pause video' : 'Pausar vídeo';
    toggle.setAttribute('aria-label', video.paused ? play : pause);
  }
  async function play() {
    if (!video.getAttribute('src')) {
      video.src = innerWidth >= 1280 ? video.dataset.srcHd : video.dataset.srcSd;
    }
    try {
      await video.play();
    } catch {
      sync();
    }
  }
  toggle.addEventListener('click', () => video.paused ? play() : video.pause());
  video.addEventListener('play', sync);
  video.addEventListener('pause', sync);
  sync();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData) play();
}
