# Centrale Nantes Formula Student — Website

Multi-page static website prototype for **Centrale Nantes Formula Student (CNFS)**, the student motorsport team at Centrale Nantes. The project introduces the team, explains Formula Student, presents the racing project and gives partners a route to get in touch.

**Status:** Website prototype / development repository. This repository contains a static site; it is not a vehicle simulation or race-car control system.

## What is included

- Landing page and dedicated About, Formula Student, Project, Partners and Contact pages
- Events and News page files are included in the source; their navigation entries are currently hidden
- Responsive HTML/CSS layouts, custom visual design and frontend interactions
- Asset folders for media, CSS and JavaScript
- A small, dependency-free Node.js script that copies the source into `dist/` and performs basic CSS/JS size reduction

## Quick start

**Requirements:** Node.js and npm. `npm start` uses `npx serve`, which may download the `serve` package on first use.

```bash
git clone https://github.com/theoseleve-glitch/CNFS_website.git
cd CNFS_website
npm start
```

Open **http://localhost:3000**.

To generate static distributable files:

```bash
npm run build
```

The build script writes to `dist/`. You can serve that folder with any static web server, or inspect `dist/index.html` and its companion pages. The project does not require a database or API server.

## Production domain and CMS

The static source above is separate from the live CMS deployment at
`cnfs-website.pages.dev`. The CMS source is on `feat/cms-phase1-data-layer`.

Cloudflare Workers Builds deploys this repository's `main` branch to the `cnfs`
Worker. The root `wrangler.jsonc` explicitly selects
`workers/cnfs-apex/proxy.mjs`, which forwards the public domain to the existing
Pages deployment, including `/admin/login` and `/api/*`.

The production deploy command is `npx wrangler deploy`, from the repository
root. Do not add `--assets src`, `--assets dist`, or a static-assets configuration
to this Worker: static files can take priority over the CMS and freeze public
pages at build time. Keep the existing domain triggers managed in Cloudflare;
the configuration deliberately does not declare replacement routes.

The Pages application's database, session secret and uploaded images remain
managed by that Pages project. Deploying this proxy does not migrate or seed
the CMS database.

Run the proxy regression checks with:

```bash
node --test tests/apex-proxy.test.mjs
```

## Project structure

```text
src/
  index.html             Landing page
  about.html             Team introduction
  formula-student.html   Competition explainer
  project.html           The vehicle project
  partners.html          Partner information
  events.html            Events
  news.html              News
  contact.html           Contact
  css/                   Styles
  js/                    Frontend scripts
  assets/                Static media
scripts/
  build.js               Static production build
  *.py                   Content and animation development helpers
```

## Build and quality checks

```bash
npm run build
```

A minimal GitHub Actions workflow runs this build on pushes and pull requests. Note that the build script uses lightweight, regular-expression-based transformations rather than a full JavaScript parser/minifier; production bundles should be manually reviewed where JavaScript syntax could be affected.

## How to contribute

Please open an issue explaining the change and expected behavior before submitting larger modifications. When opening a pull request, include before/after screenshots for visual changes, explain how you tested the pages and keep external links and images accessible.

## Scope and attribution

This is a technical website project associated with CNFS. Team marks, imagery and third-party assets may have separate ownership or usage requirements. Consult the project maintainers before reusing them, even when reading or adapting the source code.
