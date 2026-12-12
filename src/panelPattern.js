// The carved peacock-and-lotus pattern on the Haldi and ceremony panels. It comes in five shapes (public/art/panel-
// pattern-<shape>.webp and panel-glint-<shape>.webp, baked by tools/bake_panel_pattern.py, which also measures each
// picture's empty centre into panelPatternShapes.js). Each panel uses the shape closest to the carving's space (the
// panel between its borders, see .detail-relief), and its details are placed inside the picture's empty centre:
//
// 1. Every block of details (the heading, the lotus, the date, the time, the venue, the dividers and the map link) is
//    measured by its ink: the text and icons themselves, not their full-width boxes.
// 2. The details may move up or down (--content-shift) as long as they stay clear of the ribbons.
// 3. If they cannot fit inside the empty centre at the panel's natural height, the panel grows at the bottom
//    (--pattern-room), which enlarges the picture and its empty centre with it, until they do.
// Of the positions that fit, the one nearest the middle of the empty centre is used.
import {PATTERNS} from './panelPatternShapes.js';

// How far a picture may be stretched to fit a panel whose shape falls between two pictures. Past this the picture is
// cropped instead: evenly from both sides, or from the bottom only, so the birds and flowers along its top edge always
// show whole below the border and never look squashed.
const MAX_STRETCH = 1.08;
const MAX_GROWTH = .35;    // the panel grows by at most 35% of its natural height
const BRUSH = .015;        // text may brush the carving's edge by up to 1.5% of the panel's width on each side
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
    ...inner.querySelectorAll('.info-grid > *, .schedule-map-link')].filter(Boolean);
  let shift = 0, room = 0;

  const fit = () => {
    const cardBox = card.getBoundingClientRect();
    const width = cardBox.width;
    const natural = cardBox.height - room;
    if (!width || natural <= 0) return;
    // The carving's space: below the border at the top of the panel and above the one at its bottom.
    const art = relief.getBoundingClientRect();
    const artTop = art.top - cardBox.top, artBottom = cardBox.bottom - art.bottom;

    // The details where they are laid out, without the current shift, in the card's coordinates.
    const blocks = parts().map(ink).filter(Boolean).map(r => ({
      left: r.left - cardBox.left, right: r.right - cardBox.left,
      top: r.top - cardBox.top - shift, bottom: r.bottom - cardBox.top - shift,
    }));
    if (!blocks.length) return;
    const top = Math.min(...blocks.map(b => b.top)), bottom = Math.max(...blocks.map(b => b.bottom));
    const style = getComputedStyle(inner);
    const clearTop = parseFloat(style.paddingTop), clearBottom = parseFloat(style.paddingBottom);

    let best = null;
    for (let extra = 0; extra <= natural * MAX_GROWTH; extra += ROOM_STEP) {
      const height = natural + extra;
      const space = height - artTop - artBottom;
      if (space <= 0) return;
      const pattern = pickPattern(width / space);
      const [w, h] = coverSize(pattern.aspect, width, space);
      const x = (width - w) / 2, y = artTop;   // in the card's coordinates
      const low = clearTop - top, high = height - clearBottom - bottom;   // shifts that keep clear of the ribbons
      const middle = y + pattern.middle * h - (top + bottom) / 2;          // the shift that centres the details
      const shifts = low <= high ? [] : [(low + high) / 2];
      for (let s = low; s <= high; s += SHIFT_STEP) shifts.push(s);
      for (const s of shifts) {
        const miss = overflow(blocks, pattern.spans, x, y, w, h, s, width * BRUSH);
        // Prefer: fewer px outside the empty centre, then a shorter panel, then details nearer its middle.
        const score = miss * 1000 + extra * 2 + Math.abs(s - middle);
        if (!best || score < best.score) best = {score, miss, extra, s, pattern, w, h, x, y};
      }
      if (best.miss === 0) break;   // the shortest panel that fits
    }

    card.dataset.pattern = best.pattern.shape;
    card.dataset.patternMiss = Math.round(best.miss);   // px outside the empty centre: 0 when the details fit
    card.style.setProperty('--pattern-size', `${best.w.toFixed(1)}px ${best.h.toFixed(1)}px`);
    card.style.setProperty('--pattern-at', `${best.x.toFixed(1)}px ${(best.y - artTop).toFixed(1)}px`);   // in .detail-relief
    if (Math.abs(best.extra - room) >= 1) {
      room = best.extra;
      card.style.setProperty('--pattern-room', `${room}px`);
    }
    if (Math.abs(best.s - shift) >= .5) {
      shift = best.s;
      card.style.setProperty('--content-shift', `${shift.toFixed(1)}px`);
    }
  };

  fit();
  // The card resizes with the screen; the details change size with the language and when the fonts arrive.
  const observer = new ResizeObserver(fit);
  observer.observe(card);
  parts().forEach(el => observer.observe(el));
  return () => observer.disconnect();
}
