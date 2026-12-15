import SilkRise from './SilkRise.jsx';
import PaperBackground from './PaperBackground.jsx';
import React,{useCallback,useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {CalendarDays,AlarmClock,ChevronDown,Volume2,VolumeX} from 'lucide-react';
import useInvitationMusic from './useInvitationMusic.js';
import './fonts/akaya-telivigala.css';
import '@fontsource-variable/cormorant-garamond';
import {prepareInvitation,countdown,calendarEvents,calendarPath,googleCalendarUrl} from './event.js';
import ScheduleWave from './ScheduleWave.jsx';
import Celebrant from './Celebrant.jsx';
import EditorialGallery from './EditorialGallery.jsx';
import FamilyPortrait from './FamilyPortrait.jsx';
import Credits from './Credits.jsx';
import Akshinthalu from './Akshinthalu.jsx';
import EnvelopeIntro from './envelope/EnvelopeIntro.jsx';
import VinayakaDrawIn from './VinayakaDrawIn.jsx';
import VenueSection from './VenueMap.jsx';
import {fitPanelPattern} from './panelPattern.js';
import './style.css';
import './countdown.css';
import './english.css';
import './haldi.css';
import './silk-rise.css';
import './credits.css';


function ScheduleDivider() {
  return <span className="schedule-divider" aria-hidden="true">
    <svg className="schedule-divider-motif" viewBox="92 0 72 25" fill="none" stroke="currentColor" strokeWidth="1">
      <path d="M94 12.5l7-3 7 3-7 3-7-3Zm54 0 7-3 7 3-7 3-7-3ZM128 2l8 10.5-8 10.5-8-10.5L128 2Zm-9 10.5c-5-11-16-4-9 0-7 4 4 11 9 0Zm18 0c5-11 16-4 9 0 7 4-4 11-9 0Z"/>
    </svg>
  </span>;
}
function FooterFlowers(){
 return ['left','right'].map(side=><span key={side} className={'lower-botanical flower-botanical side-'+side} aria-hidden="true">
   <img src="/art/family-rose-sprig.webp" alt="" decoding="async" loading="lazy"/>
 </span>);
}
function ScrollSeal(){
 const outer='M32 3C39 3 39 10 45 11C51 12 53 13 53 19C53 25 61 25 61 32C61 39 54 39 53 45C52 51 51 53 45 53C39 54 39 61 32 61C25 61 25 54 19 53C13 52 11 51 11 45C10 39 3 39 3 32C3 25 10 25 11 19C12 13 13 11 19 11C25 10 25 3 32 3Z';
 return <svg className="seal-face" viewBox="0 0 64 64" aria-hidden="true">
   <defs>
    <radialGradient id="seal-silk" cx="43%" cy="28%" r="80%"><stop stopColor="#b12642"/><stop offset="1" stopColor="#621122"/></radialGradient>
    <linearGradient id="seal-zari" x2="1" y2="1"><stop stopColor="#fff1bb"/><stop offset=".4" stopColor="#be7a34"/><stop offset=".68" stopColor="#fae0a1"/><stop offset="1" stopColor="#ae652a"/></linearGradient>
   </defs>
   <path d={outer} fill="#692129" stroke="#673419" strokeWidth="3"/>
   <path d={outer} fill="url(#seal-silk)" stroke="url(#seal-zari)" strokeWidth="2.3"/>
   <path d={outer} transform="translate(3.84 3.84) scale(.88)" fill="none" stroke="#e9b56a" strokeWidth=".8"/>
 </svg>
}
function HeroBotanicals(){
 return <div className="hero-botanicals" aria-hidden="true">
   <div className="hero-foliage foliage-left"><img src="/art/mango-branch-soft.webp" alt=""/></div>
   <div className="hero-foliage foliage-right"><img src="/art/mango-branch-soft.webp" alt=""/></div>
   {['left', 'right'].map(side =>
     <span key={side} className={'hero-garland garland-'+side+'-outer garland-gold-cap'}>
       <img src="/art/garland-gold-cap.webp" alt="" decoding="async"/>
     </span>)}
 </div>
}
function DetailBloom({right=false}){return <img className="detail-bloom" alt="" src={'/art/name-flower-'+(right?'right':'left')+'.webp'}/>}

const eventBellPositions = [
  {length:'long', x:5, delay:-1.4},
  {length:'short', x:10, delay:-3.7},
  {length:'short', x:90, delay:-.8},
  {length:'long', x:95, delay:-4.6}
];

function EventBells() {
  return <div className="event-bells" aria-hidden="true">
    {eventBellPositions.map(({length,x,delay}) => (
      <img key={x} className={'event-bell event-bell-'+length} src={'/art/temple-bell-'+length+'.webp'} alt=""
        style={{'--bell-x':x+'%', '--bell-delay':delay+'s'}}/>
    ))}
  </div>;
}

// Eyelid coordinates follow the pictured eyes at the original illustration size.
function HaldiGirl() {
  const lid = useId();
  return <svg className="haldi-girl" viewBox="0 0 1127 1396" aria-hidden="true">
    <image href="/art/haldi-girl.webp" width="1127" height="1396"/>
    <defs>
      <linearGradient id={lid} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#c27051"/><stop offset=".52" stopColor="#f6ad86"/>
        <stop offset="1" stopColor="#da825d"/>
      </linearGradient>
    </defs>
    {['translate(347 299) rotate(-20)', 'translate(480 237) rotate(-32) scale(-.91 1)'].map(transform =>
      <g key={transform} transform={transform}>
        <g className="haldi-lid">
          <path fill={`url(#${lid})`} d="M-56 -7 Q-45 -43 2 -36 Q43 -31 48 16 Q7 42 -38 22 Q-57 17 -56 -7Z"/>
          <path fill="#321313" d="M47 13 Q-2 32 -52 0 L-47 9 L-60 4 Q-27 44 47 13"/>
        </g>
      </g>)}
  </svg>;
}

// Trace separate strands in the original 724 × 2172 artwork. Each pivots
// just under the flowers, while the leaves above the joints stay still.
const mangoLayers = [
  {path: 'M0 0H724V540H305V327H197V368H114V490H0Z'},
  {path: 'M47 489H114V630H47Z', pivot: '80px 489px'},
  {path: 'M114 367H197V810H114Z', pivot: '150px 367px'},
  {path: 'M197 326H305V911H331V1080H173V911H197Z', pivot: '246px 326px'},
];

function MangoCorner({side}) {
  const id = useId();
  return <svg className={`mango-corner mango-corner-${side}`} viewBox="0 0 590 1080" aria-hidden="true">
    <defs>
      <image id={id} href="/art/haldi-flowers.webp" width="724" height="2172"/>
      {mangoLayers.map(({path}, i) =>
        <clipPath key={i} id={`${id}-${i}`}><path d={path}/></clipPath>)}
    </defs>
    <image href="/art/mango-bracket.webp" x="0" y="-38" width="430" height="215"/>
    {mangoLayers.map(({pivot}, i) =>
      <g key={i} className={pivot && 'mango-strand'} style={{transformOrigin: pivot}}>
        <use href={`#${id}`} clipPath={`url(#${id}-${i})`}/>
      </g>)}
  </svg>;
}

function HaldiPanel({copy, start}) {
  const titleId = useId();
  const {haldi} = copy;
  return <SilkRise as="section" anchor="h3" className="haldi" aria-labelledby={titleId}>
    <span aria-hidden="true" className="haldi-frame">
      <span className="detail-flood"><span className="flood-crest"/></span>
      <span className="detail-glow"><i/></span>
    </span>
    <HaldiGirl/>
    <h3 data-silk="heading" id={titleId}>{haldi.title}</h3>
    <p data-silk="paragraph" className="haldi-name">{copy.name}</p>
    <div className="info-grid haldi-when">
      <DateAndTime start={start} schedule={haldi} zone={copy.zone}/>
    </div>
  </SilkRise>;
}

// The date (its numeral with the weekday and month beneath it) and the time with its alarm clock, as both the Haldi and
// the ceremony show them.
function DateAndTime({start, schedule, zone}) {
  return <>
    <div className="info info-date">
      <time className="date-leaf" dateTime={start.slice(0,10)}>
        <span className="date-day">{schedule.dayNumber}</span>{' '}
        <span className="date-rest"><span className="info-label">{schedule.day}</span>{' '}<strong>{schedule.monthYear}</strong></span>
      </time>
    </div>
    <ScheduleDivider/>
    <div className="info">
      <AlarmClock className="event-clock" aria-hidden="true"/>
      <div>
        {schedule.morning && <div className="info-label">{schedule.morning}</div>}
        <strong><time dateTime={start} title={zone}>{schedule.time}</time></strong>
      </div>
    </div>
  </>;
}

// Green offsets the two ends vertically. Neutral grey pins the sides and the text area.
const archMap = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" preserveAspectRatio="none">
  <linearGradient id="ends" x2="0" y2="1">
    <stop stop-color="#80ff80"/><stop offset=".24" stop-color="#80ff80"/>
    <stop offset=".45" stop-color="#808080"/><stop offset=".55" stop-color="#808080"/>
    <stop offset=".76" stop-color="#800080"/><stop offset="1" stop-color="#800080"/>
  </linearGradient>
  <linearGradient id="corners">
    <stop stop-color="gray"/><stop offset=".09" stop-color="gray"/>
    <stop offset=".16" stop-color="gray" stop-opacity=".88"/>
    <stop offset=".25" stop-color="gray" stop-opacity=".56"/>
    <stop offset=".5" stop-color="gray" stop-opacity="0"/>
    <stop offset=".75" stop-color="gray" stop-opacity=".56"/>
    <stop offset=".84" stop-color="gray" stop-opacity=".88"/>
    <stop offset=".91" stop-color="gray"/><stop offset="1" stop-color="gray"/>
  </linearGradient>
  <rect width="100%" height="100%" fill="url(#ends)"/>
  <rect width="100%" height="100%" fill="url(#corners)"/>
</svg>`);

function ScheduleCard({title, start, schedule, zone}) {
  const headingId = useId();
  const archId = useId();
  const card = useRef(null);
  useLayoutEffect(() => fitPanelPattern(card.current, preload), []);
  return <section ref={card} className="detail-card detail-card-ceremony" aria-labelledby={headingId}>
    <span className="detail-surface" aria-hidden="true" style={{'--arch-filter': `url("#${archId}")`}}>
      <svg width="0" height="0" style={{position:'absolute'}}>
        <filter id={archId} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feImage href={archMap} preserveAspectRatio="none" result="arch"/>
          <feDisplacementMap in="SourceGraphic" in2="arch" xChannelSelector="R" yChannelSelector="G"/>
        </filter>
      </svg>
      <span className="detail-paper">
        <span className="detail-carving"><span className="detail-relief"/></span>
        <span className="detail-gleam"><span className="detail-shine"/></span>
      </span>
      <span className="detail-flood"><span className="flood-crest"/></span>
      <span className="detail-glow"><i/></span>
    </span>
    <span className="schedule-fronds" aria-hidden="true"/>
    <div className="detail-inner">
      <div className="section-name"><DetailBloom/><SilkRise as="h3" variant="heading" id={headingId}>{title}</SilkRise><DetailBloom right/></div>
      <LotusDivider/>
      <div className="schedule-content">
        <div className="info-grid">
          <DateAndTime start={start} schedule={schedule} zone={zone}/>
        </div>
      </div>
    </div>
  </section>;
}

function LotusDivider() {
  return <span className="heading-lotus" aria-hidden="true">
    <span className="heading-lotus-emblem"/>
  </span>;
}

// A red flip tile: the number on the upper leaf, the unit on the lower half, a gold hinge between. When the value
// changes, the leaf carrying the old number falls forward over the hinge and reveals the new number beneath it; its
// back face is the lower half, so it lands exactly over it. See .count-card in countdown.css.
function CountdownCard({value, previous, unit}) {
  const digits = String(value).padStart(2, '0');
  const oldDigits = String(previous).padStart(2, '0');
  const flipping = previous !== value;

  return <div className="count-card">
    <span className="count-readable">{value} {unit}</span>
    <span className="count-tile" aria-hidden="true">
      <span className="count-half count-top"><span className="count-number">{digits}</span></span>
      <span className="count-half count-bottom"><span className="count-unit">{unit}</span></span>
      {flipping && <span className="count-shade" key={'shade' + value}/>}
      {flipping && <span className="count-leaf" key={value}>
        <span className="count-face count-face-front"><span className="count-number">{oldDigits}</span></span>
        <span className="count-face count-face-back"><span className="count-unit">{unit}</span></span>
      </span>}
      <span className="count-hinge"><i/><i/></span>
    </span>
  </div>;
}

// Save-to-calendar choices for the ceremony, always shown under the countdown: a Google link (Google Calendar can't
// open .ics files on Android), plus the .ics file for every other calendar.
function CalendarMenu({c, lang, events, timeZone}) {
  const headingId = useId();
  return <div className="calendar-menu">
    <h3 id={headingId} className="countdown-calendar"><CalendarDays size={18} aria-hidden="true"/>{c.calendar}</h3>
    <ul className="calendar-options" aria-labelledby={headingId}>
      {events.map(item => <li key={item.uid}>
        <a href={googleCalendarUrl(item, timeZone)} target="_blank" rel="noopener noreferrer">
          <span>{c.calendarGoogle}</span><small>{item.title}</small>
          <span className="count-hinge" aria-hidden="true"><i/><i/></span>
        </a>
      </li>)}
      <li>
        <a href={calendarPath(lang)} type="text/calendar">
          <span>{c.calendarFile}</span><small>{events.map(item => item.title).join(' · ')}</small>
          <span className="count-hinge" aria-hidden="true"><i/><i/></span>
        </a>
      </li>
    </ul>
  </div>;
}

function Counter({c,start,calendar}) {
  const section = useRef(null);
  const [time, setTime] = useState(() => {
    const current = countdown(start);
    return {current, previous: current};
  });
  useEffect(() => {
    let timer;
    let near = !('IntersectionObserver' in window);
    const target = Date.parse(start);
    const update = (animate = true) => {
      const now = Date.now();
      const current = countdown(start, now);
      // Align each tick with the event boundary, even after a background pause.
      const remaining = target - now;
      if (remaining > 0) timer = setTimeout(update, remaining % 1000 || 1000);
      setTime(time => animate && current.every((value, i) => value === time.current[i])
        ? time
        : {current, previous: animate ? time.current : current});
    };
    const sync = () => {
      clearTimeout(timer);
      if (!near || document.hidden) return;
      // Catch up before the timer enters view, without flipping from stale digits.
      update(false);
    };
    const observer = near ? null : new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      sync();
    }, {rootMargin: '200px 0px'});
    observer?.observe(section.current);
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', sync);
      clearTimeout(timer);
    };
  }, [start]);
  const active = time.current.some(Boolean);

  return <section ref={section} className="countdown" aria-labelledby="countdown-title">
    <span className="count-art count-emblem" aria-hidden="true"/>
    <SilkRise as="h2" variant="heading" id="countdown-title" className={active ? undefined : 'count-elapsed'}>
      {active ? c.saveDate || c.countdown : c.elapsed}
    </SilkRise>
    <LotusDivider/>
    <div className="countdown-clock" role="timer" aria-label={c.countdown}>
      {time.current.map((value, i) => (
        <CountdownCard key={i} value={value} previous={time.previous[i]} unit={c.units[i]}/>
      ))}
    </div>
    {calendar}
  </section>;
}
// The page's scroll-driven effects. Rendered last, after everything below the hero, so they start once every element
// they look for exists (see App: the page below the hero mounts once the hero's picture is ready).
function useMotionEffect(start) {
 useEffect(()=>{
   if(!window.IntersectionObserver)return;
   const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
   let stop;
   const sync=()=>{
     stop?.();
     stop=motion.matches?undefined:start();
   };
   sync();
   motion.addEventListener('change',sync);
   return()=>{motion.removeEventListener('change',sync);stop?.()};
 },[start]);
}
function PageEffects({anchor}){
 useLayoutEffect(()=>{
   // The initial fragment may have been resolved before data.json mounted its target.
   // Leave a position already restored by the browser alone.
   if(anchor && !window.scrollY){
     document.getElementById(anchor)?.scrollIntoView({behavior:'instant'});
   }
 },[anchor]);
 useMotionEffect(startReveals);
 useMotionEffect(startPanelFlow);
 return null;
}
function startReveals(){
   const all=document.querySelectorAll('.detail-card, .heading-lotus, .haldi-when');
   const obs=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{if(isIntersecting){target.classList.add('seen');obs.unobserve(target)}}),{threshold:.13});
   all.forEach(e=>{
     if(e.matches('.heading-lotus')||e.getBoundingClientRect().top>innerHeight*.88){
       e.classList.add('armed');
       obs.observe(e);
     }
   });
   return()=>{
     obs.disconnect();
     all.forEach(e=>e.classList.remove('armed'));
   };
}
 // Scroll-synced liquid colour in the event panels (the Haldi and the ceremony). Each panel already carries its finished colour; a deeper shade of
 // the same colour (.detail-flood) covers the part below a water line and slides down out of the way. The line chases
 // the bottom of the screen with easing, so while you scroll the colour visibly flows down the panel like water, and at rest everything on screen is in its finished
 // colour. The water line ripples sideways on its own (a CSS animation) and swells with the speed of the flow; a soft
 // light drifts across each panel. Keep motion outside the arch filters so the carved layers can be cached.
function startPanelFlow(){
   if(!window.ResizeObserver)return;
   const sequence=document.querySelector('.schedule-sequence');
   if(!sequence)return;
   const panels=[...sequence.querySelectorAll('.detail-card, .haldi')].map(card=>({
     card,surface:card.querySelector('.detail-surface, .haldi-frame'),flood:card.querySelector('.detail-flood'),crest:card.querySelector('.flood-crest'),
     glow:card.querySelector('.detail-glow i'),
     painted:null,crestHeight:0,
   }));
   // At rest the water line sits one crest below the screen, so the settled screen shows no flood at all.
   const measureCrests=()=>panels.forEach(panel=>{panel.crestHeight=panel.crest.offsetHeight});
   const near=new Set();
   let frame=0;
   let dirty=true;
   let energy=0;
   let last=0;
   // Easing and decay are time-based, so the water feels the same at 60, 90 or 120 frames a second.
   const place=(panel,box,height,follow)=>{
     // Water line in px from the top of the panel surface: one resting crest below the bottom of the screen, so the
     // settled screen never shows the flood, while the line's lag shows it flowing during a scroll. Kept just outside
     // the surface when the panel is off screen.
     const goal=Math.min(Math.max(height-box.top+panel.crestHeight*1.1+2,0),box.height+160);
     const current=panel.painted??goal;
     const next=Math.abs(goal-current)<.5?goal:current+(goal-current)*follow;
     if(next!==panel.painted)panel.flood.style.transform=`translate3d(0,${next.toFixed(1)}px,0)`;
     panel.painted=next;
     const pass=Math.min(1,Math.max(0,(height-box.top)/(height+box.height)));
     const at=1-pass;
     const light=`translate3d(${(at*100).toFixed(2)}%,0,0)`;
     if(panel.light!==light){panel.glow.style.transform=light;panel.light=light}
     return [next!==goal,Math.abs(next-current)];
   };
   const update=now=>{
     frame=0;
     const dt=last?Math.max(.001,Math.min(.1,(now-last)/1000)):1/60;
     last=now;
     const follow=1-Math.exp(-dt/.2);  // the water trails the screen by about a fifth of a second
     const height=window.innerHeight;
     let moving=false;
     let flow=0;
     // Read both cards before changing either transform during the handover.
     if(dirty){
       for(const panel of near)panel.box=panel.surface.getBoundingClientRect();
       dirty=false;
     }
     for(const panel of near){
       const [chasing,speed]=place(panel,panel.box,height,follow);
       moving||=chasing;
       flow=Math.max(flow,speed/(dt*60));  // px per 60fps frame
     }
     energy=Math.max(energy*Math.exp(-dt/.33),Math.min(1,flow/45));
     const scale=`1 ${(1+energy*1.7).toFixed(3)}`;
     for(const panel of near)panel.crest.style.scale=scale;
     if(moving||energy>.02)frame=requestAnimationFrame(update);
     else last=0;
   };
   const schedule=()=>{dirty=true;if(near.size&&!frame)frame=requestAnimationFrame(update)};
   // Start every panel at its true position so nothing flashes before the first scroll.
   sequence.classList.add('is-flowing');
   measureCrests();
   for(const panel of panels)panel.box=panel.surface.getBoundingClientRect();
   for(const panel of panels)place(panel,panel.box,window.innerHeight,1);
   // Toolbar motion changes the viewport, not the stable crest sizes.
   const sizes=new ResizeObserver(()=>{measureCrests();schedule()});
   panels.forEach(panel=>sizes.observe(panel.surface));
   const observer=new IntersectionObserver(entries=>{
     for(const {target,isIntersecting} of entries){
       const panel=panels.find(item=>item.card===target);
       if(isIntersecting)near.add(panel);
       else{
         near.delete(panel);
         // Park the tint on the correct side before a fast return scroll.
         place(panel,panel.surface.getBoundingClientRect(),window.innerHeight,1);
       }
       panel.card.classList.toggle('is-near',isIntersecting);
     }
     if(!near.size){
       cancelAnimationFrame(frame);
       frame=last=energy=0;
     }else schedule();
   },{rootMargin:'65% 0px'});
   panels.forEach(panel=>observer.observe(panel.card));
   window.addEventListener('scroll',schedule,{passive:true});
   window.addEventListener('resize',schedule,{passive:true});
   return()=>{
     observer.disconnect();
     window.removeEventListener('scroll',schedule);
     sizes.disconnect();
     window.removeEventListener('resize',schedule);
     cancelAnimationFrame(frame);
     sequence.classList.remove('is-flowing');
     panels.forEach(panel=>{panel.card.classList.remove('is-near');panel.flood.style.transform='';panel.glow.style.transform='';panel.crest.style.scale='';});
   };
}
// Mobile browser chrome changes the visible height mid-gesture. Keep one
// layout for the artwork and all sections above the scroll position.
function readViewport(){
  return {width:window.innerWidth,height:window.innerHeight};
}
function useInvitationViewport(){
  const [viewport,setViewport]=useState(readViewport);
  useLayoutEffect(()=>{
    const touch=window.matchMedia('(pointer: coarse)');
    const resize=()=>{
      const {width,height}=readViewport();
      if(width===viewport.width && height===viewport.height)return;
      const sameOrientation=(width>height)===(viewport.width>viewport.height);
      if(width===viewport.width && sameOrientation && touch.matches &&
         Math.abs(height-viewport.height)<=Math.max(120,Math.max(height,viewport.height)*.2))return;
      setViewport({width,height});
    };
    window.addEventListener('resize',resize);
    return ()=>window.removeEventListener('resize',resize);
  },[viewport]);
  return viewport;
}
// Load and decode a picture once; later calls share the same promise.
const pictures=new Map();
function preload(src){
 if(!pictures.has(src)){
   const image=new Image();
   image.fetchPriority='high';
   image.src=src;
   pictures.set(src,image.decode().catch(()=>{}));
 }
 return pictures.get(src);
}
function App({event,copy,gallery,portrait,celebrantPhoto,credits}){
 const hasCelebrant=Boolean(celebrantPhoto && copy.te.celebrant && copy.en.celebrant);
 const {width,height}=useInvitationViewport();
 const aspect=width/height;
 const tallPortrait=width<=670 && aspect<=12/25;
 const mediumPortrait=width<=670 && aspect<=8/15;
 const [lang,setLang]=useState('te');
 const c=copy[lang];
 const hasHaldi=Boolean(event.haldiStart&&c.haldi);
 // The sealed envelope opens first, unless the link points straight at a section (#ceremony and so on).
 // 'envelope' while it waits and opens, 'handover' while the hero lifts out of the pocket, then 'done'.
 const [anchor]=useState(()=>{
   const id=location.hash.slice(1);
   const targets=['ceremony','ceremony-title','countdown-title','guest-name'];
   if(hasCelebrant)targets.push('celebrant','meet-heading');
   if(c.venue)targets.push('location');
   return targets.includes(id)?id:null;
 });
 const [intro,setIntro]=useState(()=>anchor?'done':'envelope');
 // The page mounts once the envelope's artwork is ready (or has failed), so on a slow connection the envelope gets the
 // whole connection first; the page then loads behind the sealed envelope while the guest looks at it and taps.
 const [pageOn,setPageOn]=useState(()=>!!anchor);
 const phoneArt=aspect<=6/11;
 const portraitArt=aspect<=6/5;
 // What the hand-over to the page waits for (at most 20 seconds, see EnvelopeIntro): the hero picture for
 // this screen, its gold title ribbon and the fonts. The hero picture is requested first, at high priority, the
 // moment the envelope is ready and before the page mounts, so nothing else gets ahead of it.
 const scene=phoneArt?'portrait':portraitArt?'tablet':'landscape';
 const heroArt=scene==='landscape'?'/art/ceremony.webp':'/art/ceremony-'+scene+'.webp';
 const pageReady=useCallback(()=>Promise.all([preload(heroArt),preload('/art/ceremony-label.webp'),document.fonts?.ready]),[heroArt]);
 const showPage=useCallback(()=>{preload(heroArt);setPageOn(true)},[heroArt]);
 // Below the hero, the page (event panels, countdown, gallery, family) mounts once the hero's pictures are ready, or
 // when the opening ends, so on a slow connection the hero loads first. A link to a section shows it all at once.
 const [restOn,setRestOn]=useState(()=>!!anchor);
 useEffect(()=>{
   if(!pageOn||restOn)return;
   let live=true;
   pageReady().then(()=>{if(live)setRestOn(true)});
   return()=>{live=false};
 },[pageOn,restOn,pageReady]);
 useEffect(()=>{if(intro==='done')setRestOn(true)},[intro]);
 const music=useInvitationMusic();
 const musicLabel=lang==='te'?(music.playing?'సంగీతం ఆపండి':'సంగీతం వినండి'):(music.playing?'Pause music':'Play music');
 const introHandover=useCallback(()=>{window.scrollTo({top:0,behavior:'instant'});setIntro('handover')},[]);
 const introDone=useCallback(()=>{
   setIntro('done');
   if(document.activeElement===document.body||!document.activeElement)document.getElementById('guest-name')?.focus({preventScroll:true});
 },[]);
 useEffect(()=>{
   document.documentElement.classList.toggle('envelope-lock',intro!=='done');
   return()=>document.documentElement.classList.remove('envelope-lock');
 },[intro]);
 useEffect(()=>{document.documentElement.lang=lang;document.title='Demo · '+c.page;},[lang,c.page]);
 const map=event.mapsPin||'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(event.mapsSearch);
 return <>
 {intro!=='done'&&<EnvelopeIntro opening={intro==='handover'} c={c} copy={copy} lang={lang} onLanguage={setLang} onReady={showPage} pageReady={pageReady} onOpen={music.prepare} onReveal={music.play} onHandover={introHandover} onDone={introDone}/>}
 {intro==='done'&&<Akshinthalu/>}
 {pageOn&&<main style={{'--screen-unit':height/100+'px'}} data-compact={aspect>=.5 || undefined} data-short={height<=600 || undefined} className={'invitation '+lang+(intro==='envelope'?' envelope-waiting':intro==='handover'?' opening-site':'')} inert={intro!=='done'}>
   <section className="hero" aria-labelledby="guest-name">
     <div className={'art art-'+scene} aria-hidden="true" style={{'--scene':'url("'+heroArt+'")'}}>
       {scene==='landscape'&&
         <svg className="art-extension" viewBox="0 0 5120 1024" preserveAspectRatio="xMinYMid slice" focusable="false">
           <defs>
             <pattern id="canopy-repeat" width="290" height="1024" patternUnits="userSpaceOnUse">
               <image href={heroArt} x="-912" width="1536" height="1024"/>
               <svg x="145" width="145" height="1024" overflow="hidden">
                 <image href={heroArt} transform="translate(1057 0) scale(-1 1)" width="1536" height="1024"/>
               </svg>
             </pattern>
           </defs>
           <rect width="100%" height="100%" fill="url(#canopy-repeat)"/>
         </svg>}
       <PaperBackground/>
     </div>
     <div className="hero-light" aria-hidden="true"/><HeroBotanicals/>
     <div className="language" role="group" aria-label={lang==='te'?'భాష మరియు సంగీతం':'Language and music'}>
       <button type="button" lang="te" aria-label="తెలుగు" aria-pressed={lang==='te'} onClick={()=>setLang('te')}>తె</button>
       <button type="button" lang="en" aria-label="English" aria-pressed={lang==='en'} onClick={()=>setLang('en')}>EN</button>
       <button type="button" className="music-toggle" aria-label={musicLabel} title={musicLabel} onClick={music.toggle}>
         {music.playing?<Volume2 size={17} aria-hidden="true"/>:<VolumeX size={17} aria-hidden="true"/>}
       </button>
     </div>
     <div className="hero-copy">
       <div className="hero-item mark"><VinayakaDrawIn trigger={intro==='done'}/><p>{c.invocation}</p></div>
       <p className="lede hero-item">{c.intro}</p>
       <div className="name-line hero-item"><img className="name-flower" src="/art/name-flower-left.webp" alt="" width="320" height="320"/><h1 id="guest-name" tabIndex={-1}>{c.name}{c.nameSuffix}</h1><img className="name-flower" src="/art/name-flower-right.webp" alt="" width="320" height="320"/></div>
       <LotusDivider/>
       <div className="ribbon hero-item"><img className="ribbon-art" src="/art/ceremony-label.webp" alt=""/><span>{c.title}</span></div>
       <p className="inviting hero-item">{c.invite.map(line=><span key={line}>{line}</span>)}</p>
     </div>
     <a className="scroll-link" href={hasCelebrant?'#celebrant':'#ceremony'} aria-label={hasCelebrant?c.celebrant.heading:c.details}><ScrollSeal/><ChevronDown className="seal-chevron" size={22} strokeWidth={2}/></a>
   </section>
   {restOn&&<div className="plaster-flow">
    <PaperBackground/>
    {hasCelebrant && <Celebrant copy={c} photo={celebrantPhoto} frameHeight={tallPortrait ? 974 : mediumPortrait ? 790 : 597}/>}
   <section className="details" id="ceremony" aria-labelledby="ceremony-title">
     <MangoCorner side="left"/>
     <MangoCorner side="right"/>
     <div className="schedule-heading">
       <div className="section-name"><DetailBloom/><SilkRise as="h2" variant="heading" id="ceremony-title">{c.details}</SilkRise><DetailBloom right/></div>
       <LotusDivider/>
     </div>
     <div className={hasHaldi ? 'schedule-sequence with-join' : 'schedule-sequence'}>
       {hasHaldi ? <>
         <HaldiPanel copy={c} start={event.haldiStart}/>
         <ScheduleWave position="join">
           <EventBells/>
         </ScheduleWave>
       </> : <ScheduleWave position="top"><EventBells/></ScheduleWave>}
       <ScheduleCard title={c.pageTitle || c.title} start={event.start} schedule={c} zone={c.zone}/>
     </div>
     <Counter c={c} start={event.start}
       calendar={<CalendarMenu c={c} lang={lang} events={calendarEvents(event, copy, lang)} timeZone={event.timeZone}/>}/>
     {c.venue && <VenueSection c={c} url={map} label={event.mapsPin ? c.pin : c.directions}/>}
   </section>
   {gallery?.photos?.length >= 4 && c.gallery && <EditorialGallery photos={gallery.photos} copy={c.gallery} lang={lang}/>}
   <footer className="footer">
     <div className="family">
       <SilkRise className="family-copy">
         <p data-silk="subtitle" className="footer-label">{c.hosts}</p>
         <LotusDivider/>
         <div className="family-names">
           <FooterFlowers/>
           <h2 data-silk="heading">{c.family}</h2>
         </div>
         <p data-silk="paragraph">{c.signoff}</p>
         <p data-silk="paragraph" className="blessings">{c.blessings}</p>
       </SilkRise>
     </div>
     {portrait && <FamilyPortrait photo={portrait} alt={portrait.alt[lang]}/>}
     <Credits credits={credits}/>
   </footer>
   <PageEffects anchor={anchor}/>
   </div>}
 </main>}
 </>
}
const root = createRoot(document.getElementById('root'));

async function loadInvitation() {
  try {
    const response = await fetch('/data.json', {cache: 'no-cache'});
    if (!response.ok) throw new Error('Invitation data HTTP ' + response.status);
    const data = await response.json();
    root.render(<App {...prepareInvitation(data)} gallery={data.gallery} portrait={data.portrait} celebrantPhoto={data.celebrantPhoto} credits={data.credits}/>);
  } catch (error) {
    console.error(error);
    root.render(<main lang="en" role="alert">
      <p>Unable to load the invitation.</p>
      <button onClick={loadInvitation}>Try again</button>
    </main>);
  }
}

loadInvitation();
