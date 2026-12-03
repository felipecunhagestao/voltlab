#!/usr/bin/env node
/*
 * Gerador da landing page.
 * Lê site.json e escreve index.html (o style.css é fixo e usa as cores do JSON).
 *
 * Uso:
 *   node gerar.js                      gera a partir de site.json, nesta pasta
 *   node gerar.js outro.json           usa outro arquivo de dados
 *   node gerar.js --saida pasta        escreve index.html e style.css em outra pasta
 *   node gerar.js --watch              gera de novo a cada vez que o JSON for salvo
 *
 * Não precisa instalar nada além do Node.js.
 */
'use strict';
const fs = require('fs');
const path = require('path');

/* ---------------------------------------------------------- argumentos */
const args = process.argv.slice(2);
const watch = args.includes('--watch');
const iSaida = args.indexOf('--saida');
const pastaSaida = path.resolve(iSaida >= 0 ? args[iSaida + 1] || '.' : __dirname);
const arquivoJson = path.resolve(
  args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--saida') || path.join(__dirname, 'site.json')
);

/* ---------------------------------------------------------- catálogos */
const FONTES = {
  classico: {
    titulos: 'Cormorant Garamond', texto: 'Manrope', italico: true,
    url: 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Manrope:wght@400;500;600;700&display=swap',
  },
  elegante: {
    titulos: 'Playfair Display', texto: 'Inter', italico: true,
    url: 'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&family=Inter:wght@400;500;600;700&display=swap',
  },
  moderno: {
    titulos: 'Archivo', texto: 'Inter', italico: true,
    url: 'https://fonts.googleapis.com/css2?family=Archivo:ital,wght@0,500;0,600;0,700;1,500&family=Inter:wght@400;500;600;700&display=swap',
  },
  forte: {
    titulos: 'Oswald', texto: 'Barlow', italico: false,
    url: 'https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Barlow:wght@400;500;600;700&display=swap',
  },
};

// Ícones de traço (24x24) para a faixa de diferenciais.
const ICONES = {
  relogio: '<path d="M12 8v4l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/>',
  cafe: '<path d="M17 8h1a4 4 0 0 1 0 8h-1M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V8ZM6 2v3M10 2v3M14 2v3"/>',
  carro: '<path d="M5 12h14M5 12a7 7 0 0 1 14 0M5 12v6h14v-6M9 18v3M15 18v3"/>',
  estrela: '<path d="m12 3 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9L12 3Z"/>',
  tesoura: '<circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8.1 15.9 20 4M15.9 15.9 4 4"/>',
  cartao: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  wifi: '<path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M2 9a15 15 0 0 1 20 0"/><circle cx="12" cy="19.5" r=".8"/>',
  local: '<path d="M12 21s-7-6.1-7-11.5a7 7 0 0 1 14 0C19 14.9 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
  arCondicionado: '<path d="M12 2v20M4.9 4.9l14.2 14.2M2 12h20M4.9 19.1 19.1 4.9M9 3l3 3 3-3M9 21l3-3 3 3"/>',
  crianca: '<circle cx="12" cy="5" r="3"/><path d="M12 8v7M8 11h8M9 22l3-7 3 7"/>',
  calendario: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',
  presente: '<rect x="3" y="8" width="18" height="5"/><path d="M5 13v8h14v-8M12 8v13M12 8S10.5 3 8 3.5 7 8 12 8Zm0 0s1.5-5 4-4.5S17 8 12 8Z"/>',
};

const CORES = {
  fundo: '--bg',
  fundoAlternativo: '--bg-alt',
  cartao: '--surface',
  borda: '--line',
  texto: '--text',
  textoSuave: '--muted',
  destaque: '--accent',
  destaqueClaro: '--accent-light',
  destaqueEscuro: '--accent-dark',
  textoSobreDestaque: '--on-accent',
};

/* ---------------------------------------------------------- utilidades */
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const lista = (v) => (Array.isArray(v) ? v : v == null || v === '' ? [] : [v]);

function formatarPreco(valor) {
  if (typeof valor === 'string') return valor;
  return Number.isInteger(valor)
    ? String(valor)
    : valor.toFixed(2).replace('.', ',');
}

function luminancia(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/* ---------------------------------------------------------- validação */
function validar(d) {
  const erros = [];
  const pegar = (caminho) => caminho.split('.').reduce((o, k) => (o == null ? undefined : o[k]), d);
  const exigir = (caminho) => {
    const v = pegar(caminho);
    if (v === undefined || v === null || v === '') erros.push(`"${caminho}" é obrigatório.`);
    return v;
  };

  exigir('negocio.nome');
  exigir('whatsapp.numero');
  exigir('hero.titulo');
  exigir('cores.destaque');

  const numero = String(pegar('whatsapp.numero') ?? '').replace(/\D/g, '');
  if (numero && (numero.length < 12 || numero.length > 13)) {
    erros.push(`"whatsapp.numero" deve ter 55 + DDD + número (12 ou 13 dígitos). Recebido: ${numero.length} dígitos.`);
  }

  for (const [chave, valor] of Object.entries(d.cores || {})) {
    if (!CORES[chave]) erros.push(`"cores.${chave}" não existe. Use: ${Object.keys(CORES).join(', ')}.`);
    else if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(valor)) erros.push(`"cores.${chave}" deve ser uma cor hex como #c9a45c. Recebido: ${valor}`);
  }

  if (d.tema && !['escuro', 'claro'].includes(d.tema)) erros.push(`"tema" deve ser "escuro" ou "claro".`);

  if (typeof d.fontes === 'string' && !FONTES[d.fontes]) {
    erros.push(`"fontes" deve ser ${Object.keys(FONTES).map((f) => `"${f}"`).join(', ')} ou um objeto { titulos, texto, url }.`);
  } else if (d.fontes && typeof d.fontes === 'object') {
    for (const k of ['titulos', 'texto', 'url']) if (!d.fontes[k]) erros.push(`"fontes.${k}" é obrigatório quando "fontes" é um objeto.`);
  }

  if (d.seo?.url && !/^https?:\/\//.test(d.seo.url)) erros.push(`"seo.url" deve começar com https://. Recebido: ${d.seo.url}`);
  if (d.seo?.imagem && !d.seo?.url && !/^https?:\/\//.test(d.seo.imagem)) {
    erros.push(`"seo.imagem" precisa de "seo.url" (o WhatsApp só mostra a imagem com endereço completo).`);
  }
  if (d.demo) {
    if (!d.demo.texto) erros.push(`"demo.texto" é obrigatório quando "demo" existe.`);
    const nDemo = String(d.demo.numero ?? '').replace(/\D/g, '');
    if (!nDemo) erros.push(`"demo.numero" é obrigatório quando "demo" existe.`);
    else if (nDemo.length < 12 || nDemo.length > 13) erros.push(`"demo.numero" deve ter 55 + DDD + número (12 ou 13 dígitos). Recebido: ${nDemo.length} dígitos.`);
  }

  lista(d.diferenciais).forEach((item, i) => {
    if (item.icone && !ICONES[item.icone]) erros.push(`"diferenciais[${i}].icone" = "${item.icone}" não existe. Use: ${Object.keys(ICONES).join(', ')}.`);
  });

  lista(d.precos?.avulsos).forEach((item, i) => {
    if (!item.nome) erros.push(`"precos.avulsos[${i}].nome" é obrigatório.`);
    if (item.preco === undefined) erros.push(`"precos.avulsos[${i}].preco" é obrigatório.`);
  });
  lista(d.precos?.planos).forEach((item, i) => {
    if (!item.nome) erros.push(`"precos.planos[${i}].nome" é obrigatório.`);
    if (item.preco === undefined) erros.push(`"precos.planos[${i}].preco" é obrigatório.`);
  });

  lista(d.depoimentos?.itens).forEach((item, i) => {
    if (!item.texto || !item.nome) erros.push(`"depoimentos.itens[${i}]" precisa de "nome" e "texto".`);
    if (item.estrelas !== undefined && !(item.estrelas >= 1 && item.estrelas <= 5)) erros.push(`"depoimentos.itens[${i}].estrelas" deve ser de 1 a 5.`);
  });

  return erros;
}

/* ---------------------------------------------------------- página */
function gerarHtml(d) {
  const n = d.negocio;
  const moeda = d.moeda || 'R$';
  const numero = String(d.whatsapp.numero).replace(/\D/g, '');
  const wa = (msg) => `https://wa.me/${numero}${msg ? `?text=${encodeURIComponent(msg)}` : ''}`;
  const waPadrao = wa(d.whatsapp.mensagem);
  const fonte = typeof d.fontes === 'object' && d.fontes
    ? { italico: true, ...d.fontes }
    : FONTES[d.fontes || 'classico'];
  const tema = d.tema || 'escuro';
  const nomeCompleto = [n.nome, n.complemento].filter(Boolean).join(' ');
  const titulo2 = (a, b) => `${esc(a)}${b ? `<br><em>${esc(b)}</em>` : ''}`;
  const marca = `<span class="brand__mark">${esc(n.sigla || n.nome.charAt(0))}</span>
        <span class="brand__name">${esc(n.nome)}${n.complemento ? ` <em>${esc(n.complemento)}</em>` : ''}</span>`;

  // Cores: o que vier do JSON sobrescreve o padrão do style.css.
  const vars = Object.entries(d.cores || {}).map(([k, v]) => `${CORES[k]}:${v}`);
  if (!d.cores?.textoSobreDestaque) {
    vars.push(`--on-accent:${luminancia(d.cores.destaque) > 0.35 ? '#15110c' : '#ffffff'}`);
  }
  vars.push(`--serif:"${fonte.titulos}",Georgia,serif`, `--sans:"${fonte.texto}",system-ui,sans-serif`);
  if (!fonte.italico) vars.push('--em-style:normal');

  const corFundo = d.cores?.fundo || (tema === 'claro' ? '#faf7f2' : '#0f0d0b');
  const favicon = `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='${corFundo}'/><text x='32' y='42' text-anchor='middle' font-family='Georgia,serif' font-size='30' fill='${d.cores.destaque}'>${esc(n.nome.charAt(0))}</text></svg>`
  )}`;

  const secoes = [];
  const nav = [];
  const addNav = (id, rotulo) => nav.push(`<a href="#${id}">${esc(rotulo)}</a>`);

  /* --- diferenciais --- */
  if (lista(d.diferenciais).length) {
    secoes.push(`
    <section class="perks" aria-label="Diferenciais">
      <div class="container perks__grid">
        ${d.diferenciais.map((p) => `<div class="perk">
          <svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[p.icone || 'estrela']}</svg>
          <div><h3>${esc(p.titulo)}</h3>${p.texto ? `<p>${esc(p.texto)}</p>` : ''}</div>
        </div>`).join('\n        ')}
      </div>
    </section>`);
  }

  /* --- serviços --- */
  const sv = d.servicos;
  if (sv && lista(sv.itens).length) {
    addNav('servicos', sv.menu || 'Serviços');
    secoes.push(`
    <section class="section" id="servicos">
      <div class="container">
        <header class="section__head">
          <p class="eyebrow">${esc(sv.rotulo || 'Serviços')}</p>
          <h2>${titulo2(sv.titulo || 'Nossos serviços', sv.tituloDestaque)}</h2>
        </header>
        <div class="services">
          ${sv.itens.map((s, i) => `<article class="service">
            <span class="service__num">${String(i + 1).padStart(2, '0')}</span>
            <h3>${esc(s.titulo)}</h3>
            ${s.texto ? `<p>${esc(s.texto)}</p>` : ''}
          </article>`).join('\n          ')}
        </div>
      </div>
    </section>`);
  }

  /* --- preços --- */
  const pr = d.precos;
  const temAvulsos = pr && lista(pr.avulsos).length;
  const temPlanos = pr && lista(pr.planos).length;
  if (temAvulsos || temPlanos) {
    addNav('precos', pr.menu || 'Preços');
    const avulsos = temAvulsos ? `
          <div class="price-list">
            <h3 class="price-list__title">${esc(pr.tituloLista || 'Serviços')}</h3>
            <ul>
              ${pr.avulsos.map((a) => `<li><span>${esc(a.nome)}</span><i></i><b>${esc(moeda)} ${esc(formatarPreco(a.preco))}</b></li>`).join('\n              ')}
            </ul>
          </div>` : '';
    const planos = temPlanos ? `
          <div class="plans">
            ${pr.planos.map((p) => `<div class="plan${p.destaque ? ' plan--featured' : ''}">
              ${p.selo ? `<span class="plan__tag">${esc(p.selo)}</span>` : ''}
              <h3>${esc(p.nome)}</h3>
              ${p.descricao ? `<p class="plan__desc">${esc(p.descricao)}</p>` : ''}
              <p class="plan__price"><small>${esc(moeda)}</small>${esc(formatarPreco(p.preco))}${p.sufixo ? `<span>${esc(p.sufixo)}</span>` : ''}</p>
              ${lista(p.itens).length ? `<ul class="plan__list">${p.itens.map((it) => `<li>${esc(it)}</li>`).join('')}</ul>` : ''}
              <a href="${esc(wa(p.mensagem || d.whatsapp.mensagem))}" class="btn ${p.destaque ? 'btn--accent' : 'btn--ghost'} btn--block" target="_blank" rel="noopener">${esc(p.botao || 'Agendar')}</a>
            </div>`).join('\n            ')}
          </div>` : '';
    secoes.push(`
    <section class="section section--alt" id="precos">
      <div class="container">
        <header class="section__head">
          <p class="eyebrow">${esc(pr.rotulo || 'Tabela de preços')}</p>
          <h2>${titulo2(pr.titulo || 'Preços', pr.tituloDestaque)}</h2>
          ${pr.observacao ? `<p class="section__note">${esc(pr.observacao)}</p>` : ''}
        </header>
        <div class="pricing${temAvulsos && temPlanos ? '' : ' pricing--single'}">${avulsos}${planos}
        </div>
      </div>
    </section>`);
  }

  /* --- depoimentos --- */
  const dp = d.depoimentos;
  if (dp && lista(dp.itens).length) {
    addNav('depoimentos', dp.menu || 'Depoimentos');
    secoes.push(`
    <section class="section" id="depoimentos">
      <div class="container">
        <header class="section__head">
          <p class="eyebrow">${esc(dp.rotulo || 'Depoimentos')}</p>
          <h2>${titulo2(dp.titulo || 'O que dizem os clientes', dp.tituloDestaque)}</h2>
        </header>
        <div class="testimonials">
          ${dp.itens.map((t) => {
            const est = t.estrelas ?? 5;
            const iniciais = t.nome.split(/\s+/).map((p) => p[0]).join('').replace(/[^\p{L}]/gu, '').slice(0, 2).toUpperCase();
            return `<figure class="quote">
            <div class="stars" aria-label="${est} de 5 estrelas">${'★'.repeat(est)}${'☆'.repeat(5 - est)}</div>
            <blockquote>“${esc(t.texto)}”</blockquote>
            <figcaption><span class="avatar">${esc(iniciais)}</span><span><b>${esc(t.nome)}</b>${t.bairro ? `<small>${esc(t.bairro)}</small>` : ''}</span></figcaption>
          </figure>`;
          }).join('\n          ')}
        </div>
      </div>
    </section>`);
  }

  /* --- localização --- */
  const lc = d.localizacao;
  if (lc) {
    addNav('localizacao', lc.menu || 'Onde estamos');
    const busca = encodeURIComponent(lc.mapa || lista(lc.endereco).join(', '));
    const info = [];
    if (lista(lc.endereco).length) info.push(['Endereço', lc.endereco.map(esc).join('<br>')]);
    if (lista(lc.horarios).length) info.push(['Horário', lc.horarios.map(esc).join('<br>')]);
    const contato = [];
    contato.push(`<a href="${esc(wa())}" target="_blank" rel="noopener">${esc(lc.telefoneVisivel || numero)}</a>`);
    if (lc.instagram) {
      const user = lc.instagram.replace(/^@/, '');
      contato.push(`<a href="https://instagram.com/${encodeURIComponent(user)}" target="_blank" rel="noopener">@${esc(user)}</a>`);
    }
    if (lc.email) contato.push(`<a href="mailto:${esc(lc.email)}">${esc(lc.email)}</a>`);
    info.push(['Contato', contato.join('<br>')]);

    secoes.push(`
    <section class="section section--alt" id="localizacao">
      <div class="container location">
        <div class="location__info">
          <p class="eyebrow">${esc(lc.rotulo || 'Onde estamos')}</p>
          <h2>${titulo2(lc.titulo || 'Venha nos visitar', lc.tituloDestaque)}</h2>
          <dl class="info">
            ${info.map(([dt, dd]) => `<div><dt>${dt}</dt><dd>${dd}</dd></div>`).join('\n            ')}
          </dl>
          ${busca ? `<a href="https://www.google.com/maps/search/?api=1&amp;query=${busca}" class="btn btn--ghost" target="_blank" rel="noopener">Abrir no Google Maps</a>` : ''}
        </div>
        ${busca ? `<div class="map">
          <iframe title="Mapa de ${esc(nomeCompleto)}" src="https://maps.google.com/maps?q=${busca}&amp;z=15&amp;output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
        </div>` : ''}
      </div>
    </section>`);
  }

  /* --- chamada final --- */
  const cf = d.chamadaFinal;
  if (cf) {
    secoes.push(`
    <section class="cta">
      <div class="container cta__inner">
        <h2>${titulo2(cf.titulo || 'Agende seu horário', cf.tituloDestaque)}</h2>
        <a href="${esc(wa(cf.mensagem || d.whatsapp.mensagem))}" class="btn btn--accent" target="_blank" rel="noopener">
          <svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-whats"/></svg>
          ${esc(cf.botao || 'Chamar no WhatsApp')}
        </a>
      </div>
    </section>`);
  }

  const h = d.hero;
  const seo = d.seo || {};
  const tituloPagina = seo.titulo || `${nomeCompleto}${n.cidade ? ` · ${n.cidade}` : ''}`;
  const descricao = seo.descricao || h.texto || '';
  const urlSite = seo.url ? seo.url.replace(/\/?$/, '/') : '';
  const imagemSeo = seo.imagem
    ? (/^https?:\/\//.test(seo.imagem) ? seo.imagem : urlSite + seo.imagem.replace(/^\.?\//, ''))
    : '';
  const metasExtras = [
    urlSite && `<meta property="og:url" content="${esc(urlSite)}">`,
    urlSite && `<link rel="canonical" href="${esc(urlSite)}">`,
    imagemSeo && `<meta property="og:image" content="${esc(imagemSeo)}">`,
    imagemSeo && `<meta property="og:image:width" content="1200">`,
    imagemSeo && `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="${imagemSeo ? 'summary_large_image' : 'summary'}">`,
    `<meta property="og:locale" content="pt_BR">`,
  ].filter(Boolean);
  const demo = d.demo;
  const waDemo = demo
    ? `https://wa.me/${String(demo.numero).replace(/\D/g, '')}?text=${encodeURIComponent(demo.mensagem || `Olá! Vi o site de exemplo ${nomeCompleto} e quero um assim.`)}`
    : '';
  const barraDemo = demo ? `
  <div class="demo-bar" role="note">
    <div class="container demo-bar__inner">
      <span>${esc(demo.texto)}</span>
      <a href="${esc(waDemo)}" target="_blank" rel="noopener">${esc(demo.botao || 'Quero um assim')} →</a>
    </div>
  </div>
` : '';
  const botaoHero = h.botao || 'Agendar pelo WhatsApp';
  const segundoBotao = temAvulsos || temPlanos
    ? `<a href="#precos" class="btn btn--ghost">${esc(h.botaoSecundario || 'Ver preços')}</a>`
    : '';

  return `<!doctype html>
<!-- Arquivo gerado por gerar.js a partir de site.json. Edite o JSON, não este arquivo. -->
<html lang="pt-BR" data-tema="${tema}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(tituloPagina)}</title>
  <meta name="description" content="${esc(descricao)}">
  <meta name="theme-color" content="${esc(corFundo)}">
  <meta property="og:title" content="${esc(tituloPagina)}">
  <meta property="og:description" content="${esc(descricao)}">
  <meta property="og:type" content="website">
  ${metasExtras.join('\n  ')}
  <link rel="icon" href="${esc(favicon)}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="${esc(fonte.url)}" rel="stylesheet">
  <link rel="stylesheet" href="style.css">
  <style>html[data-tema]{${vars.join(';')}}</style>
</head>
<body${demo ? ' class="com-demo"' : ''}>
${barraDemo}
  <header class="topbar">
    <div class="container topbar__inner">
      <a href="#inicio" class="brand" aria-label="${esc(nomeCompleto)}, início">
        ${marca}
      </a>

      <input type="checkbox" id="menu-toggle" class="menu-toggle" aria-label="Abrir menu">
      <label for="menu-toggle" class="menu-btn" aria-hidden="true"><span></span></label>

      <nav class="nav" aria-label="Principal">
        ${nav.join('\n        ')}
        <a href="${esc(waPadrao)}" class="btn btn--accent btn--sm" target="_blank" rel="noopener">${esc(d.whatsapp.botaoMenu || 'Agendar')}</a>
      </nav>
    </div>
  </header>

  <main>
    <section class="hero" id="inicio">
      <div class="hero__glow" aria-hidden="true"></div>
      <div class="container hero__inner">
        ${h.selo ? `<p class="eyebrow">${esc(h.selo)}</p>` : ''}
        <h1 class="hero__title">${titulo2(h.titulo, h.tituloDestaque)}</h1>
        ${h.texto ? `<p class="hero__lead">${esc(h.texto)}</p>` : ''}
        <div class="hero__cta">
          <a href="${esc(waPadrao)}" class="btn btn--accent" target="_blank" rel="noopener">
            <svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-whats"/></svg>
            ${esc(botaoHero)}
          </a>
          ${segundoBotao}
        </div>
        ${lista(h.numeros).length ? `<ul class="hero__stats" aria-label="Destaques">
          ${h.numeros.map((x) => `<li><strong>${esc(x.valor)}</strong><span>${esc(x.rotulo)}</span></li>`).join('\n          ')}
        </ul>` : ''}
      </div>
      ${h.ornamento === false ? '' : `<div class="hero__ornament" aria-hidden="true">
        <svg viewBox="0 0 200 200"><use href="#i-${({tesoura:'scissors',carro:'car',pata:'paw'})[h.ornamento] || 'scissors'}"/></svg>
      </div>`}
    </section>
${secoes.join('\n')}
  </main>

  <footer class="footer">
    <div class="container footer__inner">
      <a href="#inicio" class="brand">${marca}</a>
      <p>© ${new Date().getFullYear()} ${esc(nomeCompleto)}${n.cidade ? ` · ${esc(n.cidade)}` : ''}</p>
      ${demo?.credito ? `<p class="footer__credito"><a href="${esc(waDemo)}" target="_blank" rel="noopener">${esc(demo.credito)}</a></p>` : ''}
    </div>
  </footer>

  <a href="${esc(waPadrao)}" class="whats-float" target="_blank" rel="noopener" aria-label="Falar pelo WhatsApp">
    <svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-whats"/></svg>
  </a>

  <svg width="0" height="0" style="position:absolute" aria-hidden="true">
    <symbol id="i-whats" viewBox="0 0 24 24">
      <path fill="currentColor" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.9-4.45 9.9-9.91A9.86 9.86 0 0 0 12.04 2Zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.25-8.23a8.2 8.2 0 0 1 8.23 8.24c0 4.54-3.7 8.23-8.23 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.24-.64.8-.78.97-.15.16-.29.18-.54.06-.25-.13-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.13-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.42h-.48a.92.92 0 0 0-.66.31c-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.24 3.74.59.26 1.05.41 1.41.52.6.19 1.14.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.17-.48-.29Z"/>
    </symbol>
    <symbol id="i-car" viewBox="0 0 200 200">
      <g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round">
        <path d="M18 128v-22c0-6 4-10 10-11l26-5 22-24c4-4 9-6 15-6h40c6 0 11 2 15 6l24 26 14 3c6 1 10 6 10 12v21"/>
        <path d="M70 94l18-20h26v20zM122 94V74h12l18 20z"/>
        <circle cx="58" cy="132" r="17"/><circle cx="150" cy="132" r="17"/>
        <path d="M75 132h58M18 128h23M167 128h15"/>
      </g>
    </symbol>
    <symbol id="i-paw" viewBox="0 0 200 200">
      <g fill="none" stroke="currentColor" stroke-width="2.5">
        <path d="M100 98c-24 0-48 30-48 52 0 14 12 20 24 18 9-2 16-6 24-6s15 4 24 6c12 2 24-4 24-18 0-22-24-52-48-52Z"/>
        <ellipse cx="62" cy="80" rx="13" ry="18" transform="rotate(-18 62 80)"/>
        <ellipse cx="88" cy="52" rx="13" ry="19" transform="rotate(-6 88 52)"/>
        <ellipse cx="114" cy="52" rx="13" ry="19" transform="rotate(6 114 52)"/>
        <ellipse cx="140" cy="80" rx="13" ry="18" transform="rotate(18 140 80)"/>
      </g>
    </symbol>
    <symbol id="i-scissors" viewBox="0 0 200 200">
      <g fill="none" stroke="currentColor" stroke-width="2.5">
        <circle cx="52" cy="148" r="26"/>
        <circle cx="148" cy="148" r="26"/>
        <path d="M68 128 160 20M132 128 40 20"/>
        <circle cx="100" cy="82" r="4" fill="currentColor"/>
      </g>
    </symbol>
  </svg>
</body>
</html>
`;
}

/* ---------------------------------------------------------- execução */
function gerar() {
  let dados;
  try {
    dados = JSON.parse(fs.readFileSync(arquivoJson, 'utf8').replace(/^﻿/, ''));
  } catch (e) {
    console.error(`✗ Não consegui ler ${path.basename(arquivoJson)}: ${e.message}`);
    return false;
  }

  const erros = validar(dados);
  if (erros.length) {
    console.error(`✗ ${path.basename(arquivoJson)} tem ${erros.length} problema(s):`);
    erros.forEach((e) => console.error(`  - ${e}`));
    return false;
  }

  fs.mkdirSync(pastaSaida, { recursive: true });
  fs.writeFileSync(path.join(pastaSaida, 'index.html'), gerarHtml(dados), 'utf8');
  const cssOrigem = path.join(__dirname, 'style.css');
  const cssDestino = path.join(pastaSaida, 'style.css');
  if (path.resolve(cssOrigem) !== path.resolve(cssDestino)) fs.copyFileSync(cssOrigem, cssDestino);
  const img = dados.seo?.imagem;
  if (img && !/^https?:\/\//.test(img)) {
    const imgOrigem = path.resolve(path.dirname(arquivoJson), img);
    const imgDestino = path.join(pastaSaida, img.replace(/^\.?\//, ''));
    if (!fs.existsSync(imgOrigem)) console.warn(`! "seo.imagem" aponta para ${img}, mas o arquivo não existe.`);
    else if (path.resolve(imgOrigem) !== path.resolve(imgDestino)) {
      fs.mkdirSync(path.dirname(imgDestino), { recursive: true });
      fs.copyFileSync(imgOrigem, imgDestino);
    }
  }

  const quando = new Date().toLocaleTimeString('pt-BR');
  console.log(`✓ ${quando} · site gerado em ${path.relative(process.cwd(), path.join(pastaSaida, 'index.html')) || 'index.html'}`);
  return true;
}

const ok = gerar();
if (watch) {
  console.log(`Observando ${path.basename(arquivoJson)}… (Ctrl+C para parar)`);
  let timer;
  fs.watch(arquivoJson, () => {
    clearTimeout(timer);
    timer = setTimeout(gerar, 150);
  });
} else if (!ok) {
  process.exitCode = 1;
}
