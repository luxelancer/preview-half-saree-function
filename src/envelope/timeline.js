import {gsap} from 'gsap';

// Every time and ease of the opening, in seconds from the tap. Change a value here and the whole sequence follows;
// nothing else in the component hard-codes a time. Phases may overlap on purpose (the seal is still settling when
// the cord lets go, the card starts to rise while the flap finishes), which is what makes it read as one motion.
export const TIMING = {
  press: {at: 0, dur: .12},                        // envelope dips a touch, hint fades, seal is pressed
  pullback: {at: .12, dur: .85, ease: 'power2.inOut'}, // from full screen back to working size (and upright)
  seal: {at: .6, dur: .55, ease: 'power2.out'},    // seal lifts off the wax, turns a few degrees and moves aside
  sealAway: {at: 1.2, dur: .45},                   // seal and tassel fall away out of the frame of attention
  tassel: {at: .6, dur: 1.15},                     // tassel trails its moving attachment and settles
  cord: {at: .95, dur: .6, ease: 'power2.inOut'},  // freed cord ends draw back and droop
  flap: {at: 1.45, dur: 1, ease: 'power2.inOut'},  // flap turns 180° on its top hinge
  card: {at: 2.6, dur: 1.25, ease: 'power3.out'},  // card slides up out of the pocket
  forward: {at: 3.75, dur: .9, ease: 'power3.inOut'}, // envelope dissolves, card comes forward to reading size
  text: {at: 3.95, dur: .5, stagger: .12, ease: 'power2.out'}, // symbol, heading, names, date, details
  handover: {at: 5.45, dur: .9, ease: 'power2.inOut'}, // card fills the screen and gives way to the page
};

export const IDLE = {
  tasselSwing: 2,       // degrees either side
  tasselPeriod: 4.2,    // seconds for a full swing
  breathe: 1,           // envelope scale at the top of a breath. 1 = still: the sealed envelope fills the screen edge to
                        // edge, so any breathing would either crop it (above 1) or open a gap at the edges (below 1)
  breathePeriod: 7,
  glintEvery: 5.5,      // seconds between metallic glints
  hintPulse: 3.2,
};

// Gentle idle motion while the envelope waits to be opened. Returns a timeline you can kill.
export function idleTimeline(parts) {
  const {envelope, tassel, glint, hint} = parts;
  const tl = gsap.timeline();
  tl.fromTo(tassel, {rotation: -IDLE.tasselSwing}, {rotation: IDLE.tasselSwing, duration: IDLE.tasselPeriod / 2, ease: 'sine.inOut', repeat: -1, yoyo: true}, 0);
  if (IDLE.breathe !== 1) tl.to(envelope, {scale: IDLE.breathe, duration: IDLE.breathePeriod / 2, ease: 'sine.inOut', repeat: -1, yoyo: true}, 0);
  // The stripe is 40% of the flap wide: it starts just off the left edge and leaves past the right one.
  tl.fromTo(glint, {xPercent: -101}, {xPercent: 251, duration: 1.7, ease: 'power1.inOut', repeat: -1, repeatDelay: IDLE.glintEvery}, 1.2);
  tl.fromTo(hint, {opacity: .7}, {opacity: 1, duration: IDLE.hintPulse / 2, ease: 'sine.inOut', repeat: -1, yoyo: true, immediateRender: false}, .8);
  return tl;
}

// The master opening timeline. `geo()` returns the current geometry (see EnvelopeIntro measure()); positions are
// read when each phase starts, so a resize before or during the opening still lands everything correctly.
// `parts` are DOM elements; `hooks.handover` fires when the card starts to become the page.
export function openingTimeline(parts, geo, hooks = {}, t = TIMING) {
  const {envelope, hint, seal, sealGroup, sealShadow, tassel, cordLeft, cordRight, flap, flapDim, flapBackDim,
    flapShade, card, cardLines, fading, stage} = parts;
  const tl = gsap.timeline({paused: true, defaults: {overwrite: 'auto'}});

  // 1. Tap feedback, then the camera pulls back: the full-screen envelope eases down to its working size, with room
  // above it for the opened flap.
  tl.to(envelope, {scale: .985, duration: t.press.dur, ease: 'power2.out'}, t.press.at)
    .to(envelope, {x: () => geo().workX, y: () => geo().workY, scale: () => geo().workScale,
      duration: t.pullback.dur, ease: t.pullback.ease}, t.pullback.at)
    .to(hint, {opacity: 0, duration: .2, ease: 'power1.out'}, t.press.at)
    .to(seal, {scale: .95, duration: .1, ease: 'power2.out'}, t.press.at)
    .to(seal, {scale: 1, duration: .15, ease: 'power2.out'}, t.press.at + .1);

  // 2. The seal lifts toward the viewer (it grows and its shadow drops away), turns and slides aside.
  // Distances are in seal diameters, so the motion keeps its proportions on every envelope shape.
  tl.to(sealGroup, {x: () => geo().sealW * 1.05, y: () => -geo().sealW * .32, rotation: 6, duration: t.seal.dur, ease: t.seal.ease}, t.seal.at)
    .to(seal, {scale: 1.08, duration: t.seal.dur, ease: t.seal.ease}, t.seal.at)
    .to(sealShadow, {x: () => geo().sealW * .075, y: () => geo().sealW * .22, scale: 1.18, opacity: .35, duration: t.seal.dur, ease: t.seal.ease}, t.seal.at)
    .to(sealGroup, {opacity: 0, y: () => -geo().sealW * .12, duration: t.sealAway.dur, ease: 'power1.in'}, t.sealAway.at);

  // Tassel: hangs from the seal, so it lags behind the seal's sideways move and swings out of it, smaller each time.
  tl.to(tassel, {keyframes: [
    {rotation: -11, duration: .3, ease: 'power2.out'},
    {rotation: 6, duration: .32, ease: 'sine.inOut'},
    {rotation: -3, duration: .28, ease: 'sine.inOut'},
    {rotation: 0, duration: .25, ease: 'sine.out'},
  ]}, t.tassel.at);

  // 3. The cord, no longer held by the seal, loosens: the freed ends draw back toward the edges and droop as it falls away.
  for (const [strand, side] of [[cordLeft, -1], [cordRight, 1]]) {
    tl.to(strand, {scaleX: .8, y: () => geo().sealW * .18, rotation: -side * 10, duration: t.cord.dur, ease: t.cord.ease}, t.cord.at)
      .to(strand, {opacity: 0, duration: t.cord.dur * .6, ease: 'power1.in'}, t.cord.at + t.cord.dur * .4);
  }

  // 4. The flap turns 180° on its top hinge. Its front darkens as it tilts away from the light, then the lined inside
  // brightens as it comes to rest; it casts a shadow on the pocket while it is raised. Past 90° the flap lies above
  // the envelope, behind the card, so it drops in the stacking order at exactly that moment (nothing overlaps then).
  tl.fromTo(flap, {rotationX: 0}, {rotationX: 180, duration: t.flap.dur, ease: t.flap.ease}, t.flap.at)
    .to(flapDim, {opacity: .45, duration: t.flap.dur / 2, ease: 'power1.in'}, t.flap.at)
    .fromTo(flapBackDim, {opacity: .45}, {opacity: 0, duration: t.flap.dur / 2, ease: 'power1.out'}, t.flap.at + t.flap.dur / 2)
    .to(flapShade, {opacity: .6, duration: t.flap.dur * .4, ease: 'power1.out'}, t.flap.at)
    .to(flapShade, {opacity: 0, duration: t.flap.dur * .5, ease: 'power1.in'}, t.flap.at + t.flap.dur * .45)
    .set(flap, {zIndex: 2}, t.flap.at + t.flap.dur / 2);

  // 5. The card slides up out of the pocket (the pocket front masks it) and comes slightly toward the viewer.
  tl.to(card, {y: () => geo().cardY - geo().lift, scale: () => geo().cardScale * 1.03, duration: t.card.dur, ease: t.card.ease}, t.card.at);

  // 6. The envelope dissolves away as the card comes forward to reading size in the middle of the screen. The card
  // is lifted above the pocket only once the pocket has gone, so the layering never pops.
  tl.to(fading, {opacity: 0, duration: t.forward.dur * .5, ease: 'power1.out'}, t.forward.at)
    .set(card, {zIndex: 8}, t.forward.at + t.forward.dur * .5)
    .to(card, {x: () => geo().readX, y: () => geo().readY, scale: () => geo().readScale, duration: t.forward.dur, ease: t.forward.ease}, t.forward.at)
    .fromTo(cardLines, {opacity: 0, y: 8}, {opacity: 1, y: 0, duration: t.text.dur, stagger: t.text.stagger, ease: t.text.ease}, t.text.at);

  // 7. Hand-over: the card grows past the edges of the screen and the whole layer fades, uncovering the hero, whose
  // own entrance starts at the same moment.
  tl.call(() => hooks.handover?.(), null, t.handover.at)
    .to(card, {
      x: () => geo().coverX, y: () => geo().coverY, scale: () => geo().coverScale,
      duration: t.handover.dur, ease: t.handover.ease,
    }, t.handover.at)
    .to(cardLines, {opacity: 0, duration: t.handover.dur * .35, ease: 'power1.out'}, t.handover.at)
    .to(stage, {opacity: 0, duration: t.handover.dur * .6, ease: 'power1.inOut'}, t.handover.at + t.handover.dur * .4);
  return tl;
}

// Reduced motion: no travel, no turning. The envelope and its layer simply fade (about half a second) and the page,
// already in place underneath, shows through.
export function gentleTimeline(parts, hooks = {}) {
  const {stage} = parts;
  return gsap.timeline({paused: true})
    .call(() => hooks.handover?.(), null, 0)
    .to(stage, {opacity: 0, duration: .55, ease: 'power1.inOut'}, 0);
}
