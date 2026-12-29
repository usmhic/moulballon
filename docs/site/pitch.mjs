// Moul Ballon's pitch, laid out like a match day: a poster, three shirts, a line-up, a scoreboard and
// the two halves of a pitch.
import * as theme from './theme.mjs';
import { actions, figures, list, screens, sides, step } from './parts.mjs';

export const pitch = (ctx) => {
  const { site, c, t } = ctx;
  return `
<section class="poster"><div class="wrap"><h1>${c.hero.title}</h1>
<div class="poster-text"><p class="lead">${c.hero.lead}</p>${actions(ctx)}</div>${theme.hero()}</div></section>

<section class="problem wrap"><h2>${c.problem.title}</h2><p>${c.problem.text}</p></section>

<section class="who" id="who"><div class="wrap"><h2>${c.cases.title}</h2>
<div class="shirts">${c.cases.items.map(({ who, title, points }) => `<article><h3>${who}</h3><p>${title}</p>${list(points)}</article>`).join('')}</div></div></section>

<section class="lineup" id="how"><div class="wrap"><header class="head"><h2>${c.steps.title}</h2><p>${c.steps.lead}</p></header></div>
<ol tabindex="0">${c.steps.items.map(([title, text], i) => `<li>${step(ctx, i)}<h3>${title}</h3><p>${text}</p></li>`).join('')}</ol></section>

${sides(ctx)}

${screens(ctx)}

<section class="play" id="demo"><div class="wrap"><div class="play-text"><h2>${c.play.title}</h2><p>${c.play.text}</p></div>${theme.play(ctx)}</div></section>

<section class="wrap board-section"><h2>${c.market.title}</h2><dl class="board">${figures(ctx)}</dl></section>

<section class="wrap model" id="model"><header><h2>${c.model.title}</h2><p>${c.model.text}</p></header>
<ol>${c.model.items.map(([title, text]) => `<li><h3>${title}</h3><p>${text}</p></li>`).join('')}</ol></section>

<section class="today"><div class="wrap"><h2>${c.today.title}</h2>
<div class="halves">${[c.today.done, c.today.next].map(([title, items]) => `<div><h3>${title}</h3>${list(items)}</div>`).join('')}</div></div></section>

<section class="ask"><div class="wrap"><h2>${c.ask.title}</h2><p>${c.ask.text}</p><a class="button" href="${site.contact}">${t.contact}</a></div></section>`;
};
