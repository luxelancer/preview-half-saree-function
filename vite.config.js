import {readFile} from 'node:fs/promises';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {defineConfig} from 'vite';
import {GalleryMosaic} from './src/EditorialGallery.jsx';
import {contours} from './src/vinayakaContours.js';
import {calendarEvents, calendarFile, calendarPath, prepareInvitation} from './src/event.js';

const readData = async () => JSON.parse(await readFile(new URL('./public/data.json', import.meta.url), 'utf8'));

function sharePreview({share}, productionUrl, title) {
  const imagePath = '/art/invitation-preview.jpg';
  const imageUrl = productionUrl ? new URL(imagePath, productionUrl).href : imagePath;
  const description = `${share.welcome.te} ${share.welcome.en}`;
  const imageAlt = 'Geethanvitha in a green and burgundy half saree beside a gold welcome message.';
  const openGraph = {
    type: 'website', title, description, locale: 'te_IN', 'locale:alternate': 'en_IN',
    ...(productionUrl && {url: new URL('/', productionUrl).href}),
    image: imageUrl, 'image:type': 'image/jpeg', 'image:width': '1200', 'image:height': '630',
    'image:alt': imageAlt,
  };
  const twitter = {card: 'summary_large_image', title, description, image: imageUrl, 'image:alt': imageAlt};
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
    async transformIndexHtml(html) {
      const {SITE_URL, VERCEL_PROJECT_PRODUCTION_URL, VERCEL_URL} = process.env;
      const host = VERCEL_PROJECT_PRODUCTION_URL || VERCEL_URL;
      const productionUrl = SITE_URL || (host && `https://${host}`);
      return sharePreview(await readData(), productionUrl, html.match(/<title>([^<]+)<\/title>/)[1]);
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
