const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);

function displayTitle(value) {
  const words = value.trim().split(/\s+/);
  const last = words.pop();
  return escape(words.join(' ')) + ' <em>' + escape(last) + '</em>';
}

export function renderSeries(series, lang) {
  const local = value => value[lang] || value.es || value.en || '';
  const chapters = series.chapters;
  const paragraphs = local(series.intro).split(/\n\s*\n/).filter(Boolean);
  const intro = paragraphs.map((text, i) => {
    const style = i === 0 ? 'ph-lead' : i === paragraphs.length - 1 ? 'ph-sign' : '';
    return '<p class="' + style + '">' + escape(text) + '</p>';
  }).join('');
  const card = c => {
    const photo = c.photos.find(item => item.id === c.coverId) || c.photos[0];
    return '<a class="serie-card" href="#'+escape(c.id)+'">'+
      (photo ? '<img src="'+escape(photo.src)+'" alt="" loading="lazy">' : '')+
      '<p class="serie-card-title">'+escape(local(c.title))+'</p></a>';
  };
  const plate = p => '<figure class="plate reveal" role="button" tabindex="0" data-cat="'+escape(p.id)+'">'+
    '<img src="'+escape(p.src)+'" width="'+Number(p.width)+'" height="'+Number(p.height)+'" alt="'+escape(local(p.alt) || p.title)+'" loading="lazy">'+
    '<figcaption><span class="title">'+escape(p.title)+'</span>'+
    (p.place ? '<span class="meta">'+escape(p.place)+'</span>' : '')+'</figcaption></figure>';
  return '<header class="portfolio-header" id="'+escape(series.id)+'"><div class="portfolio-header-grid"><div class="ph-meta-title"><h1 class="ph-title">'+
    (lang === 'es' ? 'Serie' : 'Series')+': <em>'+escape(local(series.title))+'</em></h1></div><div class="ph-desc">'+intro+'</div></div></header>'+
    '<div class="serie-entrada">'+chapters.map(card).join('')+'</div><div class="filterbar" id="filterbar" role="group" aria-label="'+(lang==='es'?'Capítulos':'Chapters')+'"><button class="on" data-filter="all">'+(lang==='es'?'Todas':'All')+'</button>'+
    chapters.map(c=>'<button data-filter="'+escape(c.id)+'">'+escape(local(c.title))+'</button>').join('')+'</div>'+
    chapters.map(c=>'<section id="'+escape(c.id)+'" aria-labelledby="heading-'+escape(c.id)+'"><div class="group-heading"><h2 id="heading-'+escape(c.id)+'" class="group-title">'+displayTitle(local(c.title))+'</h2></div><div class="exhibit-flow">'+c.photos.map(plate).join('')+'</div></section>').join('');
}
