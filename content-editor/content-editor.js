const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[character]);
const schemas = {
  home: [
    ['Portada', [['heroTagline','Línea de presentación'],['heroCue','Enlace sobre el vídeo'],['eyebrow','Categoría'],['headlineOne','Titular · línea 1'],['headlineTwo','Titular · línea 2']]],
    ['Introducción', [['introOne','Texto breve',true],['introTwo','Presentación personal',true],['portfolioCta','Enlace a la serie']]],
    ['Obra seleccionada', [['seriesTitle','Título de serie'],['seriesAccent','Palabra en cursiva'],['selectedWork','Etiqueta'],['workCta','Enlace a la obra']]],
    ['Historia y contacto', [['quote','Cita',true],['storyCta','Enlace a la historia'],['thresholdTitle','Título de imagen'],['contactLabel','Etiqueta contacto'],['contactCta','Llamada a contacto'],['contactMeta','Información de contacto']]]
  ],
  contact: [
    ['Contacto', [['heading','Encabezado'],['privateSales','Adquisición y proyectos',true],['collaborations','Colaboraciones',true],['invitation','Invitación a escribir',true]]]
  ],
  about: [
    ['Presentación', [['role','Profesión'],['introOne','Párrafo 1',true],['introTwo','Párrafo 2',true],['introThree','Párrafo 3',true]]],
    ['Biografía', [['biographyLabel','Etiqueta'],['biographyTitle','Título'],['biographyAccent','Palabra en cursiva'],['storyOne','Historia · párrafo 1',true],['storyTwo','Historia · párrafo 2',true],['storyThree','Historia · párrafo 3',true],['storyFour','Historia · párrafo 4',true],['storyFive','Historia · párrafo 5',true]]],
    ['Manifiesto y datos', [['manifestoLabel','Etiqueta del manifiesto'],['manifestoText','Manifiesto',true],['trainingLabel','Etiqueta formación'],['trainingOne','Formación · línea 1'],['trainingTwo','Formación · línea 2'],['baseLabel','Etiqueta base'],['baseValue','Base'],['languagesLabel','Etiqueta idiomas'],['languagesValue','Idiomas']]]
  ]
};
let content, page = location.hash === '#contact' ? 'contact' : 'home', language = 'es', dirty = false;
function status(message) { $('status').textContent = message; }
function render() {
  const values = content[page][language];
  $('fields').innerHTML = schemas[page].map(([title, fields]) => `<div class="field-group"><h2>${esc(title)}</h2><div class="field-grid">${fields.map(([key,label,multi]) => `<label class="${multi?'wide':''}">${esc(label)}${multi?`<textarea data-key="${key}">${esc(values[key])}</textarea>`:`<input data-key="${key}" value="${esc(values[key])}">`}</label>`).join('')}</div></div>`).join('');
  document.querySelectorAll('[data-page]').forEach(button => button.setAttribute('aria-pressed', button.dataset.page === page));
  document.querySelectorAll('[data-language]').forEach(button => button.setAttribute('aria-pressed', button.dataset.language === language));
  $('language-note').textContent = language === 'es' ? 'Editando la versión en español. La versión inglesa se guarda por separado.' : 'Editing the English version. Spanish content is kept separately.';
  $('preview').href = page === 'home' ? (language === 'es' ? '/' : '/index-en.html') : '/' + (page === 'contact' ? 'contacto' : 'sobre-mi') + (language === 'es' ? '' : '-en') + '.html';
}
document.addEventListener('click', event => {
  const button = event.target.closest('button'); if (!button) return;
  if (button.dataset.page) { page = button.dataset.page; render(); }
  if (button.dataset.language) { language = button.dataset.language; render(); }
});
document.addEventListener('input', event => {
  if (!event.target.dataset.key) return;
  content[page][language][event.target.dataset.key] = event.target.value;
  dirty = true; status('Cambios pendientes de guardar');
});
$('save').addEventListener('click', async () => {
  const button = $('save'); button.disabled = true; status('Guardando en GitHub…');
  try {
    const response = await fetch('/api/save-pages', { method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(content) });
    const data = await response.json(); if (!response.ok) throw new Error(data.error || 'No se pudo guardar.');
    content._rev = data.revision; dirty = false; status('✓ Guardado. Vercel publicará los cambios en ~1 min.');
  } catch (error) { status(error.message); } finally { button.disabled = false; }
});
window.addEventListener('beforeunload', event => { if (dirty) { event.preventDefault(); event.returnValue = ''; } });
try {
  const response = await fetch('/api/pages');
  if (response.status === 401) location.href = '/admin/login.html';
  const data = await response.json(); if (!response.ok) throw new Error(data.error || 'No se pudo cargar el contenido.');
  content = data; render(); status('Contenido actualizado');
} catch (error) { status(error.message); }
