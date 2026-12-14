import React, {useId, useLayoutEffect, useRef} from 'react';
import {gsap} from 'gsap';
import {contours} from './vinayakaContours.js';

// Each phrase has a start, finish and overlap (seconds in the 4.5s score).
// Within a phrase, divide the available brush time by measured curve length.
// Brush entries: isolated region, brush diameter, centreline in source pixels.
const phrases = [
  [0, .25, 0, [
    ['finial', 28, 'M627 83 C616 106 587 144 618 159 C635 168 657 146 645 121 Q637 104 627 87'],
  ]],
  [.18, .42, .08, [
    ['crown', 18, 'M615 170 Q569 161 547 212'],
    ['crown', 18, 'M638 170 Q687 161 707 212'],
  ]],
  [.32, .84, .11, [
    ['crown', 19, 'M470 274 C532 188 714 172 779 269'],
    ['arch', 24, 'M459 333 C517 226 741 210 791 336'],
  ]],
  [.73, .85, 0, [['dot', 34, 'M628 282 V286']]],
  [.65, 1.28, .37, [
    ['earL', 37, 'M316 375 C361 410 380 345 433 351 C499 354 524 424 514 479'],
    ['earR', 37, 'M926 381 C886 407 865 347 817 353 C756 355 725 422 727 477'],
  ]],
  [1.04, 1.65, .29, [
    ['lobeL', 34, 'M354 405 C440 433 371 518 457 532 Q494 538 522 503'],
    ['lobeR', 34, 'M891 405 C817 434 862 510 787 536 Q751 550 723 516'],
  ]],
  [1.45, 1.76, .09, [
    ['browL', 23, 'M521 340 Q595 335 602 404'],
    ['browR', 23, 'M734 340 Q668 335 657 404'],
  ]],
  [1.64, 1.97, .1, [
    ['eyeL', 34, 'M528 369 C561 384 581 407 591 437'],
    ['eyeR', 34, 'M731 370 C701 385 678 408 669 437'],
  ]],
  [1.84, 2.1, 0, [['tilak', 24, 'M628 300 L628 355']]],
  [1.9, 2.36, 0, [['cheek', 25, 'M708 464 C710 557 594 548 611 642']]],
  [2.03, 2.25, 0, [['trunk', 17, 'M541 479 Q522 519 549 538']]],
  [2.08, 3, 0, [
    ['trunk', 42, 'M617 455 C546 542 525 613 554 667 C583 728 673 744 709 688 C731 653 715 605 680 608 C645 610 647 664 680 647'],
  ]],
  [2.75, 3.24, .06, [
    ['palm', 25, 'M435 648 C396 618 407 558 449 559 C477 559 484 586 474 612'],
    ['fingers', 22, 'M474 612 C515 580 507 674 436 648'],
  ]],
  [2.96, 3.49, 0, [['side', 29, 'M718 554 C797 587 794 667 724 727']]],
  [3.12, 4.1, .42, [
    ['seatL', 39, 'M523 723 C453 625 323 654 354 757 C373 819 474 852 552 812'],
    ['seatR', 42, 'M748 710 C839 618 947 669 888 782 C868 822 803 868 719 842 C656 821 613 845 615 895'],
  ]],
  [3.83, 4.5, .12, [
    ['fold', 21, 'M463 761 C513 745 602 759 587 831'],
    ['foot', 28, 'M767 764 C650 722 553 861 609 915'],
  ]],
];

function draw(paths, duration, delay, finish) {
  const timeline = gsap.timeline({paused: true, delay, onComplete: finish});
  let index = 0;
  for (const [start, end, overlap, brushes] of phrases) {
    const group = paths.slice(index, index + brushes.length);
    index += group.length;
    const lengths = group.map(path => path.getTotalLength());
    const secondsPerUnit = (end - start + overlap * (group.length - 1)) /
      lengths.reduce((sum, length) => sum + length, 0);
    let at = start;
    group.forEach((path, i) => {
      const time = secondsPerUnit * lengths[i];
      timeline.to(path, {attr: {'stroke-dashoffset': 0}, duration: time,
        ease: time < .22 ? 'power1.out' : 'sine.inOut'}, at);
      at += time - overlap;
    });
  }
  return timeline.duration(duration).play();
}

export default function VinayakaDrawIn({src = '/art/vinayaka-line.webp', className = '',
  duration = 4.5, delay = 0, trigger = true}) {
  const id = 'vinayaka-' + useId().replace(/:/g, '');
  const svg = useRef(null);
  const complete = useRef(false);

  useLayoutEffect(() => {
    const root = svg.current;
    if (complete.current) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let disposed = false;
    let timeline;
    function finish() {
      complete.current = true;
      timeline?.kill();
      root.removeAttribute('data-drawing');
    }
    if (motion.matches || duration <= 0) {
      finish();
      return;
    }
    root.setAttribute('data-drawing', '');
    motion.addEventListener('change', finish);
    if (trigger) {
      const image = new Image();
      image.src = src;
      image.decode().then(() => {
        if (disposed || complete.current) return;
        timeline = draw([...root.querySelectorAll('mask path')], duration, delay, finish);
      }).catch(() => { if (!disposed) finish(); });
    }
    return () => {
      disposed = true;
      motion.removeEventListener('change', finish);
      timeline?.kill();
    };
  }, [trigger, src, duration, delay]);

  return <svg ref={svg} className={'ganesh vinayaka ' + className} aria-hidden="true"
    viewBox="298 62 646 870" width="646" height="870">
    <defs>
      {Object.entries(contours).map(([name, d]) =>
        <clipPath key={name} id={id + name}><path d={d} clipRule="evenodd"/></clipPath>)}
      <clipPath id={id + 'finished'}>
        {Object.values(contours).map(d => <path key={d} d={d} clipRule="evenodd"/>)}
      </clipPath>
      <mask id={id} maskUnits="userSpaceOnUse" x="298" y="62" width="646" height="870"
        style={{maskType: 'alpha'}}>
        {phrases.flatMap(([, , , brushes]) => brushes).map(([name, width, d]) =>
          <path key={d} clipPath={`url(#${id + name})`} d={d} fill="none" stroke="white"
            strokeWidth={width} strokeLinecap="round" strokeLinejoin="round"
            pathLength="1" strokeDasharray="1 1.5" strokeDashoffset="1.01"/>)}
      </mask>
    </defs>
    {/* The image is the part of the 1254 px original that the outline can show (tools/bake_web_assets.py). */}
    <image href={src} x="298" y="62" width="646" height="870" clipPath={`url(#${id}finished)`}
      style={{'--draw-mask': `url(#${id})`}}/>
  </svg>;
}
