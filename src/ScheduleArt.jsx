import React, {useId} from 'react';

// A temple-doorway arch drawn behind each portrait, with a soft light inside it.
// The viewBox keeps the arch's proportions; the outline draws itself in when the panel is revealed.
const outerArch = 'M6 202V86C6 52 38 36 66 10C94 36 126 52 126 86V202';
const innerArch = 'M15 202V89C15 58 43 45 66 23C89 45 117 58 117 89V202';

export function TempleArch() {
  const id = useId();
  return <svg className="temple-arch" viewBox="0 -12 132 214" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id={`${id}-glow`} cx="50%" cy="46%" r="62%">
        <stop offset="0" style={{stopColor:'var(--arch-glow)'}} stopOpacity=".95"/>
        <stop offset=".55" style={{stopColor:'var(--arch-glow)'}} stopOpacity=".32"/>
        <stop offset="1" style={{stopColor:'var(--arch-glow)'}} stopOpacity="0"/>
      </radialGradient>
      <linearGradient id={`${id}-gold`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" style={{stopColor:'var(--arch-line-light)'}}/>
        <stop offset=".55" style={{stopColor:'var(--arch-line)'}}/>
        <stop offset="1" style={{stopColor:'var(--arch-line)'}} stopOpacity=".15"/>
      </linearGradient>
    </defs>
    <path className="temple-arch-glow" d={innerArch + 'Z'} fill={`url(#${id}-glow)`}/>
    <g fill="none" stroke={`url(#${id}-gold)`} strokeLinecap="round">
      <path className="temple-arch-line" d={outerArch} pathLength="1" strokeWidth="2.2" vectorEffect="non-scaling-stroke"/>
      <path className="temple-arch-line" d={innerArch} pathLength="1" strokeWidth="1.1" vectorEffect="non-scaling-stroke"/>
    </g>
    <g className="temple-arch-finial" style={{fill:'var(--arch-line-light)'}}>
      <path d="M66-9C70-3 71 1 66 6C61 1 62-3 66-9Z"/>
      <circle cx="66" cy="9" r="2.2"/>
      <circle cx="6" cy="86" r="2"/><circle cx="126" cy="86" r="2"/>
    </g>
  </svg>;
}

// A shallow brass urli heaped with marigolds, set at the Haldi portrait's feet.
const marigolds = [[30, 30, 9.5], [48, 25, 10.5], [67, 23, 11], [86, 26, 10], [101, 31, 8.5], [39, 36, 8], [58, 34, 9], [77, 35, 9], [93, 37, 7.5]];

export function MarigoldUrli() {
  const id = useId();
  return <svg className="schedule-prop prop-urli" viewBox="0 0 130 68" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id={`${id}-flower`} cx="45%" cy="40%" r="60%">
        <stop offset="0" stopColor="#ffd24a"/><stop offset=".6" stopColor="#f6a11b"/><stop offset="1" stopColor="#d96a09"/>
      </radialGradient>
      <linearGradient id={`${id}-brass`} x1="0" x2="1">
        <stop offset="0" stopColor="#8a5715"/><stop offset=".28" stopColor="#e8c06a"/><stop offset=".5" stopColor="#fff0b8"/>
        <stop offset=".72" stopColor="#d5a345"/><stop offset="1" stopColor="#7c4c12"/>
      </linearGradient>
    </defs>
    <ellipse cx="65" cy="64" rx="40" ry="3.4" fill="#3a1606" opacity=".28"/>
    {marigolds.map(([x, y, r]) => <g key={x + '-' + y}>
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-flower)`}/>
      <circle cx={x} cy={y} r={r * .78} fill="none" stroke="#c9580a" strokeWidth="1.6" strokeDasharray="1.6 2.1" opacity=".55"/>
      <circle cx={x} cy={y} r={r * .3} fill="#e07a0e"/>
    </g>)}
    <path d="M4 38H126C121 55 97 62 65 62C33 62 9 55 4 38Z" fill={`url(#${id}-brass)`}/>
    <ellipse cx="65" cy="38" rx="61" ry="4.2" fill="#a26b1f"/>
    <path d="M6 37.2C30 34.6 100 34.6 124 37.2" fill="none" stroke="#fff3c2" strokeWidth="1.1" opacity=".8"/>
    <ellipse cx="65" cy="62.5" rx="20" ry="2.6" fill="#8a5715"/>
  </svg>;
}

// A tall brass lamp (kuthu vilakku) with a gently flickering flame, beside the ceremony portrait.
export function BrassLamp() {
  const id = useId();
  return <svg className="schedule-prop prop-lamp" viewBox="0 0 64 178" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${id}-brass`} x1="0" x2="1">
        <stop offset="0" stopColor="#7c4c12"/><stop offset=".3" stopColor="#dcb158"/><stop offset=".5" stopColor="#fff0b8"/>
        <stop offset=".7" stopColor="#d1a043"/><stop offset="1" stopColor="#6e420f"/>
      </linearGradient>
      <radialGradient id={`${id}-flame`} cx="50%" cy="70%" r="60%">
        <stop offset="0" stopColor="#fff8d6"/><stop offset=".45" stopColor="#ffd25e"/><stop offset="1" stopColor="#f07a12"/>
      </radialGradient>
      <radialGradient id={`${id}-halo`}>
        <stop offset="0" stopColor="#ffd98a" stopOpacity=".7"/><stop offset="1" stopColor="#ffd98a" stopOpacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="32" cy="174" rx="22" ry="3.2" fill="#3a1606" opacity=".3"/>
    <circle className="lamp-halo" cx="32" cy="26" r="24" fill={`url(#${id}-halo)`}/>
    <path className="lamp-flame" d="M32 6C38 16 40 24 32 34C24 24 26 16 32 6Z" fill={`url(#${id}-flame)`}/>
    <g fill={`url(#${id}-brass)`}>
      <path d="M12 36H52C50 44 42 48 32 48C22 48 14 44 12 36Z"/>
      <rect x="29" y="47" width="6" height="22" rx="2"/>
      <ellipse cx="32" cy="72" rx="9" ry="4.5"/>
      <rect x="28.5" y="75" width="7" height="34" rx="2.5"/>
      <ellipse cx="32" cy="111" rx="11" ry="5"/>
      <rect x="28" y="115" width="8" height="26" rx="3"/>
      <ellipse cx="32" cy="143" rx="13" ry="5"/>
      <path d="M10 172C10 158 20 148 32 148C44 148 54 158 54 172Z"/>
    </g>
    <ellipse cx="32" cy="36" rx="20" ry="2.6" fill="#a26b1f"/>
    <path d="M14 35.4C24 33.8 40 33.8 50 35.4" fill="none" stroke="#fff3c2" strokeWidth=".9" opacity=".8"/>
  </svg>;
}

// Marigold petals drifting down the Haldi panel. They reuse the hero's petal drift and hide under reduced motion.
const petalSpots = [[9, 18, -3, 17], [23, 58, -9, 21], [41, 10, -6, 19], [57, 44, -12, 23], [71, 22, -2, 18], [86, 62, -8, 22], [34, 80, -14, 20], [93, 30, -5, 16]];

export function MarigoldPetals() {
  return <div className="petals marigold-petals" aria-hidden="true">
    {petalSpots.map(([x, y, delay, duration]) => <i key={x}
      style={{'--x': x + '%', '--y': y + '%', '--delay': delay + 's', '--dur': duration + 's'}}/>)}
  </div>;
}
