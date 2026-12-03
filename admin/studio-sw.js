// Private pages always come from the server so authentication and edits stay current.
self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate') return;
  event.respondWith(fetch(event.request).catch(() => new Response(
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Daniela Studio</title><main style="margin:12vw;font:20px Georgia"><h1>Daniela Studio</h1><p>Conéctate a internet para acceder al estudio.</p><a href="/admin/">Volver a intentar</a></main>',
    {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}
  )));
});
