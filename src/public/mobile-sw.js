// Keep gallery films and photographs on demand. Provide an offline navigation fallback.
self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate') return;
  event.respondWith(fetch(event.request).catch(() => {
    const english = new URL(event.request.url).pathname.includes('-en');
    const text = english ? 'Connect to the internet to view the portfolio.' : 'Conéctate a internet para ver la obra.';
    return new Response('<meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Daniela Cavestany</title><main style="padding:10vw;font:20px Georgia;color:#25251e;background:#f5f3ee"><h1>Daniela Cavestany</h1><p>'+text+'</p></main>', {headers:{'Content-Type':'text/html; charset=utf-8'}});
  }));
});
