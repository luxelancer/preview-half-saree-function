import React, {useId, useLayoutEffect, useRef} from 'react';

// The family portrait in a soft, irregular "amoeba" frame that moves slowly like jelly.
//
// The frame is an SVG clip path in the picture's own units (0-1 across and down), so it follows the picture at any
// size. Its outline is an ellipse whose radius at each angle is changed by a few slow waves:
//   r(angle, t) = 1 + sum of A * sin(k * angle + phase + speed * t)    for k = 2, 3, 4, 5 and 7
// Each visit draws its own amplitudes, phases and speeds, so the shape is never quite the same. The outline goes
// through 28 points joined by smooth curves (Catmull-Rom as cubic Béziers), so it has no corners.
//
// As the portrait scrolls into view the frame opens from a small blob to its full size (eased, following the
// scroll). It moves only while the portrait is on screen. With reduced motion it is a still, fully open frame.
const POINTS = 28;
const WAVES = [2, 3, 4, 5, 7];
const AMPLITUDE = [.05, .03, .019, .011, .006];   // largest bulges first; the sum keeps the outline inside the picture
const SPEED = [.4, .75];                             // radians per second: a slow sway with a light wobble
const RADIUS = [.44, .43];                   // the ellipse across and down, in the picture's units: with the largest
                                             // possible bulges (1.13x) the outline still stays inside the picture
const OPEN_FROM = .58;                       // the frame's size before it scrolls into view

function random(min, max) {
  return min + Math.random() * (max - min);
}

function outline(waves, t, size) {
  const points = [];
  for (let i = 0; i < POINTS; i++) {
    const angle = i / POINTS * 2 * Math.PI;
    let r = 1;
    for (const {k, a, phase, speed} of waves) r += a * Math.sin(k * angle + phase + speed * t);
    points.push([.5 + Math.cos(angle) * RADIUS[0] * r * size, .5 + Math.sin(angle) * RADIUS[1] * r * size]);
  }
  const at = i => points[(i + POINTS) % POINTS];
  let d = `M${at(0)[0].toFixed(4)} ${at(0)[1].toFixed(4)}`;
  for (let i = 0; i < POINTS; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(4)} ${c1[1].toFixed(4)} ${c2[0].toFixed(4)} ${c2[1].toFixed(4)} ${p2[0].toFixed(4)} ${p2[1].toFixed(4)}`;
  }
  return d + 'Z';
}

// The photograph, its sizes and its description come from public/data.json (portrait).
export default function FamilyPortrait({photo, alt}) {
  const frame = useRef(null);
  const shape = useRef(null);
  const clip = 'portrait-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');   // React's ids hold : or « », awkward in url()

  useLayoutEffect(() => {
    const element = frame.current, path = shape.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const waves = WAVES.map((k, i) => ({
      k, a: AMPLITUDE[i] * random(.75, 1.15), phase: random(0, 2 * Math.PI),
      speed: random(...SPEED) * (1 + i * .12) * (Math.random() < .5 ? -1 : 1),   // the smaller waves a little quicker
    }));
    let raf = 0, visible = false, previous = 0, opened;

    // How far the portrait has scrolled into view, 0 to 1.
    function target() {
      const {top, height} = element.getBoundingClientRect();
      const travel = Math.min(height, window.innerHeight);   // at the page end a short portrait only travels its height
      return Math.max(0, Math.min(1, (window.innerHeight - top) / (travel * .99)));
    }

    let goal, dirty = true;
    function invalidate() { dirty = true; }

    function draw(now) {
      raf = 0;
      // Keep the gentle idle sway at 30 fps. Follow live scrolling at display speed.
      if (!dirty && Math.abs(goal - opened) < .001 && now - previous < 32) {
        raf = requestAnimationFrame(draw);
        return;
      }
      if (dirty) {
        goal = target();
        dirty = false;
      }
      const dt = previous ? Math.min(now - previous, 50) : 16;
      previous = now;
      opened = opened == null ? goal : opened + (goal - opened) * (1 - Math.exp(-dt / 260));
      const ease = 1 - (1 - opened) ** 3;
      path.setAttribute('d', outline(waves, now / 1000, OPEN_FROM + (1 - OPEN_FROM) * ease));
      if (visible) raf = requestAnimationFrame(draw);
    }

    function still() {
      cancelAnimationFrame(raf);
      raf = 0;
      path.setAttribute('d', outline(waves, 0, 1));
    }

    function start() {
      if (motion.matches) return still();
      if (visible && !raf) { invalidate(); previous = 0; raf = requestAnimationFrame(draw); }
    }

    if (!window.IntersectionObserver || !window.ResizeObserver) return still();
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else { cancelAnimationFrame(raf); raf = 0; }
    });
    seen.observe(element);
    const sizes = new ResizeObserver(invalidate);
    sizes.observe(element);
    window.addEventListener('scroll', invalidate, {passive: true});
    window.addEventListener('resize', invalidate);
    const change = () => { opened = undefined; motion.matches ? still() : start(); };
    motion.addEventListener('change', change);
    // Before the first frame: the still shape with reduced motion, otherwise the small closed blob.
    if (motion.matches) still();
    else path.setAttribute('d', outline(waves, 0, OPEN_FROM));
    return () => {
      cancelAnimationFrame(raf);
      seen.disconnect();
      sizes.disconnect();
      window.removeEventListener('scroll', invalidate);
      window.removeEventListener('resize', invalidate);
      motion.removeEventListener('change', change);
    };
  }, []);

  return <div ref={frame} className="family-portrait" style={{'--portrait-clip': `url(#${clip})`}}>
    <svg className="family-portrait-shape" width="0" height="0" aria-hidden="true" focusable="false">
      <clipPath id={clip} clipPathUnits="objectBoundingBox"><path ref={shape}/></clipPath>
    </svg>
    <picture>
      {/* loading, sizes and srcSet come before src: React sets attributes in this order, and the browser would start
          fetching src before it knew a better size existed. */}
      <img loading="lazy" decoding="async" sizes="min(98vw, 1080px)"
        srcSet={photo.sources?.map(({src, width}) => `${src} ${width}w`).join(', ')}
        src={photo.src} alt={alt} width={photo.width} height={photo.height}/>
    </picture>
  </div>;
}
