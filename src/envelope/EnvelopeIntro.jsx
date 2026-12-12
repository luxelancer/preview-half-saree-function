import React, {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {gsap} from 'gsap';
import {idleTimeline, openingTimeline, gentleTimeline} from './timeline.js';
import './envelope.css';
import {ART, FORMATS} from './formats.js';

// The envelope comes in eight shapes (src/envelope/formats.js, built from the registered envelope kit by
// tools/envelope_kit.py): wide L1-L4, phone P1-P2 and tablet T1-T2. The shape closest to the screen's proportions is
// used. Each shape has its own artwork (inside back, front pocket, the flap's two faces) and its own measurements for
// the flap, seal and tassel, all in that shape's envelope pixels.
const LOAD_TIMEOUT = 20000;     // past this the envelope gives way and the invitation shows on its own
const FONT_WAIT = 2500;         // the sealed envelope waits this long at most for the hint's fonts
const CARD_WAIT = 6;            // seconds the card's text waits at most for its fonts and emblem
const PAGE_WAIT = 20;           // seconds the hand-over waits at most for the hero's pictures (the guest reads the card meanwhile)

// Slow connections (and Data Saver) get the half-size artwork, so the envelope appears quickly anyway: a 2G or 3G
// connection, or an estimated bandwidth under 2.5 Mb/s. navigator.connection is only reported by Chromium browsers;
// elsewhere the screen size alone decides.
const slowConnection = () => {
  const connection = navigator.connection;
  if (!connection) return false;
  return connection.saveData || /(^|-)(2g|3g)$/.test(connection.effectiveType || '') ||
    (connection.downlink > 0 && connection.downlink < 2.5);
};
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const CARD_EMBLEM = '/envelope/vinayaka.webp';
const CARD_IN_POCKET = .8;   // the card's size inside the envelope, as a share of the screen

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function pickFormat(width, height) {
  const screen = width / height;
  let best = FORMATS[0];
  for (const format of FORMATS)
    if (Math.abs(Math.log(format.width / format.height / screen)) < Math.abs(Math.log(best.width / best.height / screen))) best = format;
  return best;
}

// The envelope covers the whole screen, edge to edge, with no space around it, and stays that way while it opens.
// The closest shape is stretched the last little way to the screen's exact proportions (usually under 10%), so its
// own edges, rounded corners and gold border line sit exactly at the screen's edges. The seal and tassel are sized
// by the average of the two scales, so they stay round and in proportion; their positions follow each axis.
// The invitation card is laid out at the screen's size, so it can open to fill the screen, and starts scaled down
// inside the pocket, hidden behind the pocket front and the closed flap.
function measure(stage, format) {
  const W = stage.clientWidth, H = stage.clientHeight;
  const kx = W / format.width, ky = H / format.height, k = Math.sqrt(kx * ky);
  const sealX = format.seal[0] * kx, sealY = format.seal[1] * ky;
  // The seal: the kit's size (its visible wax is 0.96 of the kit's diameter, which includes the rim's padding),
  // but never so large that it covers the small lotus above the flap's tip: its top stays 10% of the gap short of it.
  // That keeps it in proportion on wide screens, where the kit's seal would be a third of the screen's height.
  const kitSeal = format.sealDiameter * .96 * k;
  const roomSeal = 2 * format.sealRoom * ky * .9 * ART.seal[0] / ART.seal[1];
  const sealW = Math.min(kitSeal, roomSeal);
  const t = sealW / kitSeal;   // the seal's share of its kit size; the tassel follows it
  // The tassel hangs from the seal as in the kit, scaled with it, and ends clear of the next gold on the pocket below
  // (a motif, the corner flowers or the border) and of the "tap to open" pill at the bottom of the screen.
  const tasselTop = sealY + (format.tasselTop - format.seal[1]) * ky * t;
  const nextGold = (format.tasselTop + format.tasselRoom) * ky - H * .015;
  const tasselH = Math.min(format.tasselLength * k * t, nextGold - tasselTop, H - 88 - tasselTop);
  return {
    W, H, flapH: format.flapHeight * ky, sealW, sealH: sealW * ART.seal[1] / ART.seal[0], sealX, sealY,
    tasselW: tasselH * ART.tassel[0] / ART.tassel[1], tasselH, tasselDrop: tasselTop - sealY,
    // The card waits in the pocket at 80% size, hidden by the pocket and the closed flap, and rises until its top is
    // 4% below the top of the screen (never past it), before opening out to fill the screen.
    cardScale: CARD_IN_POCKET, cardX: W * (1 - CARD_IN_POCKET) / 2, cardY: H * .19, lift: H * .15,
  };
}

function load(src) {
  const image = new Image();
  image.decoding = 'async';
  image.src = src;
  return image.decode();
}

export default function EnvelopeIntro({c, copy, lang, onReady, pageReady, onOpen, onReveal, onHandover, onDone}) {
  const stage = useRef(null);
  const geo = useRef(null);
  const timeline = useRef(null);
  const idle = useRef(null);
  const busy = useRef(false);
  const cardReady = useRef(null);   // fonts and emblem for the card's text, started once the envelope is ready
  const shape = useRef(null);
  const [state, setState] = useState('loading');   // loading → ready → opening → opened, or error
  const [format, setFormat] = useState(null);      // the envelope shape in use (see pickFormat)
  const [size, setSize] = useState(null);           // '' for the full-size artwork, '-sm' for the half-size set
  const q = selector => stage.current.querySelector(selector);

  const layout = useCallback(() => {
    const el = stage.current;
    if (!el || busy.current) return;  // once opening, the timeline owns every position
    const picked = pickFormat(el.clientWidth, el.clientHeight);
    if (shape.current?.id !== picked.id) { shape.current = picked; setFormat(picked); }
    const g = geo.current = measure(el, shape.current);
    const vars = {W: g.W, H: g.H, 'flap-h': g.flapH, 'seal-x': g.sealX, 'seal-y': g.sealY, 'seal-w': g.sealW,
      'seal-h': g.sealH, 'tassel-w': g.tasselW, 'tassel-h': g.tasselH, 'tassel-drop': g.tasselDrop};
    for (const [name, value] of Object.entries(vars)) el.style.setProperty('--' + name, value.toFixed(2) + 'px');
    gsap.set(q('.env-card'), {x: g.cardX, y: g.cardY, scale: g.cardScale});
  }, []);

  useLayoutEffect(() => {
    layout();
    const onResize = () => layout();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [layout]);

  // For the shape in use, pick the artwork size for this screen and connection, then load and decode every layer
  // before anything is shown, so the envelope never appears half-drawn. Nothing else downloads meanwhile: the page
  // behind mounts only once this is done (onReady). The hint's fonts get a short wait so its text does not change
  // face; the card's fonts and emblem load next, while the guest looks at the sealed envelope. Turning a phone or
  // resizing a window to another shape loads that shape's artwork the same way.
  useEffect(() => {
    if (!format) return;
    const small = slowConnection() || geo.current.W * (window.devicePixelRatio || 1) <= format.width * .55;
    const suffix = small ? '-sm' : '';
    setSize(suffix);
    setState('loading');
    let cancelled = false;
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Envelope artwork timed out')), LOAD_TIMEOUT));
    const fonts = Promise.race([document.fonts?.ready, delay(FONT_WAIT)]);
    const files = [...['back', 'pocket', 'flap', 'flap-in'].map(layer => `/envelope/${format.id}-${layer}${suffix}.webp`),
      `/envelope/seal${suffix}.webp`, `/envelope/tassel${suffix}.webp`];
    Promise.race([Promise.all([...files.map(load), fonts]), timeout])
      .then(() => {
        if (cancelled) return;
        cardReady.current ??= Promise.all([load(CARD_EMBLEM), document.fonts?.ready]).catch(() => {});
        setState('ready');
      })
      .catch(error => { if (!cancelled) { console.warn(error); setState('error'); } })
      .finally(() => { if (!cancelled) onReady?.(); });
    return () => { cancelled = true; };
  }, [format, onReady]);

  // Ready: fade the envelope in and start the idle motion. Everything GSAP creates here is reverted on unmount.
  useEffect(() => {
    if (state !== 'ready') return;
    const ctx = gsap.context(() => {
      gsap.fromTo(q('.env'), {opacity: 0}, {opacity: 1, duration: .7, ease: 'power2.out'});
      gsap.fromTo(q('.envelope-hint'), {opacity: 0}, {opacity: .7, duration: .7, delay: .1});
      if (!reduceMotion()) idle.current = idleTimeline({
        envelope: q('.env'), tassel: q('.env-tassel'), glint: q('.flap-glint i'), hint: q('.envelope-hint'),
      });
    }, stage);
    return () => { idle.current = null; ctx.revert(); };
  }, [state]);

  // Error: never block the invitation. Fade this layer away and hand over at once.
  useEffect(() => {
    if (state !== 'error') return;
    onHandover();
    const tween = gsap.to(stage.current, {opacity: 0, duration: .4, onComplete: onDone});
    return () => tween.kill();
  }, [state, onHandover, onDone]);

  useEffect(() => () => timeline.current?.kill(), []);

  const open = () => {
    if (busy.current || state !== 'ready') return;  // one opening only, however many taps arrive
    busy.current = true;
    onOpen();
    setState('opening');
    idle.current?.kill();
    // From the hand-over on, the fading layer lets taps and scrolling through to the page.
    const hooks = {reveal: onReveal, handover: () => { stage.current.style.pointerEvents = 'none'; onHandover(); },
      cardReady: () => cardReady.current, cardWait: CARD_WAIT, pageReady, pageWait: PAGE_WAIT};
    try {
      const tl = reduceMotion()
        ? gentleTimeline({stage: stage.current}, hooks)
        : openingTimeline({
            stage: stage.current, hint: q('.envelope-hint'),
            seal: q('.env-seal'), sealShadow: q('.seal-shadow'), tassel: q('.env-tassel'),
            flap: q('.env-flap'), flapDim: q('.flap-front .flap-dim'), flapBackDim: q('.flap-back .flap-dim'),
            flapShade: q('.flap-shade'), card: q('.env-card'), cardLines: stage.current.querySelectorAll('.card-line'),
            fading: stage.current.querySelectorAll('.env-fade'),
          }, () => geo.current, hooks);
      timeline.current = tl.eventCallback('onComplete', () => { setState('opened'); onDone(); }).play();
      if (import.meta.env.DEV) window.__envelopeTimeline = tl;  // lets the visual QA script seek exact moments
    } catch (error) {
      console.error(error);
      onHandover();
      onReveal();
      onDone();
    }
  };

  const e = c.envelope;
  const hints = [copy[lang], copy[lang === 'te' ? 'en' : 'te']].map(item => item.envelope.hint);
  const when = [c.morning, c.time].filter(Boolean).join(' ');
  const art = layer => format && size !== null ? `/envelope/${format.id}-${layer}${size}.webp` : undefined;

  return <div ref={stage} className={'envelope-intro ' + lang} data-state={state} data-shape={format?.id}
    role="dialog" aria-modal="true" aria-label={e.label} aria-busy={state === 'loading'}>
    <div className="envelope-light" aria-hidden="true"/>
    <div className="env" aria-hidden="true">
      <img className="env-back env-fade" src={art('back')} alt=""/>
      <div className="env-card">
        <div className="card-content">
          <div className="card-line card-symbol"><img src={state === 'loading' ? undefined : CARD_EMBLEM} alt="" width="258" height="348"/><p>{c.invocation}</p></div>
          <p className="card-line card-heading">{c.pageTitle || c.title}</p>
          <p className="card-line card-name">{c.name}</p>
          <p className="card-line card-date">{c.day}, {c.date}</p>
          <p className="card-line card-support">{when} · {c.venue}</p>
        </div>
      </div>
      <img className="env-pocket env-fade" src={art('pocket')} alt=""/>
      <span className="flap-shade env-fade"/>
      <div className="env-flap" style={art('flap') && {'--flap-front': `url(${art('flap')})`, '--flap-back': `url(${art('flap-in')})`}}>
        <div className="flap-face flap-front env-fade">
          <img src={art('flap')} alt=""/>
          <span className="flap-dim"/>
          <span className="flap-glint"><i/></span>
        </div>
        <div className="flap-face flap-back env-fade">
          <img src={art('flap-in')} alt=""/>
          <span className="flap-dim"/>
        </div>
      </div>
      <div className="seal-group">
        <img className="env-tassel" src={size === null ? undefined : `/envelope/tassel${size}.webp`} alt=""/>
        <span className="seal-shadow"/>
        <img className="env-seal" src={size === null ? undefined : `/envelope/seal${size}.webp`} alt=""/>
      </div>
    </div>
    <button type="button" className="envelope-open" onClick={open} disabled={state !== 'ready'}>
      <span className="visually-hidden">{e.open}</span>
    </button>
    <p className="envelope-hint" aria-hidden="true">
      <span lang={lang}>{hints[0]}</span>
      <span lang={lang === 'te' ? 'en' : 'te'}>{hints[1]}</span>
    </p>
    {state === 'loading' && <p className="envelope-loading" role="status">{e.loading}</p>}
  </div>;
}
