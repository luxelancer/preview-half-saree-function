import SilkRise from './SilkRise.jsx';
import React, {useEffect, useId, useRef, useState} from 'react';
import {MapPin} from 'lucide-react';
import './venue.css';

// The venue, in its own section under the countdown: an illustrated map in the invitation's colours with the
// "Lotus Seal" pin animation, then the venue's name and address and a link to it in Maps. Every detail comes from
// data.json (venue, city, venueLabel, pin or directions, mapNote, event.mapsPin).
//
// The map is decorative and never moves. Everything that animates is anchored on one point, the tip of the pin at
// (318, 124) in the 520 × 208 picture: the lotus seal, the petals, the shadow and the pin's own pivot (venue.css sets
// each group's transform origin there), so they stay aligned at every size.
//
// Each time the card scrolls into view, 28% visible, from above or below (IntersectionObserver), the animation plays:
// the dotted lotus seal opens behind the pin; the pin rises from its tip, overshoots a little and settles; seven petals
// fan upwards and fade. Then everything holds still. Without IntersectionObserver, or with reduced motion, the pin is
// simply there.

const TIP = {x: 318, y: 124};
const PLAY_MS = 1950;   // the last petal fades out by 1.88 s

// Seven petals in a short upward fan, alternately released at 0.76 s and 0.91 s.
const petals = [-152, -128, -108, -90, -72, -52, -28].map((angle, i) => {
  const reach = [40, 44, 46, 42, 46, 44, 40][i];
  const rad = angle * Math.PI / 180;
  return {angle, dx: Math.cos(rad) * reach, dy: Math.sin(rad) * reach, late: i % 2 === 1};
});

// Decorative roads: wide streets, then lanes (each drawn twice: a soft edge below, the ivory road above).
const streets = [
  'M-10 118 C 70 104 150 104 230 114 S 380 132 530 98',
  'M-10 170 C 120 160 260 168 350 158 S 470 140 530 146',
  'M246 -10 C 236 40 252 86 240 130 S 226 190 232 220',
  'M368 -10 C 356 50 372 96 356 146 S 344 200 350 220',
];
const lanes = [
  'M108 -10 C 100 50 116 120 92 220',
  'M462 -10 C 452 60 472 130 466 220',
  'M-10 60 C 60 52 140 66 246 56',
  'M368 54 C 420 48 470 60 530 50',
  'M150 108 L 196 220',
  'M246 160 C 280 150 320 154 352 146',
  'M20 136 L 70 170',
  'M410 104 C 430 130 440 150 470 160',
];

function MapArt({id}) {
  const paper = `${id}-paper`, pin = `${id}-pin`, gloss = `${id}-gloss`;
  return <svg className="venue-map-art" viewBox="0 0 520 208" aria-hidden="true" focusable="false">
    <defs>
      <pattern id={paper} width="9" height="9" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r=".7" fill="#e6c9b9"/>
      </pattern>
      <linearGradient id={pin} x1="0" y1="0" x2=".35" y2="1">
        <stop offset="0" stopColor="#b8436c"/>
        <stop offset=".55" stopColor="#7a1838"/>
        <stop offset="1" stopColor="#4a0a22"/>
      </linearGradient>
      <linearGradient id={gloss} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity=".5"/>
        <stop offset="1" stopColor="#fff" stopOpacity="0"/>
      </linearGradient>
    </defs>

    {/* Land, its grain and the blocks between the streets. */}
    <rect width="520" height="208" fill="#f4e3d8"/>
    <rect width="520" height="208" fill={`url(#${paper})`}/>
    <g fill="#eed6c8">
      <path d="M118 62 L 232 58 L 228 108 L 150 104 Z"/>
      <path d="M376 60 L 452 56 L 456 92 L 384 96 Z"/>
      <path d="M262 136 L 340 130 L 336 150 L 258 156 Z"/>
      <path d="M100 176 L 186 170 L 200 208 L 96 208 Z"/>
      <path d="M380 160 L 456 150 L 462 208 L 372 208 Z"/>
    </g>
    <g fill="#f9ece3">
      <path d="M18 66 L 96 60 L 92 108 L 14 116 Z"/>
      <path d="M258 64 L 352 58 L 350 98 L 254 112 Z"/>
      <path d="M476 64 L 520 58 L 520 98 L 482 104 Z"/>
    </g>

    {/* A river along the top. */}
    <path d="M-10 10 C 90 24 190 2 300 14 S 450 26 530 8 L 530 -10 L -10 -10 Z" fill="#ead0d1"/>
    <path d="M-10 18 C 90 32 190 10 300 22 S 450 34 530 16" fill="none" stroke="#f6e3e2" strokeWidth="2"/>

    {/* Gardens. */}
    <g fill="#dcdcc1">
      <path d="M124 20 L 196 26 L 190 50 L 120 46 Z"/>
      <path d="M24 176 L 84 172 L 80 208 L 20 208 Z"/>
      <path d="M392 108 L 444 104 L 448 136 L 398 140 Z"/>
      <path d="M262 176 L 330 170 L 334 208 L 266 208 Z"/>
    </g>
    <g fill="#c4c7a2">
      {[[140, 34], [160, 38], [178, 34], [40, 188], [60, 192], [408, 120], [428, 118], [420, 128], [282, 190], [306, 186]]
        .map(([cx, cy]) => <circle key={cx + '-' + cy} cx={cx} cy={cy} r="2.4"/>)}
    </g>

    {/* Streets and lanes. */}
    <g fill="none" strokeLinecap="round">
      <g stroke="#e7cbbb">
        {streets.map(d => <path key={d} d={d} strokeWidth="12"/>)}
        {lanes.map(d => <path key={d} d={d} strokeWidth="7"/>)}
      </g>
      <g stroke="#fffaf3">
        {streets.map(d => <path key={d} d={d} strokeWidth="10"/>)}
        {lanes.map(d => <path key={d} d={d} strokeWidth="5"/>)}
      </g>
    </g>

    {/* Compass. */}
    <g transform="translate(486 34)">
      <circle r="12" fill="#fffaf3" stroke="#e2c4b2"/>
      <text y="-2.5" textAnchor="middle" fontSize="7" fontWeight="700" fill="#651124" fontFamily="serif">N</text>
      <path d="M0 0 L 3.6 8 L 0 6 L -3.6 8 Z" fill="#651124"/>
    </g>

    {/* What animates, each in its own group, all anchored on the pin's tip. */}
    <g className="venue-seal">
      <circle cx={TIP.x} cy={TIP.y} r="30" fill="#f7dfe3" fillOpacity=".55" stroke="#8b2946" strokeWidth="1"
        strokeDasharray="1 3.4" strokeLinecap="round"/>
      <g fill="#f3d2d9" fillOpacity=".5" stroke="#8b2946" strokeWidth=".9" strokeLinejoin="round">
        {[-70, 70, -36, 36].map(r =>
          <path key={r} transform={`rotate(${r} ${TIP.x} ${TIP.y})`}
            d={`M${TIP.x} ${TIP.y} C ${TIP.x - 8} ${TIP.y - 9} ${TIP.x - 7} ${TIP.y - 19} ${TIP.x} ${TIP.y - 25} C ${TIP.x + 7} ${TIP.y - 19} ${TIP.x + 8} ${TIP.y - 9} ${TIP.x} ${TIP.y} Z`}/>)}
        <path d={`M${TIP.x} ${TIP.y} C ${TIP.x - 10} ${TIP.y - 11} ${TIP.x - 8} ${TIP.y - 24} ${TIP.x} ${TIP.y - 31} C ${TIP.x + 8} ${TIP.y - 24} ${TIP.x + 10} ${TIP.y - 11} ${TIP.x} ${TIP.y} Z`}/>
      </g>
    </g>
    <g className="venue-petals" fill="#a8325c">
      {petals.map(({angle, dx, dy, late}) =>
        <g key={angle} className={late ? 'venue-petal late' : 'venue-petal'}
          style={{'--dx': `${dx.toFixed(1)}px`, '--dy': `${dy.toFixed(1)}px`}}>
          <ellipse cx={TIP.x} cy={TIP.y} rx="1.9" ry="3.8" transform={`rotate(${angle + 90} ${TIP.x} ${TIP.y})`}/>
        </g>)}
    </g>
    <ellipse className="venue-shadow" cx={TIP.x} cy={TIP.y} rx="13" ry="3.6" fill="#4a0a22" fillOpacity=".3"/>
    <g className="venue-pin">
      <path d={`M${TIP.x} ${TIP.y} C ${TIP.x - 4} ${TIP.y - 9} ${TIP.x - 15} ${TIP.y - 16} ${TIP.x - 15} ${TIP.y - 29}
        A 15 15 0 1 1 ${TIP.x + 15} ${TIP.y - 29} C ${TIP.x + 15} ${TIP.y - 16} ${TIP.x + 4} ${TIP.y - 9} ${TIP.x} ${TIP.y} Z`}
        fill={`url(#${pin})`} stroke="#3d0a1d" strokeWidth="1"/>
      <path d={`M${TIP.x - 11} ${TIP.y - 32} A 11.5 11.5 0 0 1 ${TIP.x + 4} ${TIP.y - 42.5}`} fill="none"
        stroke={`url(#${gloss})`} strokeWidth="2.4" strokeLinecap="round"/>
      <circle cx={TIP.x} cy={TIP.y - 29} r="6" fill="#fff6e4" stroke="#3d0a1d" strokeOpacity=".35" strokeWidth=".8"/>
    </g>
  </svg>;
}

// 'still': settled (reduced motion, no IntersectionObserver, or done playing); 'waiting': hidden, ready to play;
// 'playing'. It plays each time the card comes into view, scrolling down or up: once the card is 28% visible, and
// again after it has left the screen entirely (it is reset while out of sight, so it never jumps on screen).
function usePinReveal(card) {
  const [stage, setStage] = useState('still');
  useEffect(() => {
    const el = card.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let timer, playing = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (motion.matches) return;
      if (!entry.isIntersecting) {               // gone from the screen: get ready to play again
        clearTimeout(timer);
        playing = false;
        setStage('waiting');
      } else if (entry.intersectionRatio >= .28 && !playing) {
        playing = true;
        setStage('playing');
        timer = setTimeout(() => setStage('still'), PLAY_MS);   // leave every group static once it has played
      }
    }, {threshold: [0, .28]});
    const sync = () => {
      observer.disconnect();
      clearTimeout(timer);
      playing = false;
      setStage(motion.matches ? 'still' : 'waiting');
      if (!motion.matches) observer.observe(el);
    };
    sync();
    motion.addEventListener('change', sync);
    return () => {
      motion.removeEventListener('change', sync);
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [card]);
  return stage;
}

export default function VenueSection({c, url, label}) {
  const headingId = useId();
  const artId = 'venue-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const card = useRef(null);
  const stage = usePinReveal(card);
  return <section className="venue" id="location" aria-labelledby={headingId}>
    <SilkRise as="h2" variant="heading" id={headingId}>{c.venueLabel}</SilkRise>
    <span className="heading-lotus" aria-hidden="true"><span className="heading-lotus-emblem"/></span>
    <figure ref={card} className={'venue-card' + (stage === 'still' ? '' : ' is-' + stage)}>
      <div className="venue-map"><MapArt id={artId}/></div>
      {c.mapNote && <SilkRise as="p" variant="paragraph" className="venue-map-note">{c.mapNote}</SilkRise>}
      <SilkRise as="figcaption">
        <strong data-silk="heading" className="venue-name">{c.venue}</strong>
        {c.city && <span data-silk="paragraph" className="venue-address">{c.city}</span>}
      </SilkRise>
    </figure>
    <a className="venue-link" href={url} target="_blank" rel="noopener noreferrer">
      <MapPin size={18} aria-hidden="true"/>{label}
    </a>
  </section>;
}
