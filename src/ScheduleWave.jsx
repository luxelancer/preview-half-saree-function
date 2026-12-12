import React, {useId} from 'react';

// One ribbon curve per screen size; the gold trim and the silk follow it, and the floral ornament sits at its centre.
const ribbonProfiles = {
  wide: {
    curve: 'M-5 82C110 41 171 53 263 84C345 112 410 120 482 103C531 91 563 90 600 90C637 90 669 91 718 103C790 120 855 112 937 84C1029 53 1090 41 1205 82',
    silk: 13,
    trim: 4.2,
  },
  tablet: {
    curve: 'M-5 76C91 60 166 58 258 87C343 113 388 134 451 123C507 113 548 89 600 89C652 89 693 113 749 123C812 134 857 113 942 87C1034 58 1109 60 1205 76',
    silk: 11,
    trim: 3.5,
  },
  phone: {
    curve: 'M-5 78C86 78 144 83 227 101C313 120 372 132 435 132C505 132 543 92 600 92C657 92 695 132 765 132C828 132 887 120 973 101C1056 83 1114 78 1205 78',
    silk: 9,
    trim: 3,
  },
};

// The panels and the plaster show through the ribbon: each event panel's carved surface reaches half a ribbon
// past its edges and is cut along the ribbon's curve with these masks (see .detail-surface in style.css).
// Each mask is stretched like the ribbon itself (preserveAspectRatio none), so the cut follows the curve exactly.
const curveMask = shape => `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 180' preserveAspectRatio='none'><path d='${shape}'/></svg>`)}")`;
export const ribbonMasks = Object.fromEntries(Object.entries(ribbonProfiles).flatMap(([size, {curve}]) => [
  [`--ribbon-above-${size}`, curveMask(`${curve}V-1H-5Z`)],
  [`--ribbon-below-${size}`, curveMask(`${curve}V181H-5Z`)],
]));

function RibbonProfile({id, size, profile: {curve, silk, trim}}) {
  const above = `${curve}V-1H-5Z`;
  const below = `${curve}V181H-5Z`;
  const clip = `${id}-${size}-upper`;
  const metal = `url(#${id}-metal)`;

  return <g className={`schedule-ribbon-${size}`}>
    <clipPath id={clip}><path d={above}/></clipPath>
    <g clipPath={`url(#${clip})`}>
      <path d={below} fill={`url(#${id}-silk)`} transform={`translate(0 ${-silk})`}/>
    </g>
    <path d={curve} stroke="#ffe8b2" strokeWidth=".8" opacity=".46" transform={`translate(0 ${1-silk})`} vectorEffect="non-scaling-stroke" fill="none"/>
    <path d={curve} stroke="#653118" strokeWidth={trim + 1} opacity=".28" transform="translate(0 3)" vectorEffect="non-scaling-stroke" fill="none"/>
    <path className="schedule-ribbon-gold" d={curve} stroke={metal} strokeWidth={trim} vectorEffect="non-scaling-stroke" fill="none"/>
    <path d={curve} stroke="#fff3c5" strokeWidth=".8" opacity=".84" transform="translate(0 -1.5)" vectorEffect="non-scaling-stroke" fill="none"/>
  </g>;
}

export default function ScheduleWave({position, children}) {
  const id = useId();

  return <div className={`schedule-wave schedule-wave-${position}`} aria-hidden="true">
    <div className="schedule-wave-art">
      <svg className="schedule-wave-ribbon" viewBox="0 0 1200 180" preserveAspectRatio="none" focusable="false">
        <defs>
          <linearGradient id={`${id}-metal`} x2="1" y2="0" gradientUnits="objectBoundingBox">
            <stop stopColor="#9d5c22"/><stop offset=".13" stopColor="#fff1ad"/>
            <stop offset=".31" stopColor="#d99131"/><stop offset=".5" stopColor="#fff1b7"/>
            <stop offset=".69" stopColor="#d99131"/><stop offset=".87" stopColor="#fff1ad"/>
            <stop offset="1" stopColor="#9d5c22"/>
          </linearGradient>
          <linearGradient id={`${id}-silk`} x2="0" y2="1" gradientUnits="objectBoundingBox">
            <stop stopColor="#fff5d0" stopOpacity=".66"/><stop offset="1" stopColor="#ffe0a0" stopOpacity=".4"/>
          </linearGradient>
        </defs>
        {Object.entries(ribbonProfiles).map(([size,profile]) => <RibbonProfile key={size} id={id} size={size} profile={profile}/>)}
      </svg>
      {/* Floral pearl ornament at the centre of the ribbon. Four sizes of the same art; the browser picks the one that
          matches the drawn width (see .schedule-wave-crest) and the screen's pixel density. */}
      <img className="schedule-wave-crest" src="/art/floral-pearls-1440.webp"
        srcSet="/art/floral-pearls-780.webp 780w, /art/floral-pearls-1440.webp 1440w, /art/floral-pearls-1536.webp 1536w, /art/floral-pearls-1920.webp 1920w"
        sizes="(max-width: 670px) 58vw, (max-width: 1023px) 60vw, 830px" width="1920" height="640" alt="" decoding="async"/>
    </div>
    {children}
  </div>;
}
