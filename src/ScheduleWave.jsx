import React, {useId} from 'react';

// Both paper fields and every gold stroke follow the same continuous curve.
const ribbon = 'M-5 82C110 41 171 53 263 84C345 112 410 120 482 103C531 91 563 90 600 90C637 90 669 91 718 103C790 120 855 112 937 84C1029 53 1090 41 1205 82';
const paperColors = {paper: 'var(--below-hero)', gold: 'var(--schedule-gold)', wine: 'var(--schedule-wine)'};
const pearlDrapes = [
  'M209 67C243 112 291 121 349 107M209 67C243 101 291 109 349 107M209 67V130',
  'M991 67C957 112 909 121 851 107M991 67C957 101 909 109 851 107M991 67V130',
];

export default function ScheduleWave({position, above = 'paper', below = 'gold', children}) {
  const id = useId();
  const tones = {'--wave-above': paperColors[above], '--wave-below': paperColors[below]};
  const metal = `url(#${id}-metal)`;
  const pearl = `url(#${id}-pearl)`;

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
          <radialGradient id={`${id}-pearl`} cx="35%" cy="30%" r="70%">
            <stop stopColor="#fffbe8"/><stop offset=".58" stopColor="#ffedb9"/><stop offset="1" stopColor="#b67c35"/>
          </radialGradient>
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
          <clipPath id={`${id}-above-ribbon`}><path d={`${ribbon}V-1H-5Z`}/></clipPath>
        </defs>
        <g className="schedule-wave-paper" mask={`url(#${id}-paper-mask)`}>
          <path d={`${ribbon}V-1H-5Z`} fill="var(--wave-above)"/>
          <path d={`${ribbon}V181H-5Z`} fill="var(--wave-below)"/>
          <image className="schedule-wave-grain" href="/art/earth-paper.webp" width="1200" height="180" preserveAspectRatio="xMidYMid slice"/>
        </g>
        <g clipPath={`url(#${id}-above-ribbon)`}>
          <path d={`${ribbon}V180H-5Z`} fill={`url(#${id}-silk)`} transform="translate(0 -13)"/>
        </g>
        <path d={ribbon} stroke="#ffe8b2" strokeWidth="1" opacity=".38" transform="translate(0 -12)" vectorEffect="non-scaling-stroke" fill="none"/>
        <path d={ribbon} stroke="#653118" strokeWidth="6" opacity=".28" transform="translate(0 3)" vectorEffect="non-scaling-stroke" fill="none"/>
        <path d={ribbon} stroke={metal} strokeWidth="4.2" vectorEffect="non-scaling-stroke" fill="none"/>
        <path d={ribbon} stroke="#fff3c5" strokeWidth=".8" opacity=".84" transform="translate(0 -1.5)" vectorEffect="non-scaling-stroke" fill="none"/>
        <g stroke={metal} strokeWidth=".7" fill="none">
          {pearlDrapes.map(path => <path key={path} d={path} vectorEffect="non-scaling-stroke"/>)}
        </g>
        <g fill={pearl}>
          {[[209,133,4.2],[245,104,2.9],[282,115,3.3],[318,112,2.8]].map(([x,y,r]) =>
            <React.Fragment key={x}><circle cx={x} cy={y} r={r}/><circle cx={1200-x} cy={y} r={r}/></React.Fragment>)}
        </g>
      </svg>
      <img className="schedule-wave-crest" src="/art/schedule-lotus-medallion.svg" width="540" height="216" alt=""/>
    </div>
    {children}
  </div>;
}
