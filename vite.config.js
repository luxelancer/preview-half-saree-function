import PaperBackground from './src/PaperBackground.jsx';
import {stat, readFile} from 'node:fs/promises';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {defineConfig} from 'vite';
import {GalleryMosaic} from './src/EditorialGallery.jsx';
import {contours} from './src/vinayakaContours.js';
import {bilingualTitle, calendarEvents, calendarFile, calendarPath, prepareInvitation} from './src/event.js';

const readData = async () => JSON.parse(await readFile(new URL('./public/data.json', import.meta.url), 'utf8'));

const escapeHtml = text => text.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
const imageTypes = {jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp'};

// Every detail of the invitation comes from public/data.json: the title, the description and the preview picture.
function sharePreview({share}, productionUrl, title) {
  const {image} = share;
  const imageUrl = productionUrl ? new URL(image.src, productionUrl).href : image.src;
  const description = `${share.welcome.te} ${share.welcome.en}`;
  const openGraph = {
    type: 'website', title, description, locale: 'te_IN', 'locale:alternate': 'en_IN',
    ...(productionUrl && {url: new URL('/', productionUrl).href}),
    image: imageUrl, 'image:type': imageTypes[image.src.split('.').pop().toLowerCase()],
    'image:width': String(image.width), 'image:height': String(image.height), 'image:alt': image.alt,
  };
  const twitter = {card: 'summary_large_image', title, description, image: imageUrl, 'image:alt': image.alt};
  // At the end of <head>, after <meta charset>, which must stay within the page's first 1024 bytes.
  return [
    {tag: 'meta', attrs: {name: 'description', content: description}},
    ...Object.entries(openGraph).map(([key, content]) =>
      ({tag: 'meta', attrs: {property: `og:${key}`, content}})),
    ...Object.entries(twitter).map(([key, content]) =>
      ({tag: 'meta', attrs: {name: `twitter:${key}`, content}})),
  ].map(tag => ({...tag, injectTo: 'head'}));
}

// One .ics per language, holding every event. A real file (not one made in the page) is what lets
// iPhones open it straight into Calendar, and it also works inside in-app browsers.
async function calendarFiles() {
  const {event, copy} = prepareInvitation(await readData());
  return ['te', 'en'].map(lang => ({path: calendarPath(lang), body: calendarFile(calendarEvents(event, copy, lang))}));
}

export default defineConfig({
  plugins: [{
    name: 'invitation-share-preview',
    async buildStart() {
      const data = await readData();
      const photos = [...(data.gallery?.photos || []), data.portrait, data.share.image].filter(Boolean);
      const paths = photos.flatMap(photo => [photo.src, photo.preview, ...(photo.sources || []).map(item => item.src)]);
      paths.push(data.celebrantPhoto);
      for (const path of new Set(paths.filter(Boolean))) {
        const url = new URL(path, 'https://invite.test/');
        if (url.origin !== 'https://invite.test') continue;
        const file = new URL('./public' + url.pathname, import.meta.url);
        if (!(await stat(file).catch(() => null))?.isFile()) this.error('Missing invitation image ' + path);
      }
    },
    async transformIndexHtml(html, {server}) {
      // Link previews (WhatsApp and the like) need the picture's full address: the invitation's own address from
      // data.json (share.url) unless SITE_URL is set for the build, else Vercel's production domain.
      const {SITE_URL, VERCEL_PROJECT_PRODUCTION_URL, VERCEL_URL} = process.env;
      const host = process.env.VERCEL_ENV === 'preview' ? VERCEL_URL : VERCEL_PROJECT_PRODUCTION_URL || VERCEL_URL;
      const data = await readData();
      const productionUrl = SITE_URL || data.share.url || (host && `https://${host}`);
      if (!productionUrl && !server) {
        console.warn('\nSet share.url in public/data.json (or the SITE_URL environment variable) to the invitation\'s address '
          + '(https://…), or link previews will show no picture.\n');
      }
      const title = 'Demo · ' + bilingualTitle(data.copy);
      return {
        html: html.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`),
        tags: sharePreview(data, productionUrl, title),
      };
    },
  }, {
    name: 'gallery-no-script-fallback',
    async transformIndexHtml() {
      const data = await readData();
      if (!(data.gallery?.photos?.length >= 4 && data.copy.te.gallery)) return;

      const gallery = createElement(GalleryMosaic, {
        photos: data.gallery.photos, copy: data.copy.te.gallery, lang: 'te',
      });
      return [{
        tag: 'noscript',
        injectTo: 'body-prepend',
        children: renderToStaticMarkup(createElement('div', {className: 'gallery-static'},
          createElement(PaperBackground),
          createElement('svg', {viewBox: '298 62 646 870', width: 120, height: 162,
            style: {display: 'block', margin: '0 auto'}, 'aria-hidden': true},
            createElement('clipPath', {id: 'static-vinayaka'},
              ...Object.values(contours).map(d => createElement('path', {d, clipRule: 'evenodd'}))),
            createElement('image', {href: '/art/vinayaka-line.webp', x: 298, y: 62, width: 646, height: 870,
              clipPath: 'url(#static-vinayaka)'})), gallery)),
      }];
    },
  }, {
    name: 'calendar-files',
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const file = (await calendarFiles()).find(({path}) => request.url?.split('?')[0] === path);
        if (!file) return next();
        response.setHeader('Content-Type', 'text/calendar; charset=utf-8');
        response.end(file.body);
      });
    },
    async generateBundle() {
      for (const {path, body} of await calendarFiles()) {
        this.emitFile({type: 'asset', fileName: path.slice(1), source: body});
      }
    },
  }],
});
