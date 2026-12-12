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
// On tall screens a landscape envelope would fill less than a third of the screen, so the sealed envelope is shown
// turned on its side (top edge to the right) and turns upright as the opening starts. Set false to keep it upright.
const TURN_ON_TALL_SCREENS = true;

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Two states share one layout. Sealed, the envelope is as large as the screen allows without cropping or stretching:
// it touches the screen edges along one axis and is centred along the other. The layers are laid out at that size,
// so the sealed envelope is drawn at full resolution. On the tap it pulls back (a GSAP scale, so it only ever shrinks)
// to a working size with room above it for the opened flap and the card. Card positions are in the envelope's own
// coordinates, converted from screen positions through the working transform.
function measure(stage) {
  const style = getComputedStyle(stage);
  const [top, right, bottom, left] = ['Top', 'Right', 'Bottom', 'Left'].map(side => parseFloat(style['padding' + side]) || 0);
  const vw = stage.clientWidth, vh = stage.clientHeight;
  const aw = vw - left - right, ah = vh - top - bottom;

  const upright = Math.min(vw, vh / RATIO), sideways = Math.min(vh, vw / RATIO);
  const turned = TURN_ON_TALL_SCREENS && sideways > upright * 1.08;
  const W = turned ? sideways : upright;
  const H = W * RATIO;
  const shownW = turned ? H : W, shownH = turned ? W : H;  // the sealed envelope's size on screen

  // Working size: at most half the usable height, a little below centre, inside the safe areas.
  const workW = Math.max(160, Math.min(aw * .9, 800, ah * .5 / RATIO));
  const scale = workW / W;
  const centre = {x: vw / 2, y: vh / 2};
  const work = {x: left + aw / 2, y: top + ah / 2 + workW * RATIO * .12};
  const local = (x, y) => ({x: W / 2 + (x - work.x) / scale, y: H / 2 + (y - work.y) / scale});

  // The card is laid out at its reading size (so its text is sharp when it is read) and scaled down into the pocket.
  const readW = Math.min(aw * .92, 820, ah * .82 / CARD_RATIO);
  const readH = readW * CARD_RATIO;
  const coverScale = Math.max(vw / readW, vh / readH) * 1.06;
  const read = local(left + (aw - readW) / 2, top + (ah - readH) / 2);
  const cover = local(vw / 2 - readW * coverScale / 2, vh / 2 - readH * coverScale / 2);

  // The hint goes in the space below the envelope when there is room for it, otherwise it floats over the lower edge.
  const gap = (vh - shownH) / 2;
  return {
    W, H, turned, envX: (vw - W) / 2, envY: (vh - H) / 2, readW, readH,
    hitX: (vw - shownW) / 2, hitY: gap, hitW: shownW, hitH: shownH,
    hintBelow: gap - bottom >= 64, hintY: vh - gap / 2 - bottom / 2,
    workScale: scale, workX: work.x - centre.x, workY: work.y - centre.y,
    cardX: W * CARD.x, cardY: H * CARD.y, cardScale: W * CARD.w / readW,
    readX: read.x, readY: read.y, readScale: 1 / scale,
    coverX: cover.x, coverY: cover.y, coverScale: coverScale / scale,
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
    if (busy.current) return;  // once opening, the timeline owns every position
    const g = geo.current = measure(el);
    const vars = {W: g.W, H: g.H, 'env-x': g.envX, 'env-y': g.envY, 'read-w': g.readW, 'read-h': g.readH,
      'hit-x': g.hitX, 'hit-y': g.hitY, 'hit-w': g.hitW, 'hit-h': g.hitH, 'hint-y': g.hintY};
    for (const [name, value] of Object.entries(vars)) el.style.setProperty('--' + name, value.toFixed(2) + 'px');
    el.dataset.hint = g.hintBelow ? 'below' : 'over';
    // Sealed: full size, centred, turned on its side on tall screens. The tassel turns the other way so it still hangs down.
    gsap.set(q('.env'), {x: 0, y: 0, scale: 1, rotation: g.turned ? 90 : 0, transformOrigin: '50% 50%'});
    gsap.set(q('.tassel-hang'), {rotation: g.turned ? -90 : 0});
    gsap.set(q('.env-card'), {x: g.cardX, y: g.cardY, scale: g.cardScale});
  }, []);

  // Measure first, pick the artwork size for this screen, then load and decode every layer (and the card's fonts)
  // before anything is shown, so the envelope never appears half-drawn.
  useLayoutEffect(() => {
    layout();
    const small = geo.current.W * (window.devicePixelRatio || 1) <= 720;  // the sealed (largest) size decides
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
      gsap.fromTo(q('.env'), {opacity: 0, scale: .985}, {opacity: 1, scale: 1, duration: .7, ease: 'power2.out'});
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
            tasselHang: q('.tassel-hang'),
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
        <span className="tassel-hang"><img className="env-tassel" src={art('gold-tassel')} alt=""/></span>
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
