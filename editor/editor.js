const $ = id => document.getElementById(id);
const uid = () => crypto.randomUUID();
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const pair = (es = '') => ({es, en:''});
let catalogue, series, chapterIndex = 0, dirty = false, replaceId = null;
const current = () => series.chapters[chapterIndex];
function status(text) { $('status').textContent = text; }
function changed() { dirty = true; status('Cambios pendientes de guardar'); }
function field(label, key, value, multi=false) {
  const attr = 'data-field="'+key+'"';
  return '<label>'+esc(label)+(multi ? '<textarea '+attr+'>'+esc(value)+'</textarea>' : '<input '+attr+' value="'+esc(value)+'">')+'</label>';
}
function selectSeries(s) {
  if (dirty && !confirm('¿Descartar los cambios sin guardar?')) return false;
  series = structuredClone(s); chapterIndex=0; dirty=false; status(series.revision ? 'Guardado en GitHub' : 'Nuevo borrador'); render(); return true;
}
function renderNav() {
  const list = catalogue.series.slice();
  if (!list.some(s=>s.id===series.id)) list.push(series);
  $('series').innerHTML=list.map(s=>'<button data-series="'+esc(s.id)+'" aria-pressed="'+(s.id===series.id)+'">'+esc(s.title.es || 'Sin título')+'</button>').join('');
}
function render() {
  renderNav();
  $('fields').innerHTML='<div class="fields">'+field('Título de la serie','title.es',series.title.es)+field('Introducción','intro.es',series.intro.es,true)+'</div><details><summary>Versión inglesa</summary><div class="fields">'+field('Series title','title.en',series.title.en)+field('Introduction','intro.en',series.intro.en,true)+'</div></details>';
  renderChapters();
}
function renderChapters() {
  $('chapters').innerHTML='<h3>Capítulos</h3><div class="tabs">'+series.chapters.map((c,i)=>'<button data-chapter="'+i+'" aria-pressed="'+(i===chapterIndex)+'">'+esc(c.title.es || 'Sin título')+' · '+c.photos.length+'</button>').join('')+'</div><div class="fields">'+field('Nombre del capítulo','chapter.es',current().title.es)+field('Nombre en inglés','chapter.en',current().title.en)+'</div>';
  renderPhotos();
}
function renderPhotos() {
  const photos=current().photos;
  $('photos').innerHTML='<div class="heading"><h2>Fotografías</h2><div class="options"><button data-action="library">Elegir del archivo</button><button data-action="upload">Subir foto</button></div></div><input type="file" id="upload" accept="image/jpeg,image/png,image/webp" hidden><div class="grid">'+photos.map((p,i)=>'<article class="card" data-photo="'+esc(p.id)+'"><img loading="lazy" src="'+esc(p.src)+'" alt="'+esc(p.title)+'"><small>'+esc(p.id)+'</small>'+
    field('Título','photo.title',p.title)+field('Lugar','photo.place',p.place)+
    '<div class="options"><button data-action="up" '+(i===0?'disabled':'')+' aria-label="Mover antes">↑</button><button data-action="down" '+(i===photos.length-1?'disabled':'')+' aria-label="Mover después">↓</button><button data-action="replace">Reemplazar</button><button data-action="remove">Retirar</button></div>'+
    '<label>Mover a otro capítulo<select data-move><option value="">Seleccionar…</option>'+series.chapters.map((c,j)=>j===chapterIndex?'':'<option value="'+j+'">'+esc(c.title.es)+'</option>').join('')+'</select></label></article>').join('')+'</div>'+
    (series.removed?.length ? '<details><summary>Fotos retiradas ('+series.removed.length+')</summary>'+series.removed.map((entry,i)=>'<p>'+esc(entry.photo.title)+' <button data-restore="'+i+'">Restaurar</button></p>').join('')+'</details>':'');
}
document.addEventListener('input',e=>{
  const key=e.target.dataset.field;
  if (!key) return;
  const [group, prop]=key.split('.');
  if (group==='chapter') current().title[prop]=e.target.value;
  else if(group==='photo') current().photos.find(p=>p.id===e.target.closest('article').dataset.photo)[prop]=e.target.value;
  else series[group][prop]=e.target.value;
  changed();
});
function mediaTitle(src) {
  for(const s of [series,...catalogue.series]) for(const c of s.chapters) {
    const p=c.photos.find(p=>p.src===src); if(p) return p.title;
  }
  return 'Fotografía';
}
function addMedia(media,title) {
  const previous=current().photos.find(p=>p.id===replaceId);
  if(previous) Object.assign(previous,media,{alt:pair()});
  else current().photos.push({...media,id:uid(),title,place:'',alt:pair()});
  replaceId=null; changed(); renderChapters();
}
function openLibrary(id=null) {
  replaceId=id;
  $('images').innerHTML=catalogue.media.map((m,i)=>'<button data-media="'+i+'"><img loading="lazy" src="'+esc(m.src)+'" alt="">'+esc(mediaTitle(m.src))+'</button>').join('')+'<button data-action="upload">Subir foto</button>';
  $('library').showModal();
}

/** All API calls go through here — adds auth header. */
async function api(url, body, type) {
  const headers = { 'x-editor-auth': '1234' };
  let fetchBody = body;
  if (type === 'application/json') {
    headers['Content-Type'] = 'application/json';
    fetchBody = typeof body === 'string' ? body : JSON.stringify(body);
  }
  // For binary uploads type is passed as content-type directly
  if (body instanceof File || body instanceof Blob) {
    headers['Content-Type'] = type;
    fetchBody = body;
  }
  const r = await fetch(url, { method: 'POST', headers, body: fetchBody });
  const data = await r.json();
  if (!r.ok) throw Error(data.error || 'Error del servidor.');
  return data;
}

/** Read image dimensions from a File before uploading. */
function imageDimensions(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => { URL.revokeObjectURL(url); resolve({ w: img.naturalWidth, h: img.naturalHeight }); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('No se pudo leer la imagen.')); };
    img.src = url;
  });
}

async function save() {
  const invalid = !series.title.es.trim() || series.chapters.some(c=>!c.title.es.trim() || c.photos.some(p=>!p.title.trim()));
  if(invalid) throw Error('Completa el título de la serie, los tres capítulos y cada fotografía.');
  const draft = structuredClone(series);
  status('Guardando en GitHub…');
  const data = await api('/api/save', JSON.stringify(draft), 'application/json');
  const i = catalogue.series.findIndex(s=>s.id===draft.id);
  const saved = {...draft, revision: data.revision};
  if(i<0) catalogue.series.push(saved); else catalogue.series[i]=saved;
  if(series.id===draft.id){
    dirty = JSON.stringify(series) !== JSON.stringify(draft);
    series.revision = data.revision;
    status(dirty ? 'Cambios pendientes de guardar' : '✓ Guardado en GitHub — Vercel desplegará en ~1 min');
    renderNav();
  }
}

document.addEventListener('change',async e=>{
  const el=e.target;
  if(el.matches('[data-move]') && el.value!==''){
    const i=current().photos.findIndex(p=>p.id===el.closest('article').dataset.photo);
    series.chapters[Number(el.value)].photos.push(current().photos.splice(i,1)[0]);changed();renderChapters();
  }
  if(el.id==='upload' && el.files.length) {
    const file=el.files[0];
    try {
      status('Subiendo imagen…');
      const { w, h } = await imageDimensions(file);
      const safe = file.name.replace(/[^a-zA-Z0-9_.-]/g, '_');
      const media = await api(`/api/upload?w=${w}&h=${h}&name=${encodeURIComponent(safe)}`, file, file.type);
      catalogue.media.push(media);
      addMedia(media, file.name.replace(/\.[^.]+$/, ''));
      status('Imagen subida');
    } catch(error) { status(error.message); }
  }
});

document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b) return;
  const {action,chapter,media,restore}=b.dataset;
  const id=b.closest('article')?.dataset.photo;
  const list=current().photos, i=list.findIndex(p=>p.id===id);
  try {
    if(b.id==='create') {
      const blank={id:uid(),revision:0,title:pair(),intro:pair(),featured:[],chapters:[1,2,3].map(n=>({id:'g-'+uid(),title:pair('Capítulo '+n),photos:[]}))};
      if(selectSeries(blank)){changed();$('fields').querySelector('input').focus();}
    } else if(b.dataset.series && b.dataset.series!==series.id) selectSeries(catalogue.series.find(s=>s.id===b.dataset.series));
    else if(chapter!==undefined){chapterIndex=Number(chapter);renderChapters();}
    else if(b.id==='save' || b.id==='preview'){
      b.disabled=true;
      try { await save(); if(b.id==='preview') window.open('/portfolio.html','_blank'); }
      catch(error){ throw error; }
      finally{ b.disabled=false; }
    } else if(b.id==='dismiss') $('library').close();
    else if(action==='library' || action==='replace') openLibrary(id || null);
    else if(media!==undefined){const item=catalogue.media[Number(media)];$('library').close();addMedia(item,mediaTitle(item.src));}
    else if(action==='upload'){if($('library').open)$('library').close();else replaceId=null;$('upload').click();}
    else if(action==='up'||action==='down'){const j=i+(action==='up'?-1:1);[list[i],list[j]]=[list[j],list[i]];changed();renderChapters();}
    else if(action==='remove'){(series.removed??=[]).push({chapter:current().id,index:i,photo:list.splice(i,1)[0]});changed();renderChapters();}
    else if(restore!==undefined){const entry=series.removed.splice(Number(restore),1)[0];series.chapters.find(c=>c.id===entry.chapter).photos.splice(entry.index,0,entry.photo);changed();renderChapters();}
  } catch(error) {status(error.message);}
});

window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});

// Boot — fetch catalogue with auth header
try {
  const r = await fetch('/api/catalogue', { headers: { 'x-editor-auth': '1234' } });
  if (!r.ok) throw new Error('Auth failed');
  catalogue = await r.json();
  selectSeries(catalogue.series[0]);
} catch {
  status('No se pudo abrir el catálogo. Verifica que GITHUB_TOKEN esté configurado en Vercel.');
}
