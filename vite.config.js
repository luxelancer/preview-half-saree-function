import {readFile} from 'node:fs/promises';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {defineConfig} from 'vite';
import {GalleryMosaic} from './src/EditorialGallery.jsx';
import {calendarEvents, calendarFile, calendarPath, prepareInvitation} from './src/event.js';

const readData = async () => JSON.parse(await readFile(new URL('./public/data.json', import.meta.url), 'utf8'));

// One .ics per language, holding every event. A real file (not one made in the page) is what lets
// iPhones open it straight into Calendar, and it also works inside in-app browsers.
async function calendarFiles() {
  const {event, copy} = prepareInvitation(await readData());
  return ['te', 'en'].map(lang => ({path: calendarPath(lang), body: calendarFile(calendarEvents(event, copy, lang))}));
}

export default defineConfig({
  plugins: [{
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
        children: renderToStaticMarkup(createElement('div', {className: 'gallery-static'}, gallery)),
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
