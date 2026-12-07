// Plantillas de cada tipo de página.
import { marked } from 'marked';
import { esc } from './layout.mjs';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const mesAno = (f) => {
  const [y, m] = String(f).split('-');
  return m ? `${MESES[Number(m) - 1]} de ${y}` : y;
};
const TIPOS = { presentacion: 'Presentación', firma: 'Firma de libros', entrevista: 'Entrevista' };
const tipo = (t) => TIPOS[t] || 'Prensa';
const inline = (s) => marked.parseInline(s || '');
const primerParrafo = (texto) => inline((texto || '').trim().split(/\n\s*\n/)[0]);

// ---------- piezas ----------
// Libros de la misma serie (campo «serie» + «numero» en content/libros)
const deLaSerie = (libros, l) => (l.serie ? libros.filter((x) => x.serie === l.serie).sort((a, b) => (a.numero ?? 0) - (b.numero ?? 0)) : []);
function cajaSerie(libros, l) {
  const serie = deLaSerie(libros, l);
  if (serie.length < 2) return '';
  return `<aside class="saga" aria-label="Serie ${esc(l.serie)}">
    <p class="eyebrow">Serie ${esc(l.serie)}</p>
    ${l.aviso ? `<p class="saga-note">${esc(l.aviso)}</p>` : ''}
    <ol class="saga-list">${serie.map((x) => `<li${x.slug === l.slug ? ' aria-current="true"' : ''}>
      <a href="${x.url}">${portada(x)}<span><small>Libro ${x.numero}</small><b>${esc(x.titulo)}</b><span>${x.slug === l.slug ? 'Estás aquí' : x.numero < l.numero ? 'Léelo primero' : 'La historia continúa'}</span></span></a>
    </li>`).join('')}</ol>
  </aside>`;
}
function portada(l, { eager = false, sizes = '' } = {}) {
  return `<img class="cover" src="${l.portadaUrl}" alt="Portada de ${esc(l.titulo)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"${sizes}>`;
}

function estanteria(libros) {
  return `<ul class="shelf-grid">
    ${libros.map((l) => `<li class="shelf-item">
      <a href="${l.url}">
        <span class="cover-frame">${portada(l)}</span>
        <span class="shelf-meta">${esc(l.publico)} · ${l.fecha.slice(0, 4)}</span>
        <span class="shelf-title">${esc(l.titulo)}</span>
      </a>
    </li>`).join('')}
  </ul>`;
}

function tarjetaPrensa(e, { conLibro = true } = {}) {
  const foto = e.fotosUrl[0] || (e.youtube ? `https://i.ytimg.com/vi/${e.youtube.id}/hqdefault.jpg` : null);
  const donde = e.lugar || e.medio || '';
  return `<li class="press-card" data-libro="${e.libro || ''}">
    <a href="${e.url}">
      <span class="press-thumb${foto ? '' : ' press-thumb--empty'}">
        ${foto ? `<img src="${foto}" alt="" loading="lazy" decoding="async">` : `<span>${esc(tipo(e.tipo))}</span>`}
        ${e.youtube ? '<span class="play-badge" aria-hidden="true"></span>' : ''}
      </span>
      <span class="press-body">
        <span class="eyebrow">${tipo(e.tipo)} · ${mesAno(e.fecha)}</span>
        <span class="press-title">${esc(e.titulo)}</span>
        ${donde ? `<span class="press-where">${esc(donde)}</span>` : ''}
        ${conLibro && e.libroRef ? `<span class="press-book">${esc(e.libroRef.titulo)}</span>` : ''}
      </span>
    </a>
  </li>`;
}

function seccion(titulo, contenido, { id = '', mas = '', clase = '' } = {}) {
  return `<section class="section ${clase}"${id ? ` id="${id}"` : ''}>
    <div class="wrap">
      <div class="section-head">
        <h2>${titulo}</h2>
        ${mas}
      </div>
      ${contenido}
    </div>
  </section>`;
}

const personaLD = (sitio) => ({
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: sitio.nombre,
  url: sitio.url,
  jobTitle: 'Escritor',
  birthPlace: 'Logroño',
  sameAs: sitio.redes.map((r) => r.url),
});

// ---------- páginas ----------
export function inicio({ sitio, libros, prensa, sobreMi }) {
  const d = libros.find((l) => l.destacado) || libros[0];
  const P = sitio.portada || {};
  const tiendas = d.comprar || [];
  const anterior = d.serie ? deLaSerie(libros, d).filter((x) => (x.numero ?? 0) < (d.numero ?? 0)).pop() : null;
  // Ciudades donde se ha presentado la novedad (de las entradas de prensa)
  const ciudades = [...new Set(prensa
    .filter((e) => e.libro === d.slug && (e.tipo === 'presentacion' || e.tipo === 'firma') && e.lugar)
    .map((e) => e.lugar.split(',').pop().trim()))].slice(0, 4);
  const medios = [...new Set(prensa.filter((e) => e.medio).map((e) => e.medio))];
  const destacada = prensa.find((e) => e.fotosUrl.length) || prensa[0];
  const resto = prensa.filter((e) => e !== destacada).slice(0, 4);
  const dia = (f) => Number(String(f).split('-')[2]) || '';
  const mesCorto = (f) => { const [y, m] = String(f).split('-'); return m ? `${MESES[Number(m) - 1].slice(0, 3)} ${y.slice(2)}` : y; };
  const grupos = ['Adultos', 'Juvenil', 'Infantil']
    .map((k) => ({ k, ls: libros.filter((l) => l.publico === k), t: (P.lectores || {})[k] || {} }))
    .filter((g) => g.ls.length);
  const creds = [{ titulo: `${libros.length} libros`, texto: 'novela adulta, juvenil e infantil' }, ...(P.credenciales || [])];
  const enc = P.encuentros || {};

  const body = `
  <section class="h-hero">
    <div class="wrap h-hero-grid">
      <div class="h-hero-text">
        <p class="h-badge"><b>Novedad</b> ${esc(d.editorial)} · ${d.fecha.slice(0, 4)}</p>
        <h1 class="h-title">${esc(d.titulo)}</h1>
        <p class="h-lema">${esc(d.lema)}</p>
        <div class="h-syn">${primerParrafo(d.texto)}</div>
        <dl class="h-facts">
          ${d.genero ? `<div><dt>Género</dt><dd>${esc(d.genero)}</dd></div>` : ''}
          <div><dt>Editorial</dt><dd>${esc(d.editorial)}</dd></div>
          ${d.isbn ? `<div><dt>ISBN</dt><dd>${esc(d.isbn)}</dd></div>` : ''}
        </dl>
        <div class="actions">
          <a class="btn" href="${d.url}#comprar">Comprar ${esc(d.titulo)} →</a>
          <a class="btn btn--ghost" href="${d.url}">Leer la sinopsis</a>
        </div>
        ${anterior ? `<a class="h-prev" href="${anterior.url}">${portada(anterior)}<span><small>${esc(d.aviso || `Antes, lee ${anterior.titulo}`)}</small><b>Empieza por ${esc(anterior.titulo)}, el libro ${anterior.numero}</b></span><i aria-hidden="true">→</i></a>` : ''}
        ${tiendas.length ? `<p class="h-shops"><span>En</span>${tiendas.slice(0, 3).map((c) => `<a href="${c.url}" target="_blank" rel="noopener">${esc(c.tienda)}</a>`).join('')}${tiendas.length > 3 ? `<a href="${d.url}#comprar">+${tiendas.length - 3}</a>` : ''}</p>` : ''}
      </div>
      <div class="h-stage">
        <a class="h-book" href="${d.url}" aria-label="${esc(d.titulo)}">${portada(d, { eager: true })}</a>
        ${ciudades.length > 1 ? `<p class="h-sticker"><span>Presentada en</span>${ciudades.map(esc).join('<br>')}</p>`
          : d.serie && d.numero ? `<p class="h-sticker h-sticker--serie"><span>Libro ${d.numero} de la serie</span>${esc(d.serie).replace(' y ', '<br>y ')}</p>` : ''}
      </div>
    </div>
  </section>

  <section class="h-trust" aria-label="Trayectoria">
    <div class="wrap h-trust-grid">
      ${creds.map((c) => `<div><b>${esc(c.titulo)}</b><span>${esc(c.texto)}</span></div>`).join('')}
    </div>
  </section>

  <section class="section">
    <div class="wrap">
      <div class="h-head">
        <div><p class="eyebrow">Los libros</p><h2>¿Para quién buscas un libro?</h2></div>
        <a class="link-arrow" href="/libros/">Ver todos los libros</a>
      </div>
      <div class="h-readers">
        ${grupos.map((g) => `<article class="h-rd h-rd--${g.k.toLowerCase()}">
          <p class="h-rd-top"><span class="h-chip">${esc(g.k)}</span>${g.t.sello ? `<span class="h-seal">★ ${esc(g.t.sello)}</span>` : ''}</p>
          ${g.t.titulo ? `<h3>${esc(g.t.titulo)}</h3>` : ''}
          ${g.t.texto ? `<p>${esc(g.t.texto)}</p>` : ''}
          <ul class="h-covers">${g.ls.map((l) => `<li><a href="${l.url}">${portada(l)}<b>${esc(l.titulo)}</b><small>${l.fecha.slice(0, 4)}</small></a></li>`).join('')}</ul>
        </article>`).join('')}
      </div>
      ${medios.length ? `<div class="h-media"><p class="eyebrow">Ha hablado de sus libros en</p><ul>${medios.map((m) => `<li>${esc(m)}</li>`).join('')}</ul></div>` : ''}
    </div>
  </section>

  <section class="section h-agenda-sec">
    <div class="wrap">
      <div class="h-head">
        <div><p class="eyebrow">Agenda y prensa</p><h2>Dónde ha estado Jorge</h2></div>
        <a class="link-arrow" href="/prensa/">Todas las apariciones</a>
      </div>
      <div class="h-agenda">
        <a class="h-feat" href="${destacada.url}">
          ${destacada.fotosUrl[0] ? `<img src="${destacada.fotosUrl[0]}" alt="" loading="lazy" decoding="async">` : ''}
          <span class="h-feat-ov"><span class="eyebrow">${tipo(destacada.tipo)} · ${mesAno(destacada.fecha)}</span><b>${esc(destacada.titulo)}</b><span>${esc(destacada.lugar || destacada.medio || '')}</span></span>
        </a>
        <ul class="h-events">
          ${resto.map((e) => `<li><a href="${e.url}">
            <span class="h-date"><b>${dia(e.fecha)}</b><span>${mesCorto(e.fecha)}</span></span>
            <span><span class="eyebrow">${tipo(e.tipo)}</span><b>${esc(e.titulo)}</b><span class="h-where">${esc(e.lugar || e.medio || '')}</span></span>
          </a></li>`).join('')}
        </ul>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="wrap h-author">
      <figure class="h-author-ph"><img src="${sitio.fotoAutorUrl}" alt="Jorge de Leonardo" loading="lazy" decoding="async"></figure>
      <div>
        <p class="eyebrow">Sobre Jorge</p>
        <blockquote class="h-quote">${esc(sitio.cita)}.</blockquote>
        <p class="lead">${esc(sobreMi.bio_corta)}</p>
        ${(P.hitos || []).length ? `<ol class="h-tl">${P.hitos.map((h) => `<li><b>${esc(h.ano)}</b><span>${esc(h.texto)}</span></li>`).join('')}</ol>` : ''}
        <a class="btn btn--ghost" href="/sobre-mi/">Conoce a Jorge →</a>
      </div>
    </div>
  </section>

  <section class="h-schools-sec">
    <div class="wrap">
      <div class="h-schools">
        <div>
          <p class="eyebrow">Colegios, bibliotecas y librerías</p>
          <h2>¿Un encuentro con el autor?</h2>
          ${enc.texto ? `<p>${esc(enc.texto)}</p>` : ''}
          <a class="btn btn--light" href="/contacto/">Proponer una fecha →</a>
        </div>
        ${(enc.formatos || []).length ? `<ol class="h-fmts">${enc.formatos.map((f) => `<li><b>${esc(f.titulo)}</b><span>${esc(f.texto)}</span></li>`).join('')}</ol>` : ''}
      </div>
    </div>
  </section>`;

  return {
    title: '',
    body,
    image: d.portadaUrl,
    jsonld: personaLD(sitio),
  };
}

function ctaContacto() {
  return `<section class="cta">
    <div class="wrap cta-inner">
      <div>
        <h2>¿Un encuentro en tu colegio, biblioteca o librería?</h2>
        <p>Presentaciones, firmas y encuentros con lectores para hablar de sus libros y del placer de leer.</p>
      </div>
      <a class="btn btn--light" href="/contacto/">Contactar</a>
    </div>
  </section>`;
}

export function libros({ libros }) {
  const grupos = [
    ['Adultos', 'Para adultos'],
    ['Juvenil', 'Juvenil'],
    ['Infantil', 'Infantil'],
  ];
  const body = `
  <header class="page-head">
    <div class="wrap">
      <p class="eyebrow">Obra</p>
      <h1>Libros</h1>
      <p class="lead">Del misterio infantil de Jota al <em>thriller</em> histórico: historias para lectores de todas las edades.</p>
    </div>
  </header>
  ${grupos.map(([k, t]) => {
    const ls = libros.filter((l) => l.publico === k);
    if (!ls.length) return '';
    return `<section class="section section--tight"><div class="wrap">
      <h2 class="group-title">${t}</h2>
      <div class="book-rows">
        ${ls.map((l) => `<article class="book-row">
          <a class="cover-frame" href="${l.url}">${portada(l)}</a>
          <div>
            <p class="eyebrow">${esc(l.genero)} · ${esc(l.editorial)}, ${l.fecha.slice(0, 4)}</p>
            <h3><a href="${l.url}">${esc(l.titulo)}</a></h3>
            <p class="book-lema">${esc(l.lema)}</p>
            <p>${primerParrafo(l.texto)}</p>
            <a class="link-arrow" href="${l.url}">Más sobre el libro</a>
          </div>
        </article>`).join('')}
      </div>
    </div></section>`;
  }).join('')}`;
  return { title: 'Libros', description: 'Todos los libros de Jorge de Leonardo: novela policíaca, juvenil, infantil y relatos.', body };
}

export function libro({ sitio, libros, prensa }, l) {
  const ficha = [
    ['Género', l.genero],
    ['Público', l.publico],
    ['Editorial', l.editorial],
    ['Colección', l.coleccion],
    ['Publicación', l.fecha && mesAno(l.fecha)],
    ['ISBN', l.isbn],
  ].filter(([, v]) => v);
  const relacionadas = prensa.filter((e) => e.libro === l.slug);
  const otros = libros.filter((x) => x.slug !== l.slug);

  const body = `
  <article class="book">
    <div class="wrap book-grid">
      <div class="book-cover">
        <span class="cover-frame cover-frame--hero">${portada(l, { eager: true })}</span>
      </div>
      <div class="book-main">
        <p class="eyebrow">${esc(l.genero)}</p>
        <h1>${esc(l.titulo)}</h1>
        <p class="book-lema book-lema--big">${esc(l.lema)}</p>
        ${(l.premios || []).map((p) => `<p class="award">${esc(p)}</p>`).join('')}
        <div class="prose">${l.html}</div>
        ${cajaSerie(libros, l)}
        <section id="comprar" class="buy">
          <h2>Dónde comprarlo</h2>
          <ul class="buy-list">
            ${(l.comprar || []).map((c) => `<li><a href="${c.url}" target="_blank" rel="noopener">${esc(c.tienda)}<span aria-hidden="true">↗</span></a></li>`).join('')}
          </ul>
          <p class="buy-note">También puedes pedirlo en tu librería de confianza${l.isbn ? ` con el ISBN ${esc(l.isbn)}` : ''}.</p>
        </section>
        <dl class="ficha">
          ${ficha.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}
        </dl>
      </div>
    </div>
  </article>
  ${relacionadas.length ? seccion('Presentaciones y prensa',
    `<ul class="press-grid">${relacionadas.map((e) => tarjetaPrensa(e, { conLibro: false })).join('')}</ul>`,
    { clase: 'section--tinted' }) : ''}
  ${seccion('Otros libros', estanteria(otros))}`;

  return {
    title: l.titulo,
    description: `${l.titulo}, de Jorge de Leonardo (${l.editorial}). ${l.lema}`,
    body,
    image: l.portadaUrl,
    jsonld: {
      '@context': 'https://schema.org',
      '@type': 'Book',
      name: l.titulo,
      author: { '@type': 'Person', name: sitio.nombre, url: sitio.url },
      publisher: { '@type': 'Organization', name: l.editorial },
      datePublished: l.fecha,
      isbn: l.isbn,
      genre: l.genero,
      inLanguage: 'es',
      image: l.portadaUrl,
      description: l.lema,
    },
  };
}

export function prensaIndex({ prensa, libros }) {
  const porAno = {};
  for (const e of prensa) (porAno[e.fecha.slice(0, 4)] ||= []).push(e);
  const usados = libros.filter((l) => prensa.some((e) => e.libro === l.slug));
  const body = `
  <header class="page-head">
    <div class="wrap">
      <p class="eyebrow">Agenda y prensa</p>
      <h1>Presentaciones, firmas y entrevistas</h1>
      <p class="lead">Un recorrido por los encuentros con lectores y las apariciones en prensa, radio y televisión.</p>
      <div class="filters" role="group" aria-label="Filtrar por libro">
        <button class="chip" aria-pressed="true" data-filter="">Todos</button>
        ${usados.map((l) => `<button class="chip" aria-pressed="false" data-filter="${l.slug}">${esc(l.titulo)}</button>`).join('')}
      </div>
    </div>
  </header>
  ${Object.keys(porAno).sort().reverse().map((y) => `
    <section class="section section--tight year-block"><div class="wrap">
      <h2 class="group-title">${y}</h2>
      <ul class="press-grid">${porAno[y].map((e) => tarjetaPrensa(e)).join('')}</ul>
    </div></section>`).join('')}`;
  return { title: 'Agenda y prensa', description: 'Presentaciones, firmas de libros y entrevistas de Jorge de Leonardo.', body };
}

export function prensaItem({ prensa }, e) {
  const meta = [e.lugar, e.medio].filter(Boolean).join(' · ');
  const video = e.youtube
    ? `<div class="video">
        <button class="video-facade" data-yt="${e.youtube.id}" data-start="${e.youtube.start}" aria-label="Reproducir vídeo">
          <img src="https://i.ytimg.com/vi/${e.youtube.id}/hqdefault.jpg" alt="" loading="lazy">
          <span class="play-badge play-badge--big" aria-hidden="true"></span>
        </button>
      </div>`
    : '';
  const otras = prensa.filter((x) => x !== e && (e.libro ? x.libro === e.libro : true)).slice(0, 3);
  const body = `
  <article class="press-item">
    <div class="wrap wrap--narrow">
      <a class="back" href="/prensa/">← Agenda y prensa</a>
      <p class="eyebrow">${tipo(e.tipo)} · ${mesAno(e.fecha)}</p>
      <h1>${esc(e.titulo)}</h1>
      ${meta ? `<p class="press-meta">${esc(meta)}</p>` : ''}
      ${e.libroRef ? `<a class="book-chip" href="${e.libroRef.url}">
          <img src="${e.libroRef.portadaUrl}" alt="" loading="lazy"><span><small>Libro</small>${esc(e.libroRef.titulo)}</span></a>` : ''}
      ${video}
      <div class="prose">${e.html}</div>
      ${e.enlace ? `<p><a class="btn btn--ghost" href="${e.enlace}" target="_blank" rel="noopener">${esc(e.enlace_texto || 'Ver más')} ↗</a></p>` : ''}
      ${e.video && !e.youtube ? `<p><a class="btn btn--ghost" href="${e.video}" target="_blank" rel="noopener">Ver vídeo ↗</a></p>` : ''}
    </div>
    ${e.fotosUrl.length ? `<div class="wrap gallery gallery--${Math.min(e.fotosUrl.length, 3)}">
      ${e.fotosUrl.map((f) => `<a href="${f}" target="_blank" rel="noopener"><img src="${f}" alt="${esc(e.titulo)}" loading="lazy" decoding="async"></a>`).join('')}
    </div>` : ''}
  </article>
  ${otras.length ? seccion(e.libro ? 'Más sobre este libro' : 'Más apariciones',
    `<ul class="press-grid">${otras.map((x) => tarjetaPrensa(x)).join('')}</ul>`, { clase: 'section--tinted' }) : ''}`;
  return {
    title: e.titulo,
    description: `${tipo(e.tipo)}${meta ? ' · ' + meta : ''} · ${mesAno(e.fecha)}`,
    body,
    image: e.fotosUrl[0],
  };
}

export function sobreMiPage({ sitio, sobreMi }) {
  const body = `
  <header class="page-head">
    <div class="wrap">
      <p class="eyebrow">${esc(sobreMi.entradilla)}</p>
      <h1>${esc(sobreMi.titulo)}</h1>
    </div>
  </header>
  <section class="section section--flush"><div class="wrap about-grid">
    <div class="about-photos">
      ${sobreMi.fotosUrl.map((f) => `<img src="${f}" alt="Jorge de Leonardo" loading="lazy" decoding="async">`).join('')}
    </div>
    <div class="prose prose--large">${sobreMi.html}</div>
  </div></section>
  ${ctaContacto()}`;
  return { title: 'Sobre mí', description: sobreMi.bio_corta, body, image: sobreMi.fotosUrl[0], jsonld: personaLD(sitio) };
}

export function contacto({ sitio, sobreMi, libros }) {
  const body = `
  <header class="page-head">
    <div class="wrap">
      <p class="eyebrow">Contacto</p>
      <h1>Hablemos</h1>
      <p class="lead">Para encuentros con lectores, visitas a colegios, clubes de lectura, prensa o simplemente para contarle qué te ha parecido un libro.</p>
    </div>
  </header>
  <section class="section section--flush"><div class="wrap contact-grid">
    <div class="card">
      <h2>Escríbele</h2>
      ${sitio.email ? `<p><a class="btn" href="mailto:${esc(sitio.email)}">${esc(sitio.email)}</a></p>` : ''}
      <ul class="social-list">
        ${sitio.redes.map((r) => `<li><a href="${r.url}" target="_blank" rel="me noopener"><strong>${esc(r.nombre)}</strong><span>${esc(r.usuario)}</span></a></li>`).join('')}
      </ul>
    </div>
    <div class="card">
      <h2>Colegios y bibliotecas</h2>
      <p>Jorge es profesor desde 2003 y conoce de primera mano lo que engancha a los lectores más jóvenes. La serie de Jota es literatura infantil y <em>El enigma de las cometas</em>, juvenil.</p>
      <p>Si quieres organizar un encuentro con el autor, escríbele por cualquiera de estos canales.</p>
    </div>
    <div class="card card--wide">
      <h2>Para prensa y librerías</h2>
      <p class="eyebrow">Biografía breve</p>
      <p>${esc(sobreMi.bio_corta)}</p>
      <p class="eyebrow">Material descargable</p>
      <ul class="downloads">
        <li><a href="${sitio.fotoAutorUrl}" download>Foto del autor</a></li>
        ${libros.map((l) => `<li><a href="${l.portadaUrl}" download>Portada · ${esc(l.titulo)}</a></li>`).join('')}
      </ul>
    </div>
  </div></section>`;
  return { title: 'Contacto', description: 'Contacta con el escritor Jorge de Leonardo para encuentros, colegios, librerías o prensa.', body };
}

export function noEncontrada({ libros }) {
  return {
    title: 'Página no encontrada',
    body: `<header class="page-head"><div class="wrap">
      <p class="eyebrow">Error 404</p>
      <h1>Esta página se ha perdido entre las estanterías</h1>
      <p class="lead">Puede que la dirección haya cambiado con la nueva web. Prueba desde aquí:</p>
      <p class="actions"><a class="btn" href="/">Ir al inicio</a> <a class="btn btn--ghost" href="/libros/">Ver los libros</a></p>
    </div></header>
    ${seccion('Libros', estanteria(libros))}`,
  };
}
