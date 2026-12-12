import {readFile} from 'node:fs/promises';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {defineConfig} from 'vite';
import {GalleryMosaic} from './src/EditorialGallery.jsx';

export default defineConfig({
  plugins: [{
    name: 'gallery-no-script-fallback',
    async transformIndexHtml() {
      const data = JSON.parse(await readFile(new URL('./public/data.json', import.meta.url), 'utf8'));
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
  }],
});
