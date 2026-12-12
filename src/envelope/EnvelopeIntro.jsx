import React, {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {gsap} from 'gsap';
import {idleTimeline, openingTimeline, gentleTimeline} from './timeline.js';
import './envelope.css';

// Shared coordinate system. Everything is placed in units of the envelope's width W and height H (H = W × RATIO),
// measured from the envelope's top-left corner, so the layers line up at any size. The ratios come from the artwork
// (see README.md in this folder).
const RATIO = 913 / 1400;                       // pocket / back panel height ÷ width
const CARD = {x: .07, y: .14, w: .86, h: .8};   // card's resting place inside the envelope, in W and H
const CARD_RATIO = CARD.h * RATIO / CARD.w;     // card height ÷ width
const LAYERS = ['envelope-back', 'envelope-pocket', 'flap-front', 'flap-back', 'gold-cord', 'wax-seal', 'gold-tassel'];
const LOAD_TIMEOUT = 12000;

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function measure(stage) {
  const style = getComputedStyle(stage);
  const [top, right, bottom, left] = ['Top', 'Right', 'Bottom', 'Left'].map(side => parseFloat(style['padding' + side]) || 0);
  const vw = stage.clientWidth, vh = stage.clientHeight;
  const aw = vw - left - right, ah = vh - top - bottom;
  // The envelope takes at most half the usable height, so the opened flap above it and the hint below always fit.
  const W = Math.max(200, Math.min(aw * .9, 800, ah * .5 / RATIO));
  const H = W * RATIO;
  const envX = left + (aw - W) / 2;
  const envY = top + ah / 2 - H * .38;  // a little below centre, leaving room for the raised flap
  // The card is laid out at its reading size (so its text is sharp when it is read) and scaled down into the envelope.
  const readW = Math.min(aw * .92, 820, ah * .82 / CARD_RATIO);
  const readH = readW * CARD_RATIO;
  const coverScale = Math.max(vw / readW, vh / readH) * 1.06;
  return {
    W, H, envX, envY, readW, readH,
    cardX: W * CARD.x, cardY: H * CARD.y, cardScale: W * CARD.w / readW,
    readX: left + (aw - readW) / 2 - envX, readY: top + (ah - readH) / 2 - envY,
    coverScale, coverX: vw / 2 - envX - readW * coverScale / 2, coverY: vh / 2 - envY - readH * coverScale / 2,
  };
}

function load(src) {
  const image = new Image();
  image.decoding = 'async';
  image.src = src;
  return image.decode();
}

export default function EnvelopeIntro({c, copy, lang, onHandover, onDone}) {
  const stage = useRef(null);
  const geo = useRef(null);
  const timeline = useRef(null);
  const idle = useRef(null);
  const busy = useRef(false);
  const [state, setState] = useState('loading');   // loading → ready → opening → opened, or error
  const [size, setSize] = useState(null);           // '' for the full-size artwork, '-sm' for the half-size set
  const q = selector => stage.current.querySelector(selector);

  const layout = useCallback(() => {
    const el = stage.current;
    if (!el) return;
    const g = geo.current = measure(el);
    for (const [name, value] of Object.entries({W: g.W, H: g.H, 'env-x': g.envX, 'env-y': g.envY, 'read-w': g.readW, 'read-h': g.readH}))
      el.style.setProperty('--' + name, value.toFixed(2) + 'px');
    if (!busy.current) gsap.set(q('.env-card'), {x: g.cardX, y: g.cardY, scale: g.cardScale});
  }, []);

  // Measure first, pick the artwork size for this screen, then load and decode every layer (and the card's fonts)
  // before anything is shown, so the envelope never appears half-drawn.
  useLayoutEffect(() => {
    layout();
    const small = geo.current.W * (window.devicePixelRatio || 1) <= 720;
    const suffix = small ? '-sm' : '';
    setSize(suffix);
    let cancelled = false;
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Envelope artwork timed out')), LOAD_TIMEOUT));
    const fonts = document.fonts?.ready ?? Promise.resolve();
    Promise.race([Promise.all([...LAYERS.map(name => load(`/envelope/${name}${suffix}.webp`)), load('/art/vinayaka-brass.webp'), fonts]), timeout])
      .then(() => !cancelled && setState('ready'))
      .catch(error => { if (!cancelled) { console.warn(error); setState('error'); } });
    const onResize = () => layout();
    window.addEventListener('resize', onResize);
    return () => { cancelled = true; window.removeEventListener('resize', onResize); };
  }, [layout]);

  // Ready: fade the envelope in and start the idle motion. Everything GSAP creates here is reverted on unmount.
  useEffect(() => {
    if (state !== 'ready') return;
    const ctx = gsap.context(() => {
      gsap.fromTo(q('.env'), {opacity: 0, y: 10}, {opacity: 1, y: 0, duration: .7, ease: 'power2.out'});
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
    setState('opening');
    idle.current?.kill();
    // From the hand-over on, the fading layer lets taps and scrolling through to the page.
    const hooks = {handover: () => { stage.current.style.pointerEvents = 'none'; onHandover(); }};
    try {
      const tl = reduceMotion()
        ? gentleTimeline({stage: stage.current}, hooks)
        : openingTimeline({
            stage: stage.current, envelope: q('.env'), hint: q('.envelope-hint'),
            seal: q('.env-seal'), sealGroup: q('.seal-group'), sealShadow: q('.seal-shadow'), tassel: q('.env-tassel'),
            cordLeft: q('.cord-left'), cordRight: q('.cord-right'),
            flap: q('.env-flap'), flapDim: q('.flap-front .flap-dim'), flapBackDim: q('.flap-back .flap-dim'),
            flapShade: q('.flap-shade'), card: q('.env-card'), cardLines: stage.current.querySelectorAll('.card-line'),
            fading: stage.current.querySelectorAll('.env-fade'),
          }, () => geo.current, hooks);
      timeline.current = tl.eventCallback('onComplete', () => { setState('opened'); onDone(); }).play();
      if (import.meta.env.DEV) window.__envelopeTimeline = tl;  // lets the visual QA script seek exact moments
    } catch (error) {
      console.error(error);
      onHandover();
      onDone();
    }
  };

  const e = c.envelope;
  const hints = [copy[lang], copy[lang === 'te' ? 'en' : 'te']].map(item => item.envelope.hint);
  const when = [c.morning, c.time].filter(Boolean).join(' ');
  const art = name => size === null ? undefined : `/envelope/${name}${size}.webp`;

  return <div ref={stage} className={'envelope-intro ' + lang} data-state={state}
    role="dialog" aria-modal="true" aria-label={e.label} aria-busy={state === 'loading'}>
    <div className="envelope-light" aria-hidden="true"/>
    <div className="env" aria-hidden="true">
      <span className="env-shadow env-fade"/>
      <img className="env-back env-fade" src={art('envelope-back')} alt=""/>
      <div className="env-card">
        <div className="card-content">
          <div className="card-line card-symbol"><img src="/art/vinayaka-brass.webp" alt=""/><p>{c.invocation}</p></div>
          <p className="card-line card-heading">{c.pageTitle || c.title}</p>
          <p className="card-line card-name">{c.name}</p>
          <p className="card-line card-date">{c.day}, {c.date}</p>
          <p className="card-line card-support">{when} · {c.venue}</p>
        </div>
      </div>
      <img className="env-pocket env-fade" src={art('envelope-pocket')} alt=""/>
      <span className="flap-shade env-fade"/>
      <div className="env-flap" style={size === null ? undefined : {'--flap-front': `url(${art('flap-front')})`, '--flap-back': `url(${art('flap-back')})`}}>
        <div className="flap-face flap-front env-fade">
          <img src={art('flap-front')} alt=""/>
          <span className="flap-dim"/>
          <span className="flap-glint"><i/></span>
        </div>
        <div className="flap-face flap-back env-fade">
          <img src={art('flap-back')} alt=""/>
          <span className="flap-dim"/>
        </div>
      </div>
      <span className="cord cord-left" style={{'--cord': size === null ? 'none' : `url(${art('gold-cord')})`}}/>
      <span className="cord cord-right" style={{'--cord': size === null ? 'none' : `url(${art('gold-cord')})`}}/>
      <div className="seal-group">
        <img className="env-tassel" src={art('gold-tassel')} alt=""/>
        <span className="seal-shadow"/>
        <img className="env-seal" src={art('wax-seal')} alt=""/>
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
