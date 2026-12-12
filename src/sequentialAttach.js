import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';

// Sequential square-tile assembly, scrubbed by the scroll.
//
// Each photo is cut into square tiles (6 × 8 for a 3 : 4 photo; 4 × 6 for the 2 : 3 photos on phones). Every tile
// shows its own fragment of the photo: the photo's own file as the tile's background, sized to the whole photo
// (cropped to the frame around the photo's focal point, as the <img> is with object-position) and positioned at the
// tile's row and column. The tiles start faint, lowered, fanned out and tilted, and travel to their places in
// reading order (row by row, left to right) as the guest scrolls. Each row of photos has one scroll trigger, from
// when the row's top reaches 85% of the screen to when its middle reaches 45%, smoothed (scrub: 1.2); the photos in
// a row start one after another. Scrolling back reverses it. Nothing is played on its own.
//
// Once every tile of a photo is in place, the real photo shows and its tiles hide, so the finished photo has no seams;
// scrolling back brings the tiles back. Only transform and opacity are written, straight to the tiles' styles, and
// the tiles are promoted to their own layers only while they move. With reduced motion there are no tiles.
//
// Reference choreography, for tile `order` (0 to 1 in reading order) of photo `index` in its row, at progress p:
//   q = smoothstep(clamp((p - index * .1 - order * .33) / .47, 0, 1))
//   x = (column - (columns - 1) / 2) * 23 * (1 - q)     y = 90 * (1 - q)
//   rotation = ±5° * (1 - q), alternating like a chessboard    scale = .8 + .2q    opacity = .12 + .88q
gsap.registerPlugin(ScrollTrigger);

const GRIDS = {wide: {columns: 6, rows: 8}, narrow: {columns: 4, rows: 6}};
const SPREAD = 23;          // px per column from the centre at the start, on a frame at least SPREAD_WIDTH wide
const SPREAD_WIDTH = 360;   // narrower frames fan out proportionally less, so nothing reaches past the screen
const DROP = 90;            // px the tiles start below their places
const TILT = 5;             // degrees
const PHOTO_STAGGER = .1, TILE_STAGGER = .33, TILE_SPAN = .47;

const clamp = value => Math.min(1, Math.max(0, value));

// object-position, e.g. "50% 26%", as fractions; anything else is centred.
function focus(position) {
  const [x = '50%', y = '50%'] = (position || '').trim().split(/\s+/);
  const share = value => value.endsWith('%') ? parseFloat(value) / 100 : .5;
  return [share(x), share(y)];
}

// Cuts one photo frame into its tiles. The <img> stays as the finished photo.
function cut(frame, columns, rows) {
  const image = frame.querySelector('img');
  const pieces = document.createElement('span');
  pieces.className = 'gallery-pieces';
  pieces.setAttribute('aria-hidden', 'true');
  pieces.style.setProperty('--columns', columns);
  pieces.style.setProperty('--rows', rows);

  // The photo's size in tiles, covering the grid, and where the grid sits on it (the focal point).
  const ratio = (Number(image.getAttribute('height')) || 4) / (Number(image.getAttribute('width')) || 3);
  let wide = columns, tall = columns * ratio;
  if (tall < rows) { tall = rows; wide = rows / ratio; }
  const [fx, fy] = focus(image.style.objectPosition);
  const left = (wide - columns) * fx, top = (tall - rows) * fy;
  pieces.style.setProperty('--size', `${wide * 100}% ${tall * 100}%`);

  const tiles = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const element = document.createElement('i');
      // background-position p% lines up p% of the photo with p% of the tile: p = offset / (photo - tile).
      const x = wide > 1 ? (column + left) / (wide - 1) * 100 : 0;
      const y = tall > 1 ? (row + top) / (tall - 1) * 100 : 0;
      element.style.backgroundPosition = `${x.toFixed(4)}% ${y.toFixed(4)}%`;
      pieces.append(element);
      tiles.push({
        element, q: -1,
        order: (row * columns + column) / (rows * columns - 1),
        offset: column - (columns - 1) / 2,
        tilt: (row + column) % 2 ? TILT : -TILT,
      });
    }
  }
  frame.append(pieces);

  // The tiles use the very file the <img> chose (srcset), once it has loaded, so nothing downloads twice.
  const paint = () => {
    if (image.currentSrc) pieces.style.setProperty('--photo', `url("${image.currentSrc.replace(/"/g, '%22')}")`);
  };
  if (image.complete && image.naturalWidth) paint();
  else image.addEventListener('load', paint, {once: true});

  return {frame, image, pieces, tiles, paint, whole: false, moving: false, width: frame.clientWidth};
}

function draw(photo, progress, index) {
  const spread = SPREAD * Math.min(1, photo.width / SPREAD_WIDTH);
  let whole = true, started = false;
  for (const tile of photo.tiles) {
    let q = clamp((progress - index * PHOTO_STAGGER - tile.order * TILE_STAGGER) / TILE_SPAN);
    q = q * q * (3 - 2 * q);
    if (q < 1) whole = false;
    if (q > 0) started = true;
    if (q === tile.q) continue;
    tile.q = q;
    const rest = 1 - q;
    tile.element.style.transform = `translate3d(${(tile.offset * spread * rest).toFixed(2)}px,${(DROP * rest).toFixed(2)}px,0)`
      + ` rotate(${(tile.tilt * rest).toFixed(3)}deg) scale(${(.8 + .2 * q).toFixed(4)})`;
    tile.element.style.opacity = (.12 + .88 * q).toFixed(4);
  }
  if (whole !== photo.whole) {
    photo.whole = whole;
    photo.frame.toggleAttribute('data-whole', whole);
  }
  const moving = started && !whole;
  if (moving !== photo.moving) {
    photo.moving = moving;
    photo.pieces.classList.toggle('is-moving', moving);
  }
}

// The photos in reading order, grouped by the row of the layout they sit on.
function rowsOf(photos) {
  const rows = [];
  for (const photo of photos) {
    const top = Math.round(photo.frame.getBoundingClientRect().top + window.scrollY);
    const row = rows.find(item => Math.abs(item.top - top) < 4);
    if (row) row.photos.push(photo); else rows.push({top, photos: [photo]});
  }
  return rows.map(row => row.photos);
}

// Sets the assembly up on a gallery section and returns a function that removes it completely.
export function attachGallery(section) {
  const media = gsap.matchMedia();
  media.add({
    narrow: '(max-width: 670px)',
    wide: '(min-width: 671px)',
    still: '(prefers-reduced-motion: reduce)',
  }, context => {
    const {narrow, still} = context.conditions;
    if (still) return undefined;
    const {columns, rows} = narrow ? GRIDS.narrow : GRIDS.wide;
    const photos = [...section.querySelectorAll('.gallery-frame')].map(frame => cut(frame, columns, rows));
    section.dataset.attach = '';

    const measure = () => photos.forEach(photo => { photo.width = photo.frame.clientWidth; });
    ScrollTrigger.addEventListener('refreshInit', measure);

    for (const group of rowsOf(photos)) {
      const state = {progress: 0};
      const render = () => group.forEach((photo, index) => draw(photo, state.progress, index));
      render();
      gsap.to(state, {
        progress: 1, ease: 'none', onUpdate: render,
        scrollTrigger: {trigger: group[0].frame, start: 'top 85%', end: 'center 45%', scrub: 1.2},
      });
    }

    // The page above the gallery can still change height (fonts, pictures, panels fitting their text), which would
    // leave the triggers' positions stale: refresh them when it does.
    let wait = 0;
    const resized = new ResizeObserver(() => {
      clearTimeout(wait);
      wait = setTimeout(() => ScrollTrigger.refresh(), 150);
    });
    resized.observe(document.body);

    return () => {
      clearTimeout(wait);
      resized.disconnect();
      ScrollTrigger.removeEventListener('refreshInit', measure);
      for (const photo of photos) {
        photo.image.removeEventListener('load', photo.paint);
        photo.pieces.remove();
        photo.frame.removeAttribute('data-whole');
      }
      delete section.dataset.attach;
    };
  });
  return () => media.revert();
}
