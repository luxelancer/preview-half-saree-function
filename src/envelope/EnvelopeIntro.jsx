import React, {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {gsap} from 'gsap';
import {idleTimeline, openingTimeline, gentleTimeline} from './timeline.js';
import './envelope.css';
import {ART, FORMATS} from './formats.js';

// The envelope comes in eight shapes (src/envelope/formats.js, built from the registered envelope kit by
// tools/envelope_kit.py): wide L1-L4, phone P1-P2 and tablet T1-T2. The shape closest to the screen's proportions is
// used, so the sealed envelope fills the screen with only a sliver to spare. Each shape has its own artwork
// (inside back, front pocket, the flap's two faces) and its own measurements for the flap, seal, tassel and cord,
// all in that shape's envelope pixels.
const CARD_RATIO = .6066;   // the invitation card's height ÷ width
const LOAD_TIMEOUT = 12000;

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function pickFormat(width, height) {
  const screen = width / height;
  let best = FORMATS[0];
  for (const format of FORMATS)
    if (Math.abs(Math.log(format.width / format.height / screen)) < Math.abs(Math.log(best.width / best.height / screen))) best = format;
  return best;
}

// Two states share one layout. Sealed, the envelope is as large as the screen allows without cropping or stretching:
// it touches the screen edges along one axis and is centred along the other. The layers are laid out at that size,
// so the sealed envelope is drawn at full resolution. On the tap it pulls back (a GSAP scale, so it only ever shrinks)
// to a working size with room above it for the opened flap and the card. Card positions are in the envelope's own
// coordinates, converted from screen positions through the working transform.
function measure(stage, format) {
  const style = getComputedStyle(stage);
  const [top, right, bottom, left] = ['Top', 'Right', 'Bottom', 'Left'].map(side => parseFloat(style['padding' + side]) || 0);
  const vw = stage.clientWidth, vh = stage.clientHeight;
  const aw = vw - left - right, ah = vh - top - bottom;
  const ratio = format.height / format.width;

  const W = Math.min(vw, vh / ratio);
  const H = W * ratio;
  const k = W / format.width;   // screen px per envelope px
  const flapH = format.flapHeight * k;
  // The kit's seal diameter includes its wavy rim's padding: the visible wax is 0.96 of it (fitted to the previews).
  const sealW = format.sealDiameter * .96 * k;
  const tasselH = format.tasselLength * k;

  // Working size: the opened flap stands above the envelope, so the envelope and its flap together take at most
  // 86% of the usable height, centred, inside the safe areas.
  const workW = Math.max(150, Math.min(aw * .9, 860, ah * .86 / (ratio + format.flapHeight / format.width)));
  const scale = workW / W;
  const workTotal = workW * ratio + format.flapHeight / format.width * workW;
  const centre = {x: vw / 2, y: vh / 2};
  const work = {x: left + aw / 2, y: top + (ah - workTotal) / 2 + format.flapHeight / format.width * workW + workW * ratio / 2};
  const local = (x, y) => ({x: W / 2 + (x - work.x) / scale, y: H / 2 + (y - work.y) / scale});

  // The card rests inside the pocket, hidden by the pocket front and the closed flap, and slides up out of it. It is
  // laid out at its reading size (so its text is sharp when it is read) and scaled down into the pocket.
  const cardW = Math.min(W * .86, H * .8 / CARD_RATIO);
  const cardH = cardW * CARD_RATIO;
  const readW = Math.min(aw * .92, 820, ah * .82 / CARD_RATIO);
  const readH = readW * CARD_RATIO;
  const coverScale = Math.max(vw / readW, vh / readH) * 1.06;
  const read = local(left + (aw - readW) / 2, top + (ah - readH) / 2);
  const cover = local(vw / 2 - readW * coverScale / 2, vh / 2 - readH * coverScale / 2);

  // The hint goes in the space below the envelope when there is room for it, otherwise it floats over the lower edge.
  const gap = (vh - H) / 2;
  return {
    W, H, envX: (vw - W) / 2, envY: gap, readW, readH, flapH, sealW, sealH: sealW * ART.seal[1] / ART.seal[0],
    sealX: format.seal[0] * k, sealY: format.seal[1] * k,
    tasselW: tasselH * ART.tassel[0] / ART.tassel[1], tasselH, tasselDrop: (format.tasselTop - format.seal[1]) * k,
    cordH: format.cord * k,
    hitX: (vw - W) / 2, hitY: gap, hitW: W, hitH: H,
    hintBelow: gap - bottom >= 64, hintY: vh - gap / 2 - bottom / 2,
    workScale: scale, workX: work.x - centre.x, workY: work.y - centre.y,
    cardX: (W - cardW) / 2, cardY: flapH * .3, cardScale: cardW / readW, lift: cardH * .55,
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
    const vars = {W: g.W, H: g.H, 'env-x': g.envX, 'env-y': g.envY, 'read-w': g.readW, 'read-h': g.readH,
      'flap-h': g.flapH, 'seal-x': g.sealX, 'seal-y': g.sealY, 'seal-w': g.sealW, 'seal-h': g.sealH,
      'tassel-w': g.tasselW, 'tassel-h': g.tasselH, 'tassel-drop': g.tasselDrop, 'cord-h': g.cordH,
      'hit-x': g.hitX, 'hit-y': g.hitY, 'hit-w': g.hitW, 'hit-h': g.hitH, 'hint-y': g.hintY};
    for (const [name, value] of Object.entries(vars)) el.style.setProperty('--' + name, value.toFixed(2) + 'px');
    el.dataset.hint = g.hintBelow ? 'below' : 'over';
    gsap.set(q('.env'), {x: 0, y: 0, scale: 1, transformOrigin: '50% 50%'});
    gsap.set(q('.env-card'), {x: g.cardX, y: g.cardY, scale: g.cardScale});
  }, []);

  useLayoutEffect(() => {
    layout();
    const onResize = () => layout();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [layout]);

  // For the shape in use, pick the artwork size for this screen, then load and decode every layer (and the card's
  // fonts) before anything is shown, so the envelope never appears half-drawn. Turning a phone or resizing a window
  // to another shape loads that shape's artwork the same way.
  useEffect(() => {
    if (!format) return;
    const suffix = geo.current.W * (window.devicePixelRatio || 1) <= format.width * .55 ? '-sm' : '';
    setSize(suffix);
    setState('loading');
    let cancelled = false;
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Envelope artwork timed out')), LOAD_TIMEOUT));
    const fonts = document.fonts?.ready ?? Promise.resolve();
    const files = [...['back', 'pocket', 'flap', 'flap-in'].map(layer => `/envelope/${format.id}-${layer}${suffix}.webp`),
      '/envelope/seal.webp', '/envelope/tassel.webp', '/envelope/cord.webp', '/art/vinayaka-brass.webp'];
    Promise.race([Promise.all([...files.map(load), fonts]), timeout])
      .then(() => !cancelled && setState('ready'))
      .catch(error => { if (!cancelled) { console.warn(error); setState('error'); } });
    return () => { cancelled = true; };
  }, [format]);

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
  const art = layer => format && size !== null ? `/envelope/${format.id}-${layer}${size}.webp` : undefined;

  return <div ref={stage} className={'envelope-intro ' + lang} data-state={state} data-shape={format?.id}
    role="dialog" aria-modal="true" aria-label={e.label} aria-busy={state === 'loading'}>
    <div className="envelope-light" aria-hidden="true"/>
    <div className="env" aria-hidden="true">
      <span className="env-shadow env-fade"/>
      <img className="env-back env-fade" src={art('back')} alt=""/>
      <div className="env-card">
        <div className="card-content">
          <div className="card-line card-symbol"><img src="/art/vinayaka-brass.webp" alt=""/><p>{c.invocation}</p></div>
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
      <span className="cord cord-left"/>
      <span className="cord cord-right"/>
      <div className="seal-group">
        <img className="env-tassel" src="/envelope/tassel.webp" alt=""/>
        <span className="seal-shadow"/>
        <img className="env-seal" src="/envelope/seal.webp" alt=""/>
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
