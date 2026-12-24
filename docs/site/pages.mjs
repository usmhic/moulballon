// The HTML of every page. Placeholders in braces ({assets}, {lang}, {docs}, {root}) become relative
// paths, so the site works at any address.
import * as theme from './theme.mjs';

const arrow =
  '<svg class="arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const phone = (src, alt, extra = '') =>
  `<span class="phone"${extra}><img src="{assets}/shots/${src}.webp" alt="${alt}" width="780" height="1688" loading="lazy" decoding="async"></span>`;
const browser = (src, alt) =>
  `<span class="browser"><i></i><img src="{assets}/shots/${src}.webp" alt="${alt}" width="1920" height="1200" loading="lazy" decoding="async"></span>`;
const terminal = (t, highlight, code, lang = 'sh') =>
  `<div class="code terminal" dir="ltr"><button type="button" class="copy" data-copied="${t.copied}">${t.copy}</button><pre><code>${highlight(code, lang)}</code></pre></div>`;
const logoName = (path) => path.split('/').pop();

export function layout({
  site,
  github,
  siteUrl,
  code,
  dir,
  path,
  page,
  languages,
  t,
  c,
  escape,
  year,
}) {
  const file = path ? `${path}/` : '';
  const url = `${siteUrl}/${code}/${file}`;
  // The guides are the same English text in every language, so search engines get one address.
  const canonical = page.english ? `${siteUrl}/en/${file}` : url;
  const title = path ? `${page.title} · ${c.name}` : `${c.name} · ${page.title}`;
  const logo = logoName(code === 'ar' ? site.logo.ar : site.logo.main);
  const logoDark = logoName(code === 'ar' ? site.logo.arDark : site.logo.dark);
  const section = path.split('/')[0];
  const link = (id, label, href) =>
    `<a href="${href}"${section === id ? ' aria-current="page"' : ''}>${label}</a>`;
  return `<!doctype html>
<html lang="${code}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
<meta name="description" content="${escape(page.description)}">
<meta name="theme-color" content="${site.themeColor}">
<link rel="canonical" href="${canonical}">
${languages.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${siteUrl}/${l.code}/${file}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${siteUrl}/${file ? `${site.defaultLang}/${file}` : ''}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${escape(c.name)}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(page.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${siteUrl}/assets/social.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="{assets}/logo/${logoName(site.logo.icon)}">
<link rel="stylesheet" href="{assets}/site.css">
<script src="{assets}/site.js" defer></script>
</head>
<body class="page-${page.kind}">
<a class="skip" href="#main">${t.skip}</a>
<header class="top${page.dark ? ' on-dark' : ''}">
<div class="wrap">
<a class="logo" href="{lang}/"><img src="{assets}/logo/${logoDark}" alt="${escape(c.name)}" height="40" class="light"><img src="{assets}/logo/${logo}" alt="${escape(c.name)}" height="40" class="dark"></a>
<button type="button" class="burger" aria-expanded="false" aria-controls="nav"><span></span><span class="sr">${t.menu}</span></button>
<nav id="nav" aria-label="${t.menu}">
${link('', t.product, '{lang}/')}${link('tech', t.tech, '{lang}/tech/')}${link('docs', t.docs, '{lang}/docs/')}${link('contribute', t.contribute, '{lang}/contribute/')}
<details class="langs"><summary aria-label="${t.language}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/></svg>${languages.find((l) => l.code === code).name}</summary>
<div>${languages.map((l) => `<a href="{root}/${l.code}/${file}" lang="${l.code}" hreflang="${l.code}" data-lang="${l.code}"${l.code === code ? ' aria-current="true"' : ''}>${l.name}</a>`).join('')}</div></details>
<a class="button small" href="${github}">${t.source}</a>
</nav>
</div>
</header>
<main id="main">
${page.html}
</main>
<footer class="foot">
<div class="wrap">
<div class="foot-brand"><img src="{assets}/logo/${logoDark}" alt="${escape(c.name)}" height="48" loading="lazy"><p>${c.meta.tagline}</p></div>
<nav aria-label="${t.docs}">${site.docs.map((g) => `<a href="{lang}/docs/#${g.id}">${t.groups[g.id][0]}</a>`).join('')}<a href="{lang}/docs/api-reference/">${t.apiTitle}</a></nav>
<nav aria-label="${t.otherProjects}"><strong>${t.otherProjects}</strong>${site.family.map(([name, href]) => `<a href="${href}">${name}</a>`).join('')}</nav>
<p class="fine">© ${year} ${c.name}. ${t.copyright} <a href="${github}/blob/main/LICENSE">${site.license}</a></p>
</div>
${theme.edge?.() ?? ''}
</footer>
</body>
</html>`;
}

export function product(ctx) {
  const { site, code, t, c, highlight, languages, escape } = ctx;
  const shot = (name) => `${code}/${name}`;
  const alt = (text) => escape(`${t.screen} ${text}`);
  return {
    kind: 'product',
    dark: true,
    title: c.meta.title,
    description: c.meta.description,
    html: `
<section class="hero">
<div class="wrap">
<div class="hero-text"><h1>${c.hero.title}</h1><p class="lead">${c.hero.lead}</p>
<p class="actions"><a class="button accent" href="#steps">${c.hero.cta}</a><a class="button ghost" href="#try">${c.hero.cta2}</a></p></div>
<div class="hero-art">${theme.hero(ctx)}</div>
</div>
${theme.edge?.() ?? ''}
</section>

<div class="strip" aria-hidden="true"><div>${[0, 1].map(() => `<ul>${c.strip.map((s) => `<li>${s}</li>`).join('')}</ul>`).join('')}</div></div>

<section class="steps wrap" id="steps">
<header class="head"><h2>${c.steps.title}</h2><p>${c.steps.lead}</p></header>
<div class="steps-body">
<div class="steps-stage" aria-hidden="true"><span class="phone">${site.steps.map((s, i) => `<img src="{assets}/shots/${shot(s)}.webp" alt="" width="780" height="1688"${i ? ' loading="lazy"' : ' class="on"'}>`).join('')}</span></div>
<ol>${c.steps.items.map(([title, text], i) => `<li${i ? '' : ' class="on"'}><h3>${title}</h3><p>${text}</p>${phone(shot(site.steps[i]), alt(title))}</li>`).join('')}</ol>
</div>
</section>

<section class="play" id="demo"><div class="wrap"><div class="play-text"><h2>${c.play.title}</h2><p>${c.play.text}</p></div>${theme.play(ctx)}</div></section>

<section class="features wrap" id="features">
<header class="head"><h2>${c.features.title}</h2></header>
<div class="bento">${c.features.items
      .map(([title, text], i) => {
        const image = site.featureShots[i];
        const picture =
          image &&
          (image.startsWith('phone-')
            ? phone(shot(image), alt(title))
            : browser(shot(image), alt(title)));
        return `<article class="tile${image ? ' with-shot' : ''} rise"><div><h3>${title}</h3><p>${text}</p></div>${picture ?? ''}</article>`;
      })
      .join('')}</div>
</section>

<section class="tongues" id="languages"><div class="wrap">
<header class="head"><h2>${c.langs.title}</h2><p>${c.langs.text}</p></header>
<div class="fan" dir="ltr">${languages.map((l, i) => `<button type="button" lang="${l.code}" style="--i:${i}" aria-pressed="${l.code === code}">${phone(`${l.code}/${site.languageShot}`, escape(`${t.screen} ${l.name}`))}<b>${l.name}</b></button>`).join('')}</div>
</div></section>

<section class="cases wrap" id="cases">
<header class="head"><h2>${c.cases.title}</h2></header>
<div class="panels">${c.cases.items.map(({ who, title, points }) => `<article class="rise"><p class="who">${who}</p><h3>${title}</h3><ul>${points.map((p) => `<li>${p}</li>`).join('')}</ul></article>`).join('')}</div>
</section>

<section class="try" id="try"><div class="wrap">
<div><h2>${c.tryit.title}</h2><p>${c.tryit.text}</p><p class="actions"><a class="button accent" href="{docs}/${site.firstGuide}/">${c.tryit.cta}</a></p></div>
<div>${terminal(t, highlight, site.quickstart)}<p class="after">${c.tryit.after}</p></div>
</div></section>

<nav class="next wrap" aria-label="${t.tech}"><a href="{lang}/tech/"><span>${c.next.tech}</span>${arrow}</a><a href="{lang}/contribute/"><span>${c.next.contribute}</span>${arrow}</a></nav>`,
  };
}

export function tech(ctx) {
  const { site, t, c, highlight, spec, github } = ctx;
  const x = c.tech;
  const methods = ['get', 'post', 'put', 'patch', 'delete'];
  const endpoints = Object.values(spec.paths).reduce(
    (n, p) => n + methods.filter((m) => p[m]).length,
    0,
  );
  const jump = [
    ['flow', x.flow.title],
    ['decisions', x.decisions.title],
    ['stack', x.stack.title],
    ['integrations', x.integrations.title],
    ['api', x.api.title],
    ['quality', x.quality.title],
    ['scale', x.scale.title],
  ];
  return {
    kind: 'tech',
    dark: true,
    title: x.title,
    description: x.lead,
    html: `
<section class="hero compact"><div class="wrap"><div class="hero-text"><h1>${x.title}</h1><p class="lead">${x.lead}</p></div>
<dl class="facts">${x.facts.map(([value, label]) => `<div><dt>${label}</dt><dd>${value.replace('{endpoints}', endpoints)}</dd></div>`).join('')}</dl></div>${theme.edge?.() ?? ''}</section>
<nav class="jump" aria-label="${t.onThisPage}"><div class="wrap">${jump.map(([id, label]) => `<a href="#${id}">${label}</a>`).join('')}</div></nav>

<section class="wrap block" id="flow"><header class="head"><h2>${x.flow.title}</h2><p>${x.flow.text}</p></header>
<div class="tracer" data-pause="${t.pause}" data-play="${t.play}">
<div class="tracer-tabs" role="tablist" aria-label="${x.flow.title}">${x.flow.flows.map((f, i) => `<button type="button" role="tab" id="tab-${i}" aria-controls="flow-${i}" aria-selected="${!i}">${f.name}</button>`).join('')}</div>
<div class="map" dir="ltr">${[0, 1, 2]
      .map(
        (column) =>
          `<div>${site.nodes
            .filter((n) => n.column === column)
            .map(
              (n) =>
                `<div class="node${n.optional ? ' optional' : ''}" data-node="${n.id}"><strong>${n.name}</strong><span dir="auto">${x.flow.nodes[n.id]}</span></div>`,
            )
            .join('')}</div>`,
      )
      .join('')}</div>
${x.flow.flows.map((f, i) => `<ol id="flow-${i}" role="tabpanel" aria-labelledby="tab-${i}"${i ? ' hidden' : ''}>${f.steps.map(([node, text]) => `<li data-node="${node}"><button type="button">${text}</button></li>`).join('')}</ol>`).join('')}
</div></section>

<section class="block tint" id="decisions"><div class="wrap"><header class="head"><h2>${x.decisions.title}</h2></header>
<div class="decisions">${x.decisions.items.map(([title, why, cost]) => `<article class="rise"><h3>${title}</h3><dl><dt>${t.why}</dt><dd>${why}</dd><dt>${t.cost}</dt><dd>${cost}</dd></dl></article>`).join('')}</div></div></section>

<section class="wrap block" id="stack"><header class="head"><h2>${x.stack.title}</h2></header>
<div class="stack">${site.stack.map(([names, key]) => `<div class="rise"><h3>${x.stack.parts[key][0]}</h3><p class="names" dir="ltr">${names.map((n) => `<b>${n}</b>`).join(' ')}</p><p>${x.stack.parts[key][1]}</p></div>`).join('')}</div></section>

<section class="block tint" id="integrations"><div class="wrap"><header class="head"><h2>${x.integrations.title}</h2></header>
<div class="integrations">${x.integrations.items.map(([name, text]) => `<div class="rise"><h3>${name}</h3><p>${text}</p></div>`).join('')}</div></div></section>

<section class="wrap block" id="api"><header class="head"><h2>${x.api.title}</h2><p>${x.api.text}</p></header>
<div class="sample">${terminal(t, highlight, site.sample.request)}<div class="code" dir="ltr"><pre><code>${highlight(site.sample.response, 'json')}</code></pre></div></div>
<p class="actions"><a class="button" href="{docs}/api-reference/">${t.apiTitle}</a><a class="button line" href="${github}/tree/main/examples">${t.groups.examples[0]}</a></p></section>

<section class="block tint" id="quality"><div class="wrap"><header class="head"><h2>${x.quality.title}</h2></header>
<ul class="ticks">${x.quality.items.map(([title, text]) => `<li class="rise"><strong>${title}</strong><span>${text}</span></li>`).join('')}</ul></div></section>

<section class="wrap block" id="scale"><header class="head"><h2>${x.scale.title}</h2><p>${x.scale.text}</p></header>
<ol class="stages">${x.scale.items.map(([title, text], i) => `<li class="rise" style="--n:${i + 1}"><h3>${title}</h3><p>${text}</p></li>`).join('')}</ol></section>

<nav class="next wrap" aria-label="${t.docs}"><a href="{docs}/"><span>${c.next.docs}</span>${arrow}</a><a href="{lang}/contribute/"><span>${c.next.contribute}</span>${arrow}</a></nav>`,
  };
}

export function contribute(ctx) {
  const { site, t, c, highlight, github } = ctx;
  const x = c.contribute;
  return {
    kind: 'contribute',
    dark: true,
    title: x.title,
    description: x.lead,
    html: `
<section class="hero compact"><div class="wrap"><div class="hero-text"><h1>${x.title}</h1><p class="lead">${x.lead}</p></div></div>${theme.edge?.() ?? ''}</section>
<section class="wrap block"><header class="head"><h2>${x.stepsTitle}</h2></header>
<ol class="path">${x.steps.map(([title, text], i) => `<li><div><h3>${title}</h3><p>${text}</p></div>${site.contributeCommands[i] ? terminal(t, highlight, site.contributeCommands[i]) : ''}</li>`).join('')}</ol></section>
<section class="block tint"><div class="wrap"><header class="head"><h2>${x.waysTitle}</h2></header>
<div class="ways">${x.ways.map(([title, text], i) => `<a class="rise" href="${site.wayLinks[i].replace('{github}', github)}"><h3>${title}</h3><p>${text}</p>${arrow}</a>`).join('')}</div></div></section>
<nav class="next wrap" aria-label="${t.docs}"><a href="{docs}/"><span>${c.next.docs}</span>${arrow}</a><a href="{lang}/tech/"><span>${c.next.tech}</span>${arrow}</a></nav>`,
  };
}

export function docsIndex(ctx) {
  const { site, t, c, rendered, escape } = ctx;
  const card = (id, title, text, sections = []) =>
    `<li><a href="{docs}/${id}/"><strong>${title}</strong><span>${text}</span></a>${sections.length ? `<ul class="hits" dir="ltr" lang="en">${sections.map((h) => `<li hidden><a href="{docs}/${id}/#${h.id}">${h.html}</a></li>`).join('')}</ul>` : ''}</li>`;
  return {
    kind: 'docs-index',
    dark: true,
    title: t.docs,
    description: t.docsLead,
    html: `
<section class="hero compact"><div class="wrap"><div class="hero-text"><h1>${t.docsTitle}</h1><p class="lead">${t.docsLead}</p>
<label class="search"><span class="sr">${t.search}</span><input type="search" id="search" placeholder="${escape(t.search)}" autocomplete="off"></label></div></div>${theme.edge?.() ?? ''}</section>
<div class="wrap block groups"><p class="empty" hidden role="status">${t.noResult}</p>
${site.docs
  .map(
    (group) =>
      `<section id="${group.id}"><header><h2>${t.groups[group.id][0]}</h2><p>${t.groups[group.id][1]}</p></header><ul class="cards">${group.id === 'reference' ? card('api-reference', t.apiTitle, t.apiDescription) : ''}${group.pages
        .map(([id]) => card(id, ...c.docs[id], rendered.get(id).headings))
        .join('')}</ul></section>`,
  )
  .join('\n')}</div>`,
  };
}

function sidebar({ site, t, c }, current) {
  return `<details class="side" open><summary>${t.docs}</summary><nav aria-label="${t.docs}">${site.docs
    .map(
      (g) =>
        `<strong>${t.groups[g.id][0]}</strong>${g.id === 'reference' ? `<a href="{docs}/api-reference/"${current === 'api-reference' ? ' aria-current="page"' : ''}>${t.apiTitle}</a>` : ''}${g.pages
          .map(
            ([id]) =>
              `<a href="{docs}/${id}/"${id === current ? ' aria-current="page"' : ''}>${c.docs[id][0]}</a>`,
          )
          .join('')}`,
    )
    .join('')}</nav></details>`;
}

export function guide(ctx, { id, source }) {
  const { code, t, c, rendered, guides, github } = ctx;
  const { html, headings, hasMermaid } = rendered.get(id);
  const order = [...guides.values()];
  const at = order.findIndex((g) => g.id === id);
  const near = (g, label, side) =>
    g
      ? `<a class="${side}" href="{docs}/${g.id}/"><small>${label}</small>${c.docs[g.id][0]}</a>`
      : '<span></span>';
  return {
    kind: 'guide',
    english: true,
    title: c.docs[id][0],
    description: c.docs[id][1],
    html: `<div class="wrap reader">${sidebar(ctx, id)}
<article>${code === 'en' ? '' : `<p class="notice">${t.englishOnly}</p>`}<div class="prose" lang="en" dir="ltr">${html}</div>
<p class="edit"><a href="${github}/edit/main/${source}">${t.edit}</a></p>
<nav class="around" aria-label="${t.docs}">${near(order[at - 1], t.previous, 'back')}${near(order[at + 1], t.next, 'on')}</nav></article>
${headings.length > 1 ? `<aside class="toc"><strong>${t.onThisPage}</strong><nav aria-label="${t.onThisPage}" dir="ltr" lang="en">${headings.map((h) => `<a class="d${h.depth}" href="#${h.id}">${h.html}</a>`).join('')}</nav></aside>` : '<span></span>'}</div>${hasMermaid ? '<script src="{assets}/mermaid.min.js" defer></script>' : ''}`,
  };
}

export function apiReference(ctx) {
  const { site, t, spec, escape, github } = ctx;
  const resolve = (node) => {
    let value = node;
    for (let i = 0; value?.$ref && i < 9; i++)
      value = value.$ref
        .slice(2)
        .split('/')
        .reduce((o, k) => o?.[k.replace(/~1/g, '/')], spec);
    return value ?? {};
  };
  const typeName = (schema, depth = 0) => {
    if (schema?.$ref && depth) return schema.$ref.split('/').pop();
    const s = resolve(schema);
    const any = s.anyOf ?? s.oneOf;
    if (any) return [...new Set(any.map((a) => typeName(a, 1)))].join(' | ');
    if (s.enum) return s.enum.map((v) => JSON.stringify(v)).join(' | ');
    if (s.const !== undefined) return JSON.stringify(s.const);
    if (s.type === 'array') return `${typeName(s.items, 1)}[]`;
    const type = Array.isArray(s.type) ? s.type.join(' | ') : s.type;
    return (
      (type ?? (s.properties || s.allOf ? 'object' : 'any')) + (s.format ? ` (${s.format})` : '')
    );
  };
  const fields = (schema) => {
    const s = resolve(schema);
    const parts = s.allOf ? s.allOf.map(resolve) : [s.type === 'array' ? resolve(s.items) : s];
    return parts.flatMap((p) =>
      Object.entries(p.properties ?? {}).map(([name, value]) => ({
        name,
        value,
        required: p.required?.includes(name),
      })),
    );
  };
  const plain = (text = '') => escape(String(text)).replace(/`([^`]+)`/g, '<code>$1</code>');
  const table = (rows) =>
    rows.length
      ? `<div class="scroll"><table>${rows.map((r) => `<tr><td><code>${escape(r.name)}</code>${r.required ? ` <em>${t.required}</em>` : ''}</td><td><code class="type">${escape(typeName(r.value, 1))}</code>${r.note ? ` ${plain(r.note)}` : ''}</td></tr>`).join('')}</table></div>`
      : '';
  const groups = new Map();
  for (const [path, item] of Object.entries(spec.paths))
    for (const method of ['get', 'post', 'put', 'patch', 'delete'])
      if (item[method]) {
        const op = item[method];
        const tag = op.tags?.[0] ?? 'other';
        if (!groups.has(tag)) groups.set(tag, []);
        groups.get(tag).push({ path, method, op, shared: item.parameters ?? [] });
      }
  const tagId = (tag) => `api-${tag.replace(/\W+/g, '-')}`;
  const publicRoute = (op) => {
    const security = op.security ?? spec.security ?? [];
    return !security.length || security.some((s) => !Object.keys(s).length);
  };
  const words = (id = '') =>
    id
      .replace(/^\w+Controller_/, '')
      .replace(/^maalem_\w+?_api_/, '')
      .replace(/_/g, ' ')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .toLowerCase();
  const operation = ({ path, method, op, shared }) => {
    const parameters = [...shared, ...(op.parameters ?? [])].map(resolve);
    const body = resolve(op.requestBody).content;
    const bodySchema = body && Object.values(body)[0]?.schema;
    return `<details class="op"><summary><b class="${method}">${method.toUpperCase()}</b><code>${escape(path)}</code><span>${plain(op.summary || words(op.operationId))}</span></summary><div>
<p class="${publicRoute(op) ? 'open' : 'locked'}">${publicRoute(op) ? t.open : t.signedIn}</p>${op.description ? `<p lang="en" dir="ltr">${plain(op.description)}</p>` : ''}
${parameters.length ? `<h4>${t.parameters}</h4>${table(parameters.map((p) => ({ name: p.name, value: p.schema, required: p.required, note: p.description })))}` : ''}
${bodySchema ? `<h4>${t.body}</h4>${table(fields(bodySchema)) || `<p><code>${escape(Object.keys(body)[0])}</code></p>`}` : ''}
<h4>${t.responses}</h4>${Object.entries(op.responses ?? {})
      .map(([status, value]) => {
        const r = resolve(value);
        const schema = r.content && Object.values(r.content)[0]?.schema;
        return `<p><b class="s${status[0]}">${status}</b> ${plain(r.description)}${schema ? ` <code class="type">${escape(typeName(schema, 1))}</code>` : ''}</p>${schema && status[0] === '2' ? table(fields(schema)) : ''}`;
      })
      .join('')}</div></details>`;
  };
  const tags = [...groups.keys()];
  const about = Object.fromEntries((spec.tags ?? []).map((tag) => [tag.name, tag.description]));
  return {
    kind: 'guide',
    english: true,
    title: t.apiTitle,
    description: t.apiDescription,
    html: `<div class="wrap reader">${sidebar(ctx, 'api-reference')}
<article><h1>${t.apiTitle}</h1><p class="lead">${t.apiLead}</p><p class="actions"><a class="button line" href="${github}/blob/main/${site.openapi}">${t.apiSpec}</a></p>
<div class="api" dir="ltr">${tags.map((tag) => `<section><h2 id="${tagId(tag)}">${tag}</h2>${about[tag] ? `<p>${plain(about[tag])}</p>` : ''}${groups.get(tag).map(operation).join('')}</section>`).join('')}</div></article>
<aside class="toc"><strong>${t.onThisPage}</strong><nav aria-label="${t.onThisPage}" dir="ltr">${tags.map((tag) => `<a href="#${tagId(tag)}">${tag}</a>`).join('')}</nav></aside></div>`,
  };
}

/** The site's root: goes to the reader's language, and lists the languages without JavaScript. */
export function chooser({ site, siteUrl, languages, content, escape }) {
  const c = content[site.defaultLang];
  return `<!doctype html>
<html lang="${site.defaultLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(`${c.name} · ${c.meta.title}`)}</title>
<meta name="description" content="${escape(c.meta.description)}">
<meta name="theme-color" content="${site.themeColor}">
<link rel="canonical" href="${siteUrl}/">
${languages.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${siteUrl}/${l.code}/">`).join('\n')}
<meta property="og:title" content="${escape(`${c.name} · ${c.meta.title}`)}">
<meta property="og:description" content="${escape(c.meta.description)}">
<meta property="og:image" content="${siteUrl}/assets/social.png">
<link rel="icon" type="image/svg+xml" href="assets/logo/${logoName(site.logo.icon)}">
<link rel="stylesheet" href="assets/site.css">
<script>
{
  const known = ${JSON.stringify(languages.map((l) => l.code))};
  let saved = null;
  try { saved = localStorage.getItem('site-lang'); } catch {}
  const wanted = [saved, ...navigator.languages.map((l) => l.slice(0, 2))].find((l) => known.includes(l));
  location.replace((wanted ?? '${site.defaultLang}') + '/' + location.hash);
}
</script>
</head>
<body class="chooser"><main><img src="assets/logo/${logoName(site.logo.dark)}" alt="${escape(c.name)}" height="72"><nav>${languages.map((l) => `<a class="button ghost" href="${l.code}/" lang="${l.code}">${l.name}</a>`).join('')}</nav></main></body>
</html>`;
}

export function notFound({ site, siteUrl, languages, ui, content, escape }) {
  return `<!doctype html>
<html lang="${site.defaultLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>404 · ${escape(content[site.defaultLang].name)}</title>
<meta name="robots" content="noindex">
<link rel="stylesheet" href="${siteUrl}/assets/site.css">
</head>
<body class="chooser"><main><h1>404</h1>${languages.map((l) => `<p lang="${l.code}" dir="${l.dir}">${ui[l.code].notFound} <a href="${siteUrl}/${l.code}/">${ui[l.code].home}</a></p>`).join('')}</main></body>
</html>`;
}
