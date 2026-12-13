// The carved peacock-and-lotus pattern on the ceremony panel. It comes in fourteen shapes, from 1:3 to 7:3, each within
// about 15% of the next (public/art/panel-pattern-<shape>.webp and panel-glint-<shape>.webp, baked by
// tools/bake_panel_pattern.py, which also measures each picture's empty centre into panelPatternShapes.js). The panel
// uses the shape closest to the carving's space (the panel between its borders, see .detail-relief), and its details
// are placed inside the picture's empty centre:
//
// 1. Every block of details (the heading, the lotus, the date, the time and the dividers) is measured by its ink: the
//    text and icons themselves, not their full-width boxes.
// 2. The details may move up or down (--content-shift) as long as they stay clear of the ribbons.
// Of the positions that fit, the one nearest the middle of the empty centre is used.
// 3. The whole carving always shows: it is never enlarged past the panel, only stretched a little towards the panel's
//    shape (MAX_STRETCH) and, past that, cropped as little as it must be. So the details are fitted to the carving, not
//    the carving to the details. The empty centre is an oval, narrowest at the top and bottom. Until no text touches
//    the carving: the panel grows at the bottom (--pattern-room, at most GROWTH), which makes the carving's space
//    taller, so a taller shape with a taller empty centre fits it; a heading much wider than the oval wraps onto
//    balanced lines, then is scaled down on one line (to 88%, at most MIN_HEADING_SCALE); the date and time never wrap:
//    a line still too wide is scaled down a little (zoom, never below MIN_SCALE). Both orders are tried, growing the
//    panel first or fitting the text first, and the cheaper is kept (see cost).
import {PATTERNS} from './panelPatternShapes.js';

// How far a picture may be stretched to fit a panel whose shape falls between two pictures. Past this the picture is
// cropped instead: evenly from both sides, or from the bottom only, so the birds and flowers along its top edge always
// show whole below the border and never look squashed.
const MAX_STRETCH = 1.1;
const GROWTH = .6;         // the panel may grow by up to 60% of its natural height
const MIN_SCALE = .8;      // a block too wide for the oval even when wrapped is scaled down to at most this
const MIN_HEADING_SCALE = .7;   // headings are large, so one can go further (a long Telugu word cannot wrap)
const MIN_WRAP = .75;      // wrapped text keeps at least this share of its one-line width
const PASSES = 8;          // place, narrow, place again: at most this many rounds
const BRUSH = 0;           // text never reaches into the carving (the measured empty centre already keeps a margin)
const CROP_ROOM = .15;     // the panel may grow by up to 15% more than its text needs, to show the carving whole
const ROOM_STEP = 6;       // px
const SHIFT_STEP = 3;      // px

function pickPattern(aspect) {
  let best = PATTERNS[0];
  for (const pattern of PATTERNS)
    if (Math.abs(Math.log(pattern.aspect / aspect)) < Math.abs(Math.log(best.aspect / aspect))) best = pattern;
  return best;
}

// Size a picture of shape `aspect` to cover a box of w × h: stretched up to MAX_STRETCH towards the box's shape, then
// scaled to cover it. Returns the drawn width and height.
function coverSize(aspect, w, h) {
  const box = w / h;
  const stretch = Math.min(MAX_STRETCH, Math.max(1 / MAX_STRETCH, box / aspect));
  const drawn = aspect * stretch;
  return drawn > box ? [h * drawn, h] : [w, w / drawn];
}

// The text and icons of an element, as one rectangle.
function ink(el) {
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  const add = r => {
    if (!r.width || !r.height) return;
    left = Math.min(left, r.left); right = Math.max(right, r.right);
    top = Math.min(top, r.top); bottom = Math.max(bottom, r.bottom);
  };
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  const range = document.createRange();
  for (let node = walker.currentNode; node; node = walker.nextNode()) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (!node.textContent.trim()) continue;
      range.selectNodeContents(node);
      add(range.getBoundingClientRect());
    } else if (node === el ? getComputedStyle(node).backgroundImage !== 'none' && !el.matches('.info, .section-name')
      : node.matches('svg, img, a, i') || getComputedStyle(node).backgroundImage !== 'none') {
      add(node.getBoundingClientRect());
    }
  }
  return left < right ? {left, right, top, bottom} : null;
}

// How far a set of blocks pokes out of the picture's empty centre, in px summed over the picture's bands (0 when all
// of them are inside, give or take `brush` px on each side), for a picture drawn at x, y with size w × h and the
// details moved down by `shift`.
function overflow(blocks, spans, x, y, w, h, shift, brush = 0) {
  let total = 0;
  const bands = spans.length;
  for (const block of blocks) {
    const first = Math.floor((block.top + shift - y) / h * bands);
    const last = Math.ceil((block.bottom + shift - y) / h * bands) - 1;
    for (let band = Math.max(0, first); band <= Math.min(bands - 1, last); band++) {
      const [l, r] = spans[band];
      total += r > l
        ? Math.max(0, x + l * w - block.left - brush) + Math.max(0, block.right - x - r * w - brush)
        : block.right - block.left;
    }
  }
  return total;
}

// Lay the pattern over one panel and place its details. Returns a cleanup function.
export function fitPanelPattern(card) {
  const relief = card.querySelector('.detail-relief');
  const inner = card.querySelector('.detail-inner');
  const parts = () => [inner.querySelector('.section-name'), inner.querySelector('.heading-lotus'),
    ...inner.querySelectorAll('.info-grid > *')].filter(Boolean);
  let shift = 0, room = 0;

  // The best placement of the details as they are laid out now (see steps 1-3), or null.
  const place = growth => {
    const cardBox = card.getBoundingClientRect();
    const width = cardBox.width;
    const natural = cardBox.height - room;
    if (!width || natural <= 0) return null;
    // The carving's space: below the border at the top of the panel and above the one at its bottom.
    const art = relief.getBoundingClientRect();
    const artTop = art.top - cardBox.top, artBottom = cardBox.bottom - art.bottom;

    // The details where they are laid out, without the current shift, in the card's coordinates.
    const els = parts();
    const blocks = els.map(el => [el, ink(el)]).filter(([, r]) => r).map(([el, r]) => ({
      el, left: r.left - cardBox.left, right: r.right - cardBox.left,   // 3px above and below: a block on the
      top: r.top - cardBox.top - shift - 3, bottom: r.bottom - cardBox.top - shift + 3,   // edge of a band counts it
    }));
    if (!blocks.length) return null;
    const top = Math.min(...blocks.map(b => b.top)), bottom = Math.max(...blocks.map(b => b.bottom));
    const style = getComputedStyle(inner);
    const clearTop = parseFloat(style.paddingTop), clearBottom = parseFloat(style.paddingBottom);

    // The best placement for the panel grown by `extra` px: the shifts are tried coarsely, then finely around the best.
    const at = extra => {
      const height = natural + extra;
      const space = height - artTop - artBottom;
      if (space <= 0) return null;
      const pattern = pickPattern(width / space);
      const [w, h] = coverSize(pattern.aspect, width, space);
      const x = (width - w) / 2, y = artTop;   // in the card's coordinates: centred across, from the top
      const low = clearTop - top, high = height - clearBottom - bottom;   // shifts that keep clear of the ribbons
      const middle = y + pattern.middle * h - (top + bottom) / 2;          // the shift that centres the details
      const crop = (w - width) + Math.max(0, h - space);   // px of carving cut off at the sides and the bottom
      let found = null;
      const tryShift = s => {
        const miss = overflow(blocks, pattern.spans, x, y, w, h, s, width * BRUSH);
        // Prefer: fewer px outside the empty centre, then less carving cut off, then a shorter panel, then details
        // nearer its middle.
        const score = miss * 1000 + crop * 4 + extra * 2 + Math.abs(s - middle);
        if (!found || score < found.score) found = {score, miss, extra, s, pattern, w, h, x, y};
      };
      if (low > high) {
        tryShift((low + high) / 2);
      } else {
        for (let s = low; s <= high; s += 4 * SHIFT_STEP) tryShift(s);
        const near = found.s;
        for (let s = Math.max(low, near - 3 * SHIFT_STEP); s <= Math.min(high, near + 3 * SHIFT_STEP); s += SHIFT_STEP) tryShift(s);
      }
      return found;
    };

    // The shortest panel that fits, or a little taller if that shows the carving whole: heights are tried coarsely
    // up to CROP_ROOM past the first that fits, then finely around the best.
    let best = null;
    const consider = extra => {
      const found = at(extra);
      if (found && (!best || found.score < best.score)) best = found;
      return found;
    };
    const limit = natural * growth, coarse = 4 * ROOM_STEP;
    let stop = limit;
    for (let extra = 0; extra <= stop; extra += coarse) {
      const found = consider(extra);
      if (!found) return null;
      if (found.miss === 0 && stop === limit) stop = Math.min(limit, extra + natural * CROP_ROOM);
    }
    if (!best) return null;
    const near = best.extra;
    for (let finer = Math.max(0, near - coarse + ROOM_STEP); finer < Math.min(limit, near + coarse); finer += ROOM_STEP)
      if (finer !== near) consider(finer);
    return best && {...best, blocks, width, artTop};
  };

  // Step 4: narrow (then, if need be, scale down) each block that is wider than the oval where it sits. The details
  // are centred, so a block fits when half its width fits on each side of the panel's centre. Returns whether
  // anything changed.
  const narrow = ({blocks, pattern, x, y, w, h, s, width}, shrink) => {
    const bands = pattern.spans.length, centre = width / 2, brush = width * BRUSH;
    let changed = false;
    for (const block of blocks) {
      const first = Math.max(0, Math.floor((block.top + s - y) / h * bands));
      const last = Math.min(bands - 1, Math.ceil((block.bottom + s - y) / h * bands) - 1);
      let half = Infinity;
      for (let band = first; band <= last; band++) {
        const [l, r] = pattern.spans[band];
        half = Math.min(half, r > l ? Math.min(centre - (x + l * w), x + r * w - centre) + brush : 0);
      }
      const allowed = 2 * half, wide = block.right - block.left;
      if (!(allowed > 0) || allowed === Infinity || wide <= allowed + 1) continue;   // fits, or only moving or growing helps
      const el = block.el, heading = el.matches('.section-name');
      const scale = parseFloat(el.style.zoom || 1);
      const floor = heading ? (shrink ? MIN_HEADING_SCALE : .88) : MIN_SCALE;
      const smaller = Math.max(floor, scale * allowed / wide);
      const title = heading && el.querySelector('h2, h3');
      if (title && !el.style.maxWidth && /\s/.test(title.textContent.trim()) && wide > allowed * 1.15) {
        // A heading much wider than the oval wraps onto balanced lines first, at its full size, rather than
        // shrinking a lot or pushing the details down to where the oval is wider (a much taller panel).
        el.style.maxWidth = `${Math.floor(allowed / scale)}px`;
      } else if ((heading || shrink) && smaller < scale - .005) {
        // Headings: smaller on one line. The date and time (short values that read badly broken in two) are never
        // wrapped, only made a little smaller as a last resort.
        el.style.zoom = smaller.toFixed(3);
      } else if (heading && shrink && !el.style.maxWidth) {
        // A heading still too wide wraps, but keeps lines of a few words: never narrower than MIN_WRAP of its width,
        // and boxed to its longest word so the small flowers beside it stay close.
        el.style.maxWidth = `${Math.floor(Math.max(allowed, wide * MIN_WRAP) / scale)}px`;
        el.querySelector('h2, h3').style.width = 'min-content';
      } else {
        continue;
      }
      changed = true;
    }
    return changed;
  };

  // The narrowing as it stands: what each block's zoom, wrap and heading width are now.
  const headings = () => card.querySelectorAll('.section-name :is(h2, h3)');
  const layout = () => [
    ...parts().flatMap(el => [[el, 'zoom', el.style.zoom], [el, 'max-width', el.style.maxWidth]]),
    ...[...headings()].map(el => [el, 'width', el.style.width]),
  ];
  const restore = saved => { for (const [el, key, value] of saved) value ? el.style.setProperty(key, value) : el.style.removeProperty(key); };
  // What a placement costs: text outside the empty centre above all, then the panel's extra height and any text made
  // smaller or wrapped, in px of extra height (a heading at 90% costs as much as 80 px more panel; a heading on two
  // balanced lines, 40 px).
  const cost = best => best.miss * 1000 + best.extra + parts().reduce((sum, el) =>
    sum + (1 - parseFloat(el.style.zoom || 1)) * 800 + (el.style.maxWidth ? 40 : 0), 0);
  // Until no text touches the carving: either grow the panel first, then wrap and fit the text; or first fit the text
  // to the panel at its natural height, then grow it as far as still needed. Whichever costs less is used.
  const settle = textFirst => {
    let best;
    if (textFirst) {
      best = place(0);
      for (let pass = 1; best && best.miss > 0 && pass < PASSES && narrow(best, false); pass++) best = place(0);
    }
    best = place(GROWTH);
    for (let pass = 1; best && best.miss > 0 && pass < PASSES && narrow(best, false); pass++) best = place(GROWTH);
    for (let pass = 1; best && best.miss > 0 && pass < PASSES && narrow(best, true); pass++) best = place(GROWTH);
    return best;
  };
  const fit = () => {
    // Start from the natural layout, without the narrowing of an earlier fit (the screen or the text may have changed).
    const natural = layout().map(([el, key]) => [el, key, '']);
    restore(natural);
    let best = settle(false);
    if (!best) return;
    if (best.miss > 0 || best.extra > 0) {
      const grown = {best, cost: cost(best), saved: layout()};
      restore(natural);
      const fitted = settle(true);
      if (!fitted || cost(fitted) >= grown.cost) {
        restore(grown.saved);
        best = grown.best;
      } else {
        best = fitted;
      }
    }

    card.dataset.pattern = best.pattern.shape;
    card.style.setProperty('--pattern', `url('/art/panel-pattern-${best.pattern.shape}.webp')`);
    card.style.setProperty('--glint', `url('/art/panel-glint-${best.pattern.shape}.webp')`);
    card.dataset.patternMiss = Math.round(best.miss);   // px outside the empty centre: 0 when the details fit
    card.style.setProperty('--pattern-size', `${best.w.toFixed(1)}px ${best.h.toFixed(1)}px`);
    card.style.setProperty('--pattern-at', `${best.x.toFixed(1)}px ${(best.y - best.artTop).toFixed(1)}px`);   // in .detail-relief
    if (Math.abs(best.extra - room) >= 1) {
      room = best.extra;
      card.style.setProperty('--pattern-room', `${room}px`);
    }
    if (Math.abs(best.s - shift) >= .5) {
      shift = best.s;
      card.style.setProperty('--content-shift', `${shift.toFixed(1)}px`);
    }
  };

  // Range measurements include transforms. Fit the carved frame to the resting
  // heading even if fonts or a resize trigger a fit midway through its entrance.
  const measure = () => {
    card.toggleAttribute('data-fitting', true);
    try { fit(); }
    finally { card.removeAttribute('data-fitting'); }
  };
  measure();
  // The card resizes with the screen; the details change size with the language and when the fonts arrive.
  const observer = new ResizeObserver(measure);
  observer.observe(card);
  parts().forEach(el => observer.observe(el));
  return () => observer.disconnect();
}
