// Package the same React components and PRISM data as a single, offline review file.
import { build } from 'esbuild';
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { createRequire } from 'node:module';

const read = path => readFileSync(path, 'utf8');
const file = path => readFileSync(path).toString('base64');
const pack = async (contents,platform) => {
  const result = await build({
    stdin: {contents, resolveDir:process.cwd(),loader:'tsx'},
    bundle:true, platform, write:false, jsx:'automatic', minify:true, charset:'utf8',
    define:{'process.env.NODE_ENV':'"production"'},
    legalComments:'inline',
    ...(platform==='node'?{format:'cjs',packages:'external'}:{format:'iife'}),
  });
  return result.outputFiles[0].text;
};

const config = await pack(`
  import {getFrameProps} from './src/lib/frame';
  import {getHomeProps} from './src/lib/home';
  import {getGallery} from './src/lib/gallery';
  module.exports = { gallery:getGallery(true), frame:getFrameProps(), home:getHomeProps(true) };
`, 'node');
const data={exports:{}};
new Function('require','module',config)(createRequire(import.meta.url),data);

data.exports.gallery = await data.exports.gallery;
const sidebar = process.argv.includes('--sidebar');
const root = realpathSync('public') + sep;
const formats = {'.jpg':'jpeg', '.jpeg':'jpeg', '.png':'png', '.webp':'webp', '.avif':'avif'};
for (const {author, features} of Object.values(data.exports.home.dataByLocale)) {
  if (sidebar) features.profile_layout = 'sidebar';
  if (!author.avatar || features.profile_layout !== 'sidebar') continue;
  const path = realpathSync(resolve(root, author.avatar.replace(/^\/+/, '')));
  const type = formats[extname(path).toLowerCase()];
  if (!path.startsWith(root) || !type) throw new Error('Use a JPG, PNG, WebP or AVIF portrait in public/');
  author.avatar = 'data:image/' + type + ';base64,' + file(path);
}

// Share each local PDF between publications and presentations.
const pdfs = {};
const pdfLink = /(?:\]\(|"(?:poster|slides)":")(\/(?:posters|slides)\/[\w./-]+\.pdf)(?=\)|")/gi;
for (const [, href] of JSON.stringify(data.exports.home).matchAll(pdfLink)) {
  if (href in pdfs) continue;
  const path = realpathSync(resolve(root, href.slice(1)));
  if (!path.startsWith(root) || extname(path).toLowerCase() !== '.pdf') {
    throw new Error('Expected a PDF in public/: ' + href);
  }
  pdfs[href] = file(path);
}

const app = await pack(`
  import Gallery from './src/components/pages/Gallery';
  import DynamicPageClient from './src/components/pages/DynamicPageClient';
  import Frame from './src/components/layout/Frame';
  import HomePageClient from './src/components/home/HomePageClient';
  import {createRoot} from 'react-dom/client';
  import {flushSync} from 'react-dom';
  const props = ${JSON.stringify(data.exports)};
  const urls = new Map();
  for (const [href, encoded] of Object.entries(${JSON.stringify(pdfs)})) {
    const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    urls.set(href, URL.createObjectURL(new Blob([bytes], {type:'application/pdf'})));
  }
  // Search can unmount a paper, so resolve its attachments before rendering.
  for (const {pagesToShow} of Object.values(props.home.dataByLocale)) {
    for (const page of pagesToShow) {
      for (const paper of page.publications || []) {
        for (const key of ['poster','slides']) {
          if (urls.has(paper[key])) paper[key] = urls.get(paper[key]);
        }
      }
    }
  }
  const root = createRoot(document.getElementById('root'));
  const pages = {};
  for (const menu of Object.values(props.frame.menus)) {
    for (const item of menu) {
      if (item.type === 'page') item.href = '#/' + item.target;
    }
  }
  for (const [locale, data] of Object.entries(props.home.dataByLocale)) {
    for (const page of data.pagesToShow) {
      if (page.type !== 'about') (pages[page.id] ??= {})[locale] = page;
    }
    data.pagesToShow = data.pagesToShow.filter(page => page.type === 'about' || page.type === 'publication');
  }
  function renderPage() {
    const slug = location.hash.slice(2);
    const gallery = slug === "photography";
    const page = Object.hasOwn(pages, slug) ? pages[slug] : null;
    flushSync(() => root.render(
      <Frame {...props.frame} path={gallery || page ? location.hash : '#/about'}
        navigate={href => { location.hash = href; }}>
        {gallery ? <Gallery {...props.gallery}/> : page ? <DynamicPageClient key={slug} dataByLocale={page} defaultLocale={props.home.defaultLocale}/>
              : <HomePageClient {...props.home} previewPhoto/>}
      </Frame>
    ));
    // Markdown filters blob URLs, so resolve those links after rendering.
    for (const link of document.querySelectorAll('.chronicle a[href]')) {
      const url = urls.get(link.getAttribute('href'));
      if (url) {
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener';
      }
    }
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', renderPage);
  renderPage();
`, 'browser');

const css = (read('src/app/globals.css') + '\n' + read('src/app/photography/atlas.css')).replace(/\/fonts\/[\w-]+\.woff2/g,
  path => 'data:font/woff2;base64,' + file('public' + path));
const license = ['LICENSE','public/fonts/OFL.txt','public/fonts/OFL-inter.txt',
  'public/fonts/OFL-ibm-plex-mono.txt'].map(read).join('\n');
const title = data.exports.frame.name.replaceAll('&','&amp;').replaceAll('<','&lt;');
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<link rel="icon" href="data:image/svg+xml;base64,${file('public/favicon.svg')}">
<style>/* ${license} */
${css}</style></head><body><div id="root"></div>
<script>${app}</script>
</body></html>`;
const outArg = process.argv.find(arg => arg.startsWith('--out='));
const output = outArg ? outArg.slice('--out='.length) : 'preview.html';
writeFileSync(output,html);
console.log(output, Buffer.byteLength(html),'bytes');
