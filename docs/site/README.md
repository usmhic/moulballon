# The project website

The site published to GitHub Pages: a presentation of the product, a technical section, every guide
of this repository and the API reference, in French, English, Arabic and Spanish. It is static HTML
made by a small Node script, with no framework.

```sh
npm ci
npm run dev      # http://localhost:4321, rebuilds when a file changes
npm run build    # writes dist/ and checks every link, picture and translation
```

`.github/workflows/pages.yml` builds it on each pull request that touches the documentation, and
publishes it when the change reaches `main`.

## What to change where

| To change                                | Edit                                              |
| ---------------------------------------- | ------------------------------------------------- |
| A guide                                  | The Markdown file in `docs/`, as usual            |
| Words of the presentation                | `content/fr.mjs`, `en.mjs`, `ar.mjs` and `es.mjs` |
| Guides in the menu, commands, tech names | `site.mjs`                                        |
| Colours, typefaces, opening animation    | `theme.css`, `theme.mjs`, `theme.js`              |
| Screenshots                              | `shots.mjs`, then `npm run screenshots`           |
| The address                              | See below                                         |

The build fails when a language lacks a text that another one has. The guides themselves are written
in English; on the other versions of the site their titles, summaries and menus are translated, and a
note says so.

The other files (`build.mjs`, `check.mjs`, `pages.mjs`, `ui.mjs`, `base.css`, `base.js`,
`screenshots.mjs` and this page) are the same in
[Moul Ballon](https://github.com/usmhic/moulballon), [Maalem](https://github.com/usmhic/maalem) and
[Lbeldi](https://github.com/usmhic/lbeldi). When you change one, copy it to the others.

## Screenshots

They are taken from the running app with its demo data, in the four languages. Start the app as
`shots.mjs` says, then:

```sh
npx playwright install chromium
npm run screenshots
```

## The address

The site is published at GitHub's own address, `https://usmhic.github.io/<repository>/`, which needs
no setting beyond **Settings → Pages → Source: GitHub Actions**.

To use a custom domain one day:

1. Put it in a file named `CNAME` at the root of the repository, not in this folder. The build copies
   it into the site and uses it for canonical links and the sitemap.
2. At your DNS provider, add a `CNAME` record from the domain to `usmhic.github.io`.
3. In **Settings → Pages**, enter it under **Custom domain** and, once the certificate is ready, tick
   **Enforce HTTPS**. Sites published by a workflow need this step: GitHub does not read the file.
