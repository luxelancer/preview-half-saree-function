import React,{useEffect,useId,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {CalendarDays,AlarmClock,MapPin,ChevronDown} from 'lucide-react';
import '@fontsource/akaya-telivigala/telugu-400.css';
import '@fontsource-variable/cormorant-garamond';
import '@fontsource/allura/latin-400.css';
import {prepareInvitation,countdown,calendarFile} from './event.js';
import './style.css';
import './countdown.css';

const mobileHeroArt = '/art/ceremony-mobile-peach.webp';

function Vinayaka(){return <span className="ganesh vinayaka" aria-hidden="true">
  <img src="/art/vinayaka-brass.webp" alt="" width="440" height="440"/>
</span>}
function ScheduleDivider() {
  return <div className="schedule-divider" aria-hidden="true">
    <svg className="schedule-divider-motif" viewBox="92 0 72 25" fill="none" stroke="currentColor" strokeWidth="1">
      <path d="M94 12.5l7-3 7 3-7 3-7-3Zm54 0 7-3 7 3-7 3-7-3ZM128 2l8 10.5-8 10.5-8-10.5L128 2Zm-9 10.5c-5-11-16-4-9 0-7 4 4 11 9 0Zm18 0c5-11 16-4 9 0 7 4-4 11-9 0Z"/>
    </svg>
  </div>;
}
function FooterFlowers(){
 return ['left','right'].map(side=><span key={side} className={'lower-botanical flower-botanical side-'+side} aria-hidden="true">
   <img src="/art/family-rose-sprig.webp" alt="" decoding="async" loading="lazy"/>
 </span>);
}
const petals = [[30,25,-2,14],[75,18,-6,18],[82,58,-8,21],[17,14,-9,19],[66,40,-4,23],[42,12,-7,17]];
function Petals(){return <div className="petals" aria-hidden="true">{petals.map(([x,y,delay,dur])=><i key={x} style={{'--x':x+'%','--y':y+'%','--delay':delay+'s','--dur':dur+'s'}}/>)}</div>}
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
   <div className="hero-foliage foliage-left"><img src="/art/mango-branch.webp" alt=""/></div>
   <div className="hero-foliage foliage-right"><img src="/art/mango-branch.webp" alt=""/></div>
   <img className="hero-garland garland-left-outer" src="/art/jasmine-long.webp" alt=""/>
   <img className="hero-garland garland-left-inner" src="/art/jasmine-short.webp" alt=""/>
   <img className="hero-garland garland-right-outer" src="/art/jasmine-short.webp" alt=""/>
   <img className="hero-garland garland-right-inner" src="/art/jasmine-long.webp" alt=""/>
 </div>
}
function DetailBloom({right=false}){return <img className="detail-bloom" alt="" src={'/art/name-flower-'+(right?'right':'left')+'.webp'}/>}

// Samples along the gold ribbon in the 2172 × 157 trim image, from left to right.
const trimRibbonY = [
  9,9,9,11,14,20,29,38,46,57,67,76,85,93,99,106,109,110,108,105,
  104,105,108,110,108,101,96,88,77,70,60,58,55,56,59,63,68,75,77,77,72
];
const trimArtworkScale = 1.01;
const trimRibbonPoints = trimRibbonY.map((y,i) => ({
  x: `${Math.max(0,Math.min(100,50+(i*2.5-50)*trimArtworkScale)).toFixed(3)}%`,
  y: `calc(var(--schedule-trim-height) * ${(y/157).toFixed(5)})`
}));
const schedulePaperEdges = {
  '--schedule-trim-width': `${trimArtworkScale * 100}%`,
  '--schedule-wave-top': trimRibbonPoints.map(({x,y}) => `${x} ${y}`).join(','),
  '--schedule-wave-bottom': trimRibbonPoints.slice().reverse()
    .map(({x,y}) => `${x} calc(100% - var(--schedule-trim-height) + ${y})`).join(',')
};

// Anchor the top of each chain to the gold ribbon in both border images.
const eventBellPositions = [
  {length:'long', x:5, trim:9/157, join:262/724, delay:-1.4},
  {length:'short', x:10, trim:14/157, join:274/724, delay:-3.7},
  {length:'short', x:90, trim:68/157, join:371/724, delay:-.8},
  {length:'long', x:95, trim:77/157, join:376/724, delay:-4.6}
];

function EventBells({edge}) {
  return <div className={'event-bells event-bells-'+edge} aria-hidden="true">
    {eventBellPositions.map(({length,x,trim,join,delay}) => (
      <img key={x} className={'event-bell event-bell-'+length} src={'/art/temple-bell-'+length+'.webp'} alt=""
        style={{'--bell-x':x+'%', '--bell-anchor':edge==='join'?join:trim, '--bell-delay':delay+'s'}}/>
    ))}
  </div>;
}

function ScheduleCard({variant, title, start, schedule, zone, venueLabel, directions, topBells = false}) {
  const headingId = useId();
  return <section className={'detail-card detail-card-'+variant} aria-labelledby={headingId}>
    <span className="detail-paper" aria-hidden="true"/>
    <span className="schedule-fronds" aria-hidden="true"/>
    <span className="schedule-corner" aria-hidden="true"/>
    {topBells && <EventBells edge="trim"/>}
    <div className="detail-inner">
      <div className="section-name"><DetailBloom/><h3 id={headingId}>{title}</h3><DetailBloom right/></div>
      <LotusDivider heading/>
      <div className="info-grid">
        <div className="info">
          <CalendarDays aria-hidden="true"/>
          <div><div className="info-label">{schedule.day}</div><strong><time dateTime={start.slice(0,10)}>{schedule.date}</time></strong></div>
        </div>
        <ScheduleDivider/>
        <div className="info">
          <AlarmClock aria-hidden="true"/>
          <div><div className="info-label">{schedule.morning}</div><strong><time dateTime={start} title={zone}>{schedule.time}</time></strong></div>
        </div>
        {venueLabel && <>
          <ScheduleDivider/>
          <div className="info" id={directions ? 'location' : undefined}>
            <MapPin aria-hidden="true"/>
            <div>
              <div className="info-label">{venueLabel}</div>
              <strong>{schedule.venue}</strong>
              {schedule.city && <p className="schedule-address">{schedule.city}</p>}
              {directions && <a className="schedule-map-link" href={directions.url} target="_blank" rel="noopener noreferrer">{directions.label}</a>}
            </div>
          </div>
        </>}
      </div>
    </div>
  </section>;
}

function LotusDivider({heading = false}) {
  return <span className={heading ? 'count-divider heading-lotus' : 'count-divider'} aria-hidden="true">
    <span className={heading ? 'heading-lotus-emblem' : 'count-art count-lotus'}/>
  </span>;
}

function CountdownCard({value, previous, unit}) {
  const digits = String(value).padStart(2, '0');
  const oldDigits = String(previous).padStart(2, '0');

  return <div className="count-card">
    <span className="count-readable">{value}</span>
    <span className="count-digits" aria-hidden="true">
      <span className="count-number">{digits}</span>
      {previous !== value && (
        <span className="count-flip" key={value}>
          <span className="count-flap count-flap-top"><span className="count-number">{oldDigits}</span></span>
          <span className="count-flap count-flap-hold"><span className="count-number">{oldDigits}</span></span>
          <span className="count-flap count-flap-bottom"><span className="count-number">{digits}</span></span>
        </span>
      )}
    </span>
    <LotusDivider/>
    <span className="count-unit">{unit}</span>
  </div>;
}

function Counter({c,start,onSaveCalendar}) {
  const [time, setTime] = useState(() => {
    const current = countdown(start);
    return {current, previous: current};
  });
  useEffect(() => {
    const update = () => {
      const current = countdown(start);
      setTime(time => current.every((value, i) => value === time.current[i])
        ? time
        : {current, previous: time.current});
    };
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [start]);
  const active = time.current.some(Boolean);

  return <section className="countdown" aria-labelledby="countdown-title">
    <span className="count-art count-emblem" aria-hidden="true"/>
    <h2 id="countdown-title" className={active ? undefined : 'count-elapsed'}>
      {active ? c.saveDate || c.countdown : c.elapsed}
    </h2>
    <LotusDivider heading/>
    <div className="countdown-clock" role="timer" aria-label={c.countdown}>
      {time.current.map((value, i) => (
        <CountdownCard key={i} value={value} previous={time.previous[i]} unit={c.units[i]}/>
      ))}
    </div>
    <button type="button" className="countdown-calendar" onClick={onSaveCalendar}>
      <CalendarDays size={18} aria-hidden="true"/>{c.calendar}
    </button>
  </section>;
}
function saveCalendar(event){
 const url=URL.createObjectURL(new Blob([calendarFile(event)],{type:'text/calendar;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download=event.summary.replace(/[^a-z0-9]+/gi,'-')+'.ics';document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),3000);
}
function App({event,copy}){
 const [lang,setLang]=useState(()=>{try{return localStorage.getItem('invitation-language')==='en'?'en':'te'}catch{return 'te'}});
 const c=copy[lang];
 const hasHaldi=Boolean(event.haldiStart&&c.haldi);
 useEffect(()=>{document.documentElement.lang=lang;document.title=c.page;try{localStorage.setItem('invitation-language',lang)}catch{}},[lang,c.page]);
 useEffect(()=>{
   if(!('IntersectionObserver' in window)||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   const all=document.querySelectorAll('.reveal, .detail-card, .heading-lotus, .schedule-join, .schedule-edge-ornament');
   const obs=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{if(isIntersecting){target.classList.add('seen');obs.unobserve(target)}}),{threshold:.13});
   all.forEach(e=>{
     if(e.matches('.heading-lotus, .schedule-join, .schedule-edge-ornament')||e.getBoundingClientRect().top>innerHeight*.88){
       e.classList.add('armed');
       obs.observe(e);
     }
   });
   return()=>obs.disconnect();
 },[]);
 const map=event.mapsPin||'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(event.mapsSearch);
 return <main className={'invitation '+lang}>
   <meta name="description" content={event.description}/>
   <meta property="og:title" content={event.summary}/>
   <meta property="og:description" content={event.description}/>
   <meta property="og:type" content="website"/>
   <meta property="og:image" content={new URL('/art/share.webp', document.baseURI).href}/>
   <section className="hero" aria-labelledby="guest-name">
     <picture className="art"><source media="(max-width: 1100px) and (max-aspect-ratio: 4/5)" srcSet={mobileHeroArt}/><img src="/art/ceremony.webp" alt="" fetchPriority="high" width="1536" height="1024"/></picture>
     <div className="art art-wide" aria-hidden="true">
       {[['left',0,793],['plaster-left',793,241],['jasmine',1034,55],['plaster-right',1089,151],['right',1240,296]].map(([part,x,width])=>
         <svg key={part} viewBox={x+' 0 '+width+' 1024'} preserveAspectRatio="none" focusable="false">
           <image href="/art/ceremony.webp" width="1536" height="1024"/>
         </svg>
       )}
     </div>
     <div className="art art-phone" aria-hidden="true">
       {[['canopy',0,185],['plaster',185,490],['floor',675,600]].map(([part,y,height])=>
         <svg key={part} viewBox={'0 '+y+' 850 '+height} preserveAspectRatio="none" focusable="false">
           <image href={mobileHeroArt} width="850" height="1275"/>
         </svg>
       )}
     </div>
     <div className="hero-light" aria-hidden="true"/><HeroBotanicals/><Petals/>
     <div className="language" role="group" aria-label="Language">
       <button type="button" lang="te" aria-label="తెలుగు" aria-pressed={lang==='te'} onClick={()=>setLang('te')}>తె</button>
       <button type="button" lang="en" aria-label="English" aria-pressed={lang==='en'} onClick={()=>setLang('en')}>EN</button>
     </div>
     <div className="hero-copy">
       <div className="hero-item mark"><Vinayaka/><p>{c.invocation}</p></div>
       <p className="lede hero-item">{c.intro}</p>
       <div className="name-line hero-item"><img className="name-flower" src="/art/name-flower-left.webp" alt="" width="320" height="320"/><h1 id="guest-name">{c.name}{c.nameSuffix}</h1><img className="name-flower" src="/art/name-flower-right.webp" alt="" width="320" height="320"/></div>
       <LotusDivider heading/>
       <div className="ribbon hero-item"><img className="ribbon-art" src="/art/ceremony-label.webp" alt=""/><span>{c.title}</span></div>
       <p className="inviting hero-item">{c.invite.map(line=><span key={line}>{line}</span>)}</p>
     </div>
     <div className="hero-seam" aria-hidden="true"/>
     <a className="scroll-link" href="#ceremony" aria-label={c.scroll}><ScrollSeal/><ChevronDown className="seal-chevron" size={22} strokeWidth={2}/></a>
   </section>
   <div className="plaster-flow">
    <div className="plaster-background" aria-hidden="true">
      <svg viewBox="475 145 805 505" preserveAspectRatio="none" focusable="false">
        <image href="/art/ceremony.webp" width="1536" height="1024"/>
      </svg>
    </div>
   <section className="details" id="ceremony" aria-labelledby="ceremony-title">
     <img className="earth-corner earth-corner-left" src="/art/earth-corner.webp" alt=""/>
     <img className="earth-corner earth-corner-right" src="/art/earth-corner.webp" alt=""/>
     <div className="schedule-heading">
       <div className="section-name"><DetailBloom/><h2 id="ceremony-title">{c.details}</h2><DetailBloom right/></div>
       <LotusDivider heading/>
     </div>
     <div className={hasHaldi ? 'schedule-sequence with-join' : 'schedule-sequence'} style={schedulePaperEdges}>
       <span className="schedule-edge-ornament schedule-edge-top" aria-hidden="true"/>
       {hasHaldi && <>
         <ScheduleCard variant="haldi" topBells title={c.haldi.title} start={event.haldiStart}
           schedule={c.haldi} zone={c.zone} venueLabel={c.venueLabel}/>
         <div className="schedule-join" aria-hidden="true">
           <div className="schedule-join-backdrop"><span className="schedule-join-art"/></div>
           <span className="schedule-corner schedule-join-pot"/>
           <EventBells edge="join"/>
         </div>
       </>}
       <ScheduleCard variant="ceremony" topBells={!hasHaldi} title={c.pageTitle || c.title} start={event.start} schedule={c}
         zone={c.zone} venueLabel={c.venueLabel}
         directions={{url:map, label:event.mapsPin ? c.pin : c.directions}}/>
       <span className="schedule-edge-ornament schedule-edge-bottom" aria-hidden="true"/>
     </div>
     <Counter c={c} start={event.start} onSaveCalendar={()=>saveCalendar(event)}/>
   </section>
   <footer className="footer">
     <div className="family reveal">
       <FooterFlowers/>
       <p className="footer-label">{c.hosts}</p><h2>{c.family}</h2><LotusDivider heading/>
       <p>{c.signoff}</p><p className="blessings">{c.blessings}</p>
     </div>
   </footer>
   </div>
 </main>
}
const root = createRoot(document.getElementById('root'));

async function loadInvitation() {
  try {
    const response = await fetch('/data.json', {cache: 'no-cache'});
    if (!response.ok) throw new Error('Invitation data HTTP ' + response.status);
    const invitation = prepareInvitation(await response.json());
    root.render(<App {...invitation}/>);
  } catch (error) {
    console.error(error);
    root.render(<main lang="en" role="alert">
      <p>Unable to load the invitation.</p>
      <button onClick={loadInvitation}>Try again</button>
    </main>);
  }
}

loadInvitation();
