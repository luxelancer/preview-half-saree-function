import React from 'react';

// The gold lotus border between the event sections: a straight moulding (rod, beads, rod, a row of lotus-petal drops)
// laid along the edge where two sections meet, repeated across the page from a seamless tile (public/art/lotus-border
// .webp, cut by tools/bake_lotus_border.py). The floral pearl ornament closes the schedule. Temple bells
// (children) hang from the upper borders.
export default function ScheduleWave({position, children}) {
  return <div className={`schedule-wave schedule-wave-${position}`} aria-hidden="true">
    <div className="schedule-wave-art">
      <span className="schedule-wave-border"/>
      {/* Floral pearl ornament at the centre of the ribbon. Four sizes of the same art; the browser picks the one that
          matches the drawn width (see .schedule-wave-crest) and the screen's pixel density. */}
      {position === 'bottom' && <img className="schedule-wave-crest" src="/art/floral-pearls-1440.webp"
        srcSet="/art/floral-pearls-780.webp 780w, /art/floral-pearls-1440.webp 1440w, /art/floral-pearls-1536.webp 1536w, /art/floral-pearls-1920.webp 1920w"
        sizes="(max-width: 670px) 58vw, (max-width: 1023px) 60vw, 830px" width="1920" height="640" alt="" decoding="async"/>}
    </div>
    {children}
  </div>;
}
