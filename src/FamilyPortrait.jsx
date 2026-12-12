import React, {useLayoutEffect, useRef} from 'react';

export default function FamilyPortrait({alt}) {
  const frame = useRef(null);

  useLayoutEffect(() => {
    const element = frame.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    let previous = 0;
    let progress;

    function update(now) {
      raf = 0;
      const {top, height} = element.getBoundingClientRect();
      // At the page end a short portrait can only travel its own height.
      const travel = Math.min(height, window.innerHeight);
      const target = Math.max(0, Math.min(1, (window.innerHeight - top) / (travel * .99)));
      if (progress === target) return;
      const dt = previous ? Math.min(now - previous, 50) : 16;
      previous = now;
      if (progress == null || Math.abs(target - progress) < .001) progress = target;
      else progress += (target - progress) * (1 - Math.exp(-dt / 220));

      // The diagonal brush spreads first across the faces, then into the corners.
      // The picture itself stays fixed and the outer splatters never move.
      const width = 100 * (2 * progress + 1.2 * progress ** 4);
      const depth = 100 * (1.15 * progress + 2.05 * progress ** 2);
      const lift = height * .26 * (1 - progress ** 2);
      if (progress === 1) element.style.removeProperty('--sweep');
      else element.style.setProperty('--sweep', `url('/art/family-sweep.webp') 50% calc(50% - ${lift}px) / ${width}% ${depth}% no-repeat`);
      if (progress !== target) schedule();
      else previous = 0;
    }

    function schedule() {
      if (!raf && !motion.matches) raf = requestAnimationFrame(update);
    }

    function reset() {
      cancelAnimationFrame(raf);
      raf = previous = 0;
      progress = undefined;
      if (motion.matches) element.style.removeProperty('--sweep');
      else update(performance.now());
    }

    const observer = new ResizeObserver(schedule);
    observer.observe(element);
    observer.observe(document.body);
    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('resize', schedule);
    motion.addEventListener('change', reset);
    reset();
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      motion.removeEventListener('change', reset);
    };
  }, []);

  return <div ref={frame} className="family-portrait">
    <picture>
      {/* loading, sizes and srcSet come before src: React sets attributes in this order, and the browser would start
          fetching src before it knew a better size existed. */}
      <img loading="lazy" decoding="async" sizes="min(92vw, 820px)"
        srcSet="/art/family-portrait.webp 1920w, /art/family-portrait-2560.webp 2560w"
        src="/art/family-portrait.webp" alt={alt} width="1920" height="1277"/>
    </picture>
  </div>;
}
