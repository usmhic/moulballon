// Pieces of HTML shared by the pitch and the technical pages.
export const arrow =
  '<svg class="arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

export const phone = (src, alt) =>
  `<span class="phone"><img src="{assets}/shots/${src}.webp" alt="${alt}" width="780" height="1688" loading="lazy" decoding="async"></span>`;

/** The app on a tablet in the dark, and on a phone in the light. */
export const screens = ({ site, code, c }) =>
  `<section class="screens"><div class="wrap"><div><h2>${c.screens.title}</h2><p>${c.screens.text}</p>${list(c.screens.points)}</div>
<div class="devices"><span class="tablet"><img src="{assets}/shots/${code}/tablet-home.webp" alt="" width="1600" height="1000" loading="lazy" decoding="async"></span>${phone(`${code}/${site.steps[0]}`, '')}</div></div></section>`;

/** What each side has to work with: a web page and, when they have one, their version of the app. */
export const sides = ({ site, code, c }) =>
  `<section class="sides" id="sides"><div class="wrap"><header class="head"><h2>${c.sides.title}</h2><p>${c.sides.lead}</p></header></div>
${c.sides.items
  .map(([title, text, points], i) => {
    const { page, app } = site.sides[i];
    return `<article class="wrap"><div><h3>${title}</h3><p>${text}</p>${list(points)}</div>
<div class="${app ? 'devices' : 'alone'}"><span class="window"><img src="{assets}/shots/${code}/${page}.webp" alt="" width="1920" height="1200" loading="lazy" decoding="async"></span>${app ? phone(`${code}/${app}`, '') : ''}</div></article>`;
  })
  .join('')}</section>`;

export const terminal = ({ copy, copied }, highlight, code, lang = 'sh') =>
  `<div class="code terminal${lang === 'text' ? ' prompt' : ''}" dir="ltr"><button type="button" class="copy" data-copied="${copied}">${copy}</button><pre><code>${highlight(code, lang)}</code></pre></div>`;

/** The two buttons that open every pitch: see it, or write to the people behind it. */
export const actions = ({ site, c, t }) =>
  `<p class="actions"><a class="button accent" href="#how">${c.hero.cta}</a><a class="button ghost" href="${site.contact}">${t.contact}</a></p>`;

/** A walkthrough step's screenshot, described by its title. */
export const step = ({ site, code, c, t, escape }, i) =>
  phone(`${code}/${site.steps[i]}`, escape(`${t.screen} ${c.steps.items[i][0]}`));

/** Figures of the market, each with a link to where it was published. */
export const figures = ({ site, c, t }) =>
  site.market
    .map(
      ([source, href], i) =>
        `<div class="figure"><dt>${c.market.items[i]}<a href="${href}"><span class="sr">${t.sourceOf}</span> ${source}</a></dt><dd><bdi>${c.market.values[i]}</bdi></dd></div>`,
    )
    .join('');

export const list = (items) => `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`;
