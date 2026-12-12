import React, {useId, useLayoutEffect, useRef} from 'react';

const entranceDuration = 1800;
const cycleDuration = 10000;
const fullTurn = 2 * Math.PI;
const visibleThreshold = .3;

// Each knot shares a tangent between its two adjacent curves, including at the closing seam.
const knots = [
  [455, 62, 96, 8, 8],
  [717, 61, 90, -5, 9],
  [888, 153, 37, 68, 11],
  [890, 365, -16, 72, 9],
  [819, 550, -49, 49, 12],
  [609, 573, -74, -12, 10],
  [399, 572, -74, 4, 8],
  [188, 585, -72, -6, 11],
  [69, 443, -16, -66, 10],
  [67, 237, 13, -68, 10],
  [182, 88, 73, -30, 8],
].map(([x, y, dx, dy, amplitude]) => {
  const length = Math.hypot(dx, dy);
  return {x, y, dx, dy, nx: dy / length, ny: -dx / length, amplitude};
});

const contours = [
  {offset: 0, phase: 0},
  {offset: 11, phase: .2},
  {offset: 24, phase: -.28},
];

function silhouette(angle, {offset, phase}) {
  const points = knots.map(({x, y, dx, dy, nx, ny, amplitude}, index) => {
    const distance = offset + amplitude * Math.sin(angle + phase - index * fullTurn / knots.length);
    return {x: x + nx * distance, y: y + ny * distance, dx, dy};
  });
  const coordinate = (x, y) => `${x.toFixed(2)} ${y.toFixed(2)}`;
  const curves = points.map((point, index) => {
    const next = points[(index + 1) % points.length];
    return `C${coordinate(point.x + point.dx, point.y + point.dy)} ${coordinate(next.x - next.dx, next.y - next.dy)} ${coordinate(next.x, next.y)}`;
  });
  return `M${coordinate(points[0].x, points[0].y)}${curves.join('')}Z`;
}

const initialPaths = contours.map(contour => silhouette(0, contour));

// Solve the x coordinate of cubic-bezier(.22, 1, .36, 1), then read its y coordinate.
function entranceEase(progress) {
  let low = 0;
  let high = 1;
  for (let index = 0; index < 12; index += 1) {
    const t = (low + high) / 2;
    const remaining = 1 - t;
    const x = 3 * remaining * t * (.22 * remaining + .36 * t) + t ** 3;
    if (x < progress) low = t;
    else high = t;
  }
  return 1 - (1 - (low + high) / 2) ** 3;
}

export default function SilkAmoeba({alt}) {
  const clipId = useId();
  const frame = useRef(null);
  const artwork = useRef(null);
  const mask = useRef(null);
  const innerLine = useRef(null);
  const outerLine = useRef(null);

  useLayoutEffect(() => {
    if (!('IntersectionObserver' in window)) return;

    const svg = frame.current;
    const group = artwork.current;
    const paths = [mask.current, innerLine.current, outerLine.current];
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    let entered = false;
    let elapsed = 0;
    let lastTime = null;
    let nextFrame = null;
    let imageReady = false;

    function setEntrance(scale, opacity) {
      const transform = `translate(${480 * (1 - scale)} ${210 * (1 - scale)}) scale(${scale})`;
      paths.forEach(path => path.setAttribute('transform', transform));
      group.setAttribute('opacity', opacity);
    }

    function setPose(angle) {
      paths.forEach((path, index) => path.setAttribute('d', silhouette(angle, contours[index])));
    }

    // The outline morphs slowly, so it is redrawn at most 30 times a second: each redraw repaints the clipped photo.
    let lastDrawn = -Infinity;
    function tick(now) {
      nextFrame = null;
      if (lastTime !== null) elapsed += now - lastTime;
      lastTime = now;
      if (now - lastDrawn < 1000 / 30 - 2) {
        nextFrame = requestAnimationFrame(tick);
        return;
      }
      lastDrawn = now;

      if (elapsed < entranceDuration) {
        const progress = elapsed === 0 ? 0 : entranceEase(elapsed / entranceDuration);
        setEntrance(.35 + .65 * progress, Math.min(1, progress * 4));
      } else {
        if (paths[0].hasAttribute('transform')) {
          paths.forEach(path => path.removeAttribute('transform'));
          group.setAttribute('opacity', '1');
        }
        setPose(fullTurn * ((elapsed - entranceDuration) % cycleDuration) / cycleDuration);
      }
      nextFrame = requestAnimationFrame(tick);
    }

    function stop() {
      if (nextFrame !== null) cancelAnimationFrame(nextFrame);
      nextFrame = null;
      lastTime = null;
    }

    function syncPlayback() {
      if (!motion.matches && entered && visible && imageReady && !document.hidden) {
        if (nextFrame === null) nextFrame = requestAnimationFrame(tick);
      } else {
        stop();
      }
    }

    function syncMotion() {
      if (motion.matches) {
        stop();
        entered = true;
        elapsed = entranceDuration;
        paths.forEach(path => path.removeAttribute('transform'));
        setPose(0);
        group.setAttribute('opacity', '1');
      } else {
        if (!entered) setEntrance(.35, 0);
        syncPlayback();
      }
    }

    const image = svg.querySelector('image');
    function onImageLoad() {
      imageReady = true;
      syncPlayback();
    }

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        visible = entry.isIntersecting;
        if (entry.intersectionRatio >= visibleThreshold) entered = true;
      });
      syncPlayback();
    }, {threshold: [0, visibleThreshold]});

    image.addEventListener('load', onImageLoad);
    motion.addEventListener('change', syncMotion);
    document.addEventListener('visibilitychange', syncPlayback);
    syncMotion();
    observer.observe(svg);

    return () => {
      stop();
      observer.disconnect();
      image.removeEventListener('load', onImageLoad);
      motion.removeEventListener('change', syncMotion);
      document.removeEventListener('visibilitychange', syncPlayback);
    };
  }, []);

  return <svg ref={frame} className="silk-amoeba" viewBox="0 0 960 640"
    width="960" height="640" role="img" aria-label={alt} focusable="false">
    <defs>
      <clipPath id={clipId}><path ref={mask} d={initialPaths[0]}/></clipPath>
    </defs>
    <g ref={artwork}>
      <image href="/art/family-portrait.webp" width="960" height="640"
        preserveAspectRatio="xMidYMid meet" clipPath={`url(#${clipId})`}/>
      <g fill="none">
        <path ref={innerLine} d={initialPaths[1]} stroke="#a06426" strokeWidth="1.15" vectorEffect="non-scaling-stroke"/>
        <path ref={outerLine} d={initialPaths[2]} stroke="#b7833d" strokeWidth=".85" vectorEffect="non-scaling-stroke"/>
      </g>
    </g>
  </svg>;
}
