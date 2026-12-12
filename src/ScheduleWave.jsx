import React, {useId} from 'react';

// Each profile keeps the paper, trim and pearl drapes aligned to the same ribbon.
const ribbonProfiles = {
  wide: {
    curve: 'M-5 82C110 41 171 53 263 84C345 112 410 120 482 103C531 91 563 90 600 90C637 90 669 91 718 103C790 120 855 112 937 84C1029 53 1090 41 1205 82',
    drape: 'M209 67C243 126 291 142 349 107M209 67C243 101 291 109 349 107M209 67V146',
    pearls: [[209,148],[245,110],[282,125],[318,121]],
    vine: 'M557 89C512 93 479 105 443 109C414 113 389 111 376 103C359 92 371 81 380 87C386 91 380 97 376 93',
    leaves: [[393,108,184],[414,110,12],[440,109,-58],[479,101,-26],[507,95,150],[524,93,-42]],
    flowers: [[431,110,.85],[491,98,.68]],
    silk: 13,
    trim: 4.2,
  },
  tablet: {
    curve: 'M-5 76C91 60 166 58 258 87C343 113 388 134 451 123C507 113 548 89 600 89C652 89 693 113 749 123C812 134 857 113 942 87C1034 58 1109 60 1205 76',
    drape: 'M225 78C266 145 345 174 430 126M225 78C266 119 345 145 430 126M225 78V158',
    pearls: [[225,160],[277,131],[332,149],[386,144]],
    vine: 'M548 91C498 104 466 124 433 122C412 121 395 112 390 104C384 94 394 88 401 92C407 96 402 101 398 99',
    leaves: [[413,118,172],[436,122,-64],[463,118,13],[485,111,-42],[505,103,155],[524,97,-34]],
    flowers: [[446,121,1],[497,107,.72]],
    silk: 11,
    trim: 3.5,
  },
  phone: {
    curve: 'M-5 78C86 78 144 83 227 101C313 120 372 132 435 132C505 132 543 92 600 92C657 92 695 132 765 132C828 132 887 120 973 101C1056 83 1114 78 1205 78',
    drape: 'M308 118C350 166 412 174 468 129M308 118C350 137 412 145 468 129M308 118V169',
    pearls: [[308,170],[345,147],[386,159],[433,150]],
    vine: 'M546 102C504 113 475 130 443 126C428 124 418 115 423 108C429 101 440 106 433 112',
    leaves: [[441,126,178],[458,126,-67],[484,122,-32],[505,115,149],[520,109,-38]],
    flowers: [[468,125,.94],[510,113,.7]],
    silk: 9,
    trim: 3,
  },
};
const paperColors = {paper: 'var(--below-hero)', gold: 'var(--schedule-gold)', wine: 'var(--schedule-wine)'};

function RibbonProfile({id, size, profile: {curve, drape, pearls, vine, leaves, flowers, silk, trim}}) {
  const above = `${curve}V-1H-5Z`;
  const below = `${curve}V181H-5Z`;
  const clip = `${id}-${size}-upper`;
  const metal = `url(#${id}-metal)`;
  const [pendant, ...beads] = pearls.map(([x,y]) => `M${x} ${y}h.05`);

  return <g className={`schedule-ribbon-${size}`}>
    <clipPath id={clip}><path d={above}/></clipPath>
    <g className="schedule-wave-paper" mask={`url(#${id}-paper-mask)`}>
      <path d={above} fill="var(--wave-above)"/>
      <path d={below} fill="var(--wave-below)"/>
      <image className="schedule-wave-grain" href="/art/earth-paper.webp" width="1200" height="180" preserveAspectRatio="xMidYMid slice"/>
    </g>
    <g clipPath={`url(#${clip})`}>
      <path d={below} fill={`url(#${id}-silk)`} transform={`translate(0 ${-silk})`}/>
    </g>
    <path d={curve} stroke="#ffe8b2" strokeWidth=".8" opacity=".46" transform={`translate(0 ${1-silk})`} vectorEffect="non-scaling-stroke" fill="none"/>
    <path d={curve} stroke="#653118" strokeWidth={trim + 1} opacity=".28" transform="translate(0 3)" vectorEffect="non-scaling-stroke" fill="none"/>
    <path className="schedule-ribbon-gold" d={curve} stroke={metal} strokeWidth={trim} vectorEffect="non-scaling-stroke" fill="none"/>
    <path d={curve} stroke="#fff3c5" strokeWidth=".8" opacity=".84" transform="translate(0 -1.5)" vectorEffect="non-scaling-stroke" fill="none"/>
    {[undefined,'translate(1200) scale(-1 1)'].map((mirror, side) => <g key={side} transform={mirror}>
      <g className="schedule-pearl-drape" fill="none" strokeLinecap="round">
        <path d={drape} stroke="#ffe2a1" strokeWidth=".85" vectorEffect="non-scaling-stroke"/>
        <path d={pendant} stroke="#a86627" strokeWidth={trim + 3.3} vectorEffect="non-scaling-stroke"/>
        <path d={pendant} stroke="#fff1c6" strokeWidth={trim + 1.8} vectorEffect="non-scaling-stroke" transform="translate(0 -.8)"/>
        <path d={beads.join('')} stroke="#fff1c6" strokeWidth={trim} vectorEffect="non-scaling-stroke"/>
      </g>
      <g className="schedule-wave-flourish">
        <path d={vine} fill="none" stroke="#9e5e1c" strokeWidth="2.5" opacity=".6" transform="translate(0 1.6)" vectorEffect="non-scaling-stroke"/>
        <path d={vine} fill="none" stroke="#ffdf91" strokeWidth="1.25" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
        {leaves.map(([x,y,angle]) => <use key={x} href={`#${id}-leaf`} transform={`translate(${x} ${y}) rotate(${angle})`}/>)}
        {flowers.map(([x,y,scale]) => <use key={x} href={`#${id}-flower`} transform={`translate(${x} ${y}) scale(${scale})`}/>)}
      </g>
    </g>)}
  </g>;
}

export default function ScheduleWave({position, above = 'paper', below = 'gold', children}) {
  const id = useId();
  const tones = {'--wave-above': paperColors[above], '--wave-below': paperColors[below]};

  return <div className={`schedule-wave schedule-wave-${position}`} style={tones} aria-hidden="true">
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
          <linearGradient id={`${id}-paper-fade`} x2="0" y2="1" gradientUnits="objectBoundingBox">
            <stop stopColor="white" stopOpacity="0"/><stop offset=".28" stopColor="white"/>
            <stop offset=".74" stopColor="white"/><stop offset="1" stopColor="white" stopOpacity="0"/>
          </linearGradient>
          <mask id={`${id}-paper-mask`} x="0" y="0" width="1200" height="180" maskUnits="userSpaceOnUse">
            <rect width="1200" height="180" fill={`url(#${id}-paper-fade)`}/>
          </mask>
          <g id={`${id}-leaf`}>
            <path d="M0 0Q9-15 28-14Q21-1 0 0Z" fill="#e5b057" stroke="#b5772f" strokeWidth="1.25"/>
            <path d="M2-1L24-12" stroke="#ffe6a6" strokeWidth="1.2"/>
          </g>
          <g id={`${id}-flower`} fill="#ffedbe" stroke="#c7893b" strokeWidth="1.4">
            <path id={`${id}-petal`} d="M0 1C-8-4-8-15 0-17C8-15 8-4 0 1Z"/>
            {[72,144,216,288].map(angle => <use key={angle} href={`#${id}-petal`} transform={`rotate(${angle})`}/>)}
            <circle r="4.5" fill="#e5ac41"/>
          </g>
        </defs>
        {Object.entries(ribbonProfiles).map(([size,profile]) => <RibbonProfile key={size} id={id} size={size} profile={profile}/>)}
      </svg>
      <img className="schedule-wave-crest" src="/art/schedule-lotus-medallion.svg" width="170" height="216" alt=""/>
    </div>
    {children}
  </div>;
}
