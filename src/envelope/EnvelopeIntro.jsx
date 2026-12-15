import React, {useEffect, useRef, useState} from 'react';
import './envelope.css';

const flap = 'M2 3H598V169 Q592 190 562 189 Q550 212 518 207 Q499 231 468 224 Q443 250 412 242 Q391 269 354 261 Q323 277 300 302 Q277 277 246 261 Q209 269 188 242 Q157 250 132 224 Q101 231 82 207 Q50 212 38 189 Q8 190 2 169Z';
const art = '/envelope/lotus/';

function Flap({c}) {
  return <span className="flap">
    <span className="flap-surface">
      <span className="frontTitle">{c.name}<small>{c.pageTitle || c.title}</small></span>
    </span>
    <svg className="flap-art" viewBox="0 0 600 306" preserveAspectRatio="none">
      <defs>
        <clipPath id="flap-clip" clipPathUnits="objectBoundingBox">
          <path d={flap} transform="scale(.001666667 .003267974)"/>
        </clipPath>
        <linearGradient id="foil">
          <stop stopColor="#b47936"/><stop offset=".3" stopColor="#ffe3a2"/>
          <stop offset=".55" stopColor="#d99b45"/><stop offset=".8" stopColor="#ffe6ab"/>
          <stop offset="1" stopColor="#ad712e"/>
        </linearGradient>
      </defs>
      <path d={flap} fill="none" stroke="url(#foil)" strokeWidth="2.4" vectorEffect="non-scaling-stroke"/>
      <path d={flap} transform="translate(3 1) scale(.99 .984)" fill="none" stroke="#d9ae65" vectorEffect="non-scaling-stroke"/>
    </svg>
  </span>;
}

function Pocket({hint, lang}) {
  return <span className="pocket">
    <svg className="pocket-lip" viewBox="0 0 100 100" preserveAspectRatio="none">
      <path d="M0 29 50 48 100 29" fill="none" stroke="currentColor" strokeWidth="3" vectorEffect="non-scaling-stroke"/>
    </svg>
    <span className="pocket-inner"><i className="edge"/><i className="edge right"/></span>
    <span className="envelope-message">
      <span lang={lang}>{hint}</span>
      <svg viewBox="0 0 32 34" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M8 13a7 7 0 1 1 11 0M12 20V9a2 2 0 0 1 4 0v8c0-3 4-3 4 0v1c0-3 4-2 4 1 2-1 4 0 4 3l-2 9H14L5 20q-1-4 3-3l4 4Z"/>
      </svg>
    </span>
  </span>;
}

export default function EnvelopeIntro({c, copy, lang, onLanguage, onReady, pageReady, onOpen, onReveal, onHandover, onDone, opening}) {
  const [ready, setReady] = useState(false);
  const [requested, setRequested] = useState(false);
  const tapped = useRef(false);

  useEffect(() => {
    if (ready) return;
    let live = true;
    const files = ['wax.webp', 'peacock.webp', 'pendant.webp', 'lotus.webp', 'grain.png'];
    const images = files.map(file => {
      const image = new Image();
      image.src = art + file;
      return image.decode();
    });
    const show = () => {
      if (!live) return;
      live = false;
      setReady(true);
      onReady();
    };
    const timeout = setTimeout(show, 5000);
    Promise.allSettled([...images, document.fonts?.ready]).then(show);
    return () => { live = false; clearTimeout(timeout); };
  }, [ready, onReady]);

  useEffect(() => {
    if (!requested || opening) return;
    let live = true;
    const start = () => {
      if (!live) return;
      live = false;
      onHandover();
    };
    const timeout = setTimeout(start, 2500);
    pageReady().then(start, start);
    return () => { live = false; clearTimeout(timeout); };
  }, [requested, opening, pageReady, onHandover]);

  useEffect(() => {
    if (!opening) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const skip = () => { onReveal(); onDone(); };
    if (motion.matches) return skip();
    // The hero starts rising at 21% of its 3.15s animation.
    const music = setTimeout(onReveal, 660);
    const fallback = setTimeout(onDone, 4200);
    motion.addEventListener('change', skip);
    return () => {
      motion.removeEventListener('change', skip);
      clearTimeout(music);
      clearTimeout(fallback);
    };
  }, [opening, onReveal, onDone]);

  function open() {
    if (tapped.current) return;
    tapped.current = true;
    onOpen();
    setRequested(true);
  }

  const waiting = requested && !opening;
  return <div data-ready={ready} className={'cover ' + lang + (opening ? ' is-opening' : '')}>
    {!ready && <span className="seal-loading" role="status">{c.envelope.loading}</span>}
    {ready && !requested && <div className="envelope-language" role="group" aria-label={lang==='te'?'భాష':'Language'}>
      <button type="button" lang="te" aria-label="తెలుగు" aria-pressed={lang==='te'} onClick={()=>onLanguage('te')}>తె</button>
      <button type="button" lang="en" aria-label="English" aria-pressed={lang==='en'} onClick={()=>onLanguage('en')}>EN</button>
    </div>}
    <button type="button" className={'stationery' + (opening ? ' opening' : '')}
      aria-label={waiting ? c.envelope.loading : c.envelope.open} disabled={!ready || requested} onClick={open}
      onAnimationEnd={event => { if (event.animationName === 'lower-pocket') onDone(); }}>
      <span className="envelope-object" aria-hidden="true">
        <span className="back-paper"/>
        <Pocket lang={waiting ? lang : "en"} hint={waiting ? c.envelope.loading : copy.en.envelope.hint}/>
        <Flap c={c}/>
        <span className="wax"><img className="pendant" src={art + 'pendant.webp'} alt=""/><span>{copy.en.name[0]}</span></span>
      </span>
    </button>
  </div>;
}
