import {gsap} from 'gsap';

// Every time and ease of the opening, in seconds from the tap. Change a value here and the whole sequence follows;
// nothing else in the component hard-codes a time. Phases overlap on purpose (the flap starts to turn while the seal
// and tassel are still fading, the card rises as the flap finishes), which is what makes it read as one motion.
export const TIMING = {
  press: {at: 0, dur: .15},                         // the seal is pressed, the hint fades
  seal: {at: .15, dur: 1.2, ease: 'power2.in'},     // the seal and tassel fall together, gathering speed, as they fade
  tassel: {at: .15, dur: 1.2, ease: 'power2.in'},   // (the same start, length and distance: one falling piece)
  flap: {at: 1.3, dur: 1, ease: 'power2.inOut'},    // flap turns 180° on its top hinge, up and out of the screen
  card: {at: 2.2, dur: 1.1, ease: 'power3.out'},    // card slides up out of the pocket
  forward: {at: 3.1, dur: 1, ease: 'power3.inOut'}, // envelope dissolves, card opens out to fill the screen
  text: {at: 3.55, dur: .5, stagger: .12, ease: 'power2.out'}, // symbol, heading, names, date, details
  handover: {at: 5.05, dur: .9, ease: 'power2.inOut'}, // card fades softly into the page
};

export const IDLE = {
  tasselSwing: 2,       // degrees either side
  tasselPeriod: 4.2,    // seconds for a full swing
  breathe: 1,           // envelope scale at the top of a breath. 1 = still: the envelope fills the screen edge to edge,
                        // so any breathing would either crop it (above 1) or open a gap at the edges (below 1)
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

// Hold the timeline at this point until `ready()` settles, for at most `limit` seconds, so nothing is shown before it
// has loaded on a slow connection. Usually it has already settled and the timeline does not stop at all. When the
// timeline is not playing (it is being sought), this does nothing.
function hold(tl, ready, limit) {
  const promise = ready?.();
  if (!promise || tl.paused()) return;
  tl.pause();
  Promise.race([promise, new Promise(resolve => setTimeout(resolve, limit * 1000))]).then(() => tl.play());
}

// The master opening timeline. The envelope fills the screen throughout. `geo()` returns the current geometry (see
// EnvelopeIntro measure()); positions are read when each phase starts, so a resize before or during the opening still
// lands everything correctly. `parts` are DOM elements; `hooks.handover` fires when the card starts to become the page.
export function openingTimeline(parts, geo, hooks = {}, t = TIMING) {
  const {hint, seal, sealShadow, tassel, flap, flapDim, flapBackDim, flapShade, card, cardLines, fading, stage} = parts;
  const tl = gsap.timeline({paused: true, defaults: {overwrite: 'auto'}});

  // 1. Tap feedback: the seal is pressed and the hint fades.
  tl.to(hint, {opacity: 0, duration: .25, ease: 'power1.out'}, t.press.at)
    .to(seal, {scale: .95, duration: .1, ease: 'power2.out'}, t.press.at)
    .to(seal, {scale: 1, duration: .15, ease: 'power2.out'}, t.press.at + .1);

  // 2. The seal lets go of the flap and falls with its tassel, together, gathering speed like something dropped, and
  // fading as they fall; the seal's shadow lets go first. Nothing moves sideways. The fall is the tassel's length
  // plus half the seal's height, the same for both, so the tassel stays hanging from the seal. Distances follow their
  // own sizes, so the motion keeps its proportions on every screen.
  const fall = () => geo().tasselH + geo().sealH * .5;
  tl.to(seal, {y: fall, duration: t.seal.dur, ease: t.seal.ease}, t.seal.at)
    .to(seal, {opacity: 0, duration: t.seal.dur * .7, ease: 'power1.in'}, t.seal.at + t.seal.dur * .3)
    .to(sealShadow, {opacity: 0, duration: t.seal.dur * .3, ease: 'power1.out'}, t.seal.at)
    .to(tassel, {rotation: 0, duration: .3, ease: 'sine.out'}, t.press.at)
    .to(tassel, {y: fall, duration: t.tassel.dur, ease: t.tassel.ease}, t.tassel.at)
    .to(tassel, {opacity: 0, duration: t.tassel.dur * .7, ease: 'power1.in'}, t.tassel.at + t.tassel.dur * .3);

  // 3. The flap turns 180° on its top hinge, up and out over the top of the screen. Its front darkens as it tilts away
  // from the light, then the lined inside brightens; it casts a shadow on the pocket while it is raised. Past 90° the
  // flap drops behind the card in the stacking order, at the moment it is edge-on (nothing overlaps then).
  tl.fromTo(flap, {rotationX: 0}, {rotationX: 180, duration: t.flap.dur, ease: t.flap.ease}, t.flap.at)
    .to(flapDim, {opacity: .45, duration: t.flap.dur / 2, ease: 'power1.in'}, t.flap.at)
    .fromTo(flapBackDim, {opacity: .45}, {opacity: 0, duration: t.flap.dur / 2, ease: 'power1.out'}, t.flap.at + t.flap.dur / 2)
    .to(flapShade, {opacity: .6, duration: t.flap.dur * .4, ease: 'power1.out'}, t.flap.at)
    .to(flapShade, {opacity: 0, duration: t.flap.dur * .5, ease: 'power1.in'}, t.flap.at + t.flap.dur * .45)
    .set(flap, {zIndex: 2}, t.flap.at + t.flap.dur / 2);

  // 4. The card slides up out of the pocket (the pocket front masks it).
  tl.to(card, {y: () => geo().cardY - geo().lift, duration: t.card.dur, ease: t.card.ease}, t.card.at);

  // 5. The envelope dissolves as the card opens out to fill the screen, edge to edge. The card is lifted above the
  // pocket only once the pocket has gone, so the layering never pops. Then its lines appear in order.
  tl.to(fading, {opacity: 0, duration: t.forward.dur * .55, ease: 'power1.out'}, t.forward.at)
    .set(card, {zIndex: 8}, t.forward.at + t.forward.dur * .55)
    .to(card, {x: 0, y: 0, scale: 1, duration: t.forward.dur, ease: t.forward.ease}, t.forward.at)
    .call(() => hold(tl, hooks.cardReady, hooks.cardWait), null, t.text.at - .01)
    .fromTo(cardLines, {opacity: 0, y: 8}, {opacity: 1, y: 0, duration: t.text.dur, stagger: t.text.stagger, ease: t.text.ease}, t.text.at);

  // 6. Hand-over: the card's lines fade, the card swells very slightly about its centre and the whole layer fades,
  // uncovering the hero, whose own entrance starts at the same moment. It waits for the hero picture first.
  tl.call(() => hold(tl, hooks.pageReady, hooks.pageWait), null, t.handover.at - .01)
    .call(() => hooks.handover?.(), null, t.handover.at)
    .to(cardLines, {opacity: 0, duration: t.handover.dur * .4, ease: 'power1.out'}, t.handover.at)
    .to(card, {x: () => -geo().W * .02, y: () => -geo().H * .02, scale: 1.04, duration: t.handover.dur, ease: t.handover.ease}, t.handover.at)
    .to(stage, {opacity: 0, duration: t.handover.dur * .7, ease: 'power1.inOut', onStart: hooks.reveal}, t.handover.at + t.handover.dur * .3);
  return tl;
}

// Reduced motion: no travel, no turning. The envelope and its layer simply fade (about half a second) and the page,
// already in place underneath, shows through.
export function gentleTimeline(parts, hooks = {}) {
  const {stage} = parts;
  const tl = gsap.timeline({paused: true});
  return tl.call(() => hold(tl, hooks.pageReady, hooks.pageWait), null, 0)
    .call(() => hooks.handover?.(), null, .01)
    .to(stage, {opacity: 0, duration: .55, ease: 'power1.inOut', onStart: hooks.reveal}, .01);
}
