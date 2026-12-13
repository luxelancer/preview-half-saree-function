import SilkRise from './SilkRise.jsx';
import React, {useEffect, useId, useLayoutEffect, useRef, useState} from 'react';
import {ChevronLeft, ChevronRight, X} from 'lucide-react';

const compositionSize = 4;
const mosaicSizes = [
  '(min-width: 1152px) 560px, (max-width: 670px) 67vw, 50vw',
  '(min-width: 1152px) 720px, 65vw',
  '(min-width: 1152px) 355px, 32vw',
  '(min-width: 1152px) 355px, 32vw',
];
const portraitSizes = '(max-width: 670px) 50vw, (min-width: 1152px) 367px, 33vw';

// Motion values match the Royal Traditional gallery.
const easeOut = 'cubic-bezier(.22, 1, .36, 1)';
const drift = 6; // percent of the image height an image travels as it crosses the screen
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const motionAllowed = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function GalleryMosaic({photos, copy, lang, sectionRef, onOpen}) {
  const headingId = useId();
  const featured = photos.slice(0, compositionSize);
  const portraits = photos.slice(compositionSize);

  function renderTile(photo, index) {
    // The frame is what wipes open; the tile around it stays unclipped so the browser can tell when it is on screen.
    const image = <span className="gallery-frame">
      <img src={photo.preview || photo.src} alt={photo.alt[lang]} width={photo.width} height={photo.height}
        srcSet={photo.preview && `${photo.preview} 640w, ${photo.src} ${photo.width}w`}
        sizes={mosaicSizes[index] || portraitSizes} loading="lazy" decoding="sync" draggable={false}
        style={{objectPosition: photo.position}}/>
    </span>;
    if (!onOpen) return <a key={photo.src} className="gallery-tile" href={photo.src}>{image}</a>;
    return <button key={photo.src} type="button" className="gallery-tile" aria-haspopup="dialog"
      onClick={event => onOpen(index, event.currentTarget)}>{image}</button>;
  }

  return <section ref={sectionRef} className="editorial-gallery" lang={lang} aria-labelledby={headingId}>
    <div className="gallery-feature">
      <SilkRise as="header" className="gallery-header">
        <span className="gallery-ornament" aria-hidden="true">✧</span>
        <h2 data-silk="heading" id={headingId}>{copy.title}</h2>
        <p data-silk="paragraph" className="gallery-subtitle">{copy.subtitle}</p>
      </SilkRise>
      <div className="gallery-mosaic">{featured.map(renderTile)}</div>
    </div>
    {portraits.length > 0 && <div className="gallery-portraits">
      {portraits.map((photo, index) => renderTile(photo, index + compositionSize))}
    </div>}
  </section>;
}

// Wipes each tile open as it scrolls in, replays once it is well off screen, and lets each photo drift in its frame.
function useTileMotion(sectionRef) {
  useLayoutEffect(() => {
    const section = sectionRef.current;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!section || !('IntersectionObserver' in window)) return;
    let stopMotion = null;

    function startMotion() {
      const tiles = [...section.querySelectorAll('.gallery-tile')];
      const nearby = new Set();
      let frame = 0;

      const update = () => {
        frame = 0;
        const half = window.innerHeight / 2;
        const measured = [...nearby].map(tile => [tile.querySelector('img'), tile.getBoundingClientRect()]);
        for (const [image, box] of measured) {
          const progress = clamp((box.top + box.height / 2 - half) / (half + box.height / 2), -1, 1);
          image.style.translate = `0 ${(-progress * drift).toFixed(2)}%`;
        }
      };
      const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };

      const reveal = new IntersectionObserver(entries => entries.forEach(({target, isIntersecting}) => {
        if (isIntersecting) target.dataset.in = '';
      }), {threshold: .18, rootMargin: '0px 0px -6% 0px'});
      const reset = new IntersectionObserver(entries => entries.forEach(({target, isIntersecting}) => {
        if (!isIntersecting) delete target.dataset.in;
      }), {threshold: 0, rootMargin: '14% 0px 14% 0px'});
      const near = new IntersectionObserver(entries => {
        entries.forEach(({target, isIntersecting}) => isIntersecting ? nearby.add(target) : nearby.delete(target));
        schedule();
      }, {rootMargin: '12% 0px'});

      section.dataset.motion = '';
      tiles.forEach(tile => { reveal.observe(tile); reset.observe(tile); near.observe(tile); });
      window.addEventListener('scroll', schedule, {passive: true});
      window.addEventListener('resize', schedule, {passive: true});

      return () => {
        [reveal, reset, near].forEach(observer => observer.disconnect());
        window.removeEventListener('scroll', schedule);
        window.removeEventListener('resize', schedule);
        cancelAnimationFrame(frame);
        delete section.dataset.motion;
        tiles.forEach(tile => {
          delete tile.dataset.in;
          const image = tile.querySelector('img');
          if (image) image.style.translate = '';
        });
      };
    }

    const sync = () => {
      if (reducedMotion.matches) {
        stopMotion?.();
        stopMotion = null;
      } else if (!stopMotion) {
        stopMotion = startMotion();
      }
    };
    sync();
    reducedMotion.addEventListener('change', sync);
    return () => {
      reducedMotion.removeEventListener('change', sync);
      stopMotion?.();
    };
  }, [sectionRef]);
}

export default function EditorialGallery({photos, copy, lang}) {
  const section = useRef(null);
  const dialog = useRef(null);
  const stage = useRef(null);
  const closeButton = useRef(null);
  const opener = useRef(null);
  const busy = useRef(false);
  const closing = useRef(false);
  const incoming = useRef(0);
  const drag = useRef(null);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [displayed, setDisplayed] = useState(null);

  useTileMotion(section);

  useEffect(() => {
    if (selectedIndex === null) return;
    let active = true;
    const requested = new Image();
    const photo = photos[selectedIndex];
    requested.src = photo.src;
    const showPhoto = src => {
      if (active) setDisplayed({index: selectedIndex, src});
    };
    requested.decode().then(() => showPhoto(photo.src), () => showPhoto(photo.preview || photo.src));

    for (const offset of [-1, 1]) {
      const neighbor = new Image();
      neighbor.fetchPriority = 'low';
      neighbor.src = photos[(selectedIndex + offset + photos.length) % photos.length].src;
    }
    return () => { active = false; };
  }, [photos, selectedIndex]);

  // Once the next photo has decoded, slide it in from the side it is coming from.
  useLayoutEffect(() => {
    const direction = incoming.current;
    if (!direction || !stage.current) return;
    incoming.current = 0;
    stage.current.getAnimations().forEach(animation => animation.cancel());
    stage.current.animate([
      {opacity: 0, transform: `translateX(${direction * 48}px)`},
      {opacity: 1, transform: 'translateX(0)'},
    ], {duration: 360, easing: easeOut});
    busy.current = false;
  }, [displayed]);

  function openPhoto(index, button) {
    opener.current = button;
    closing.current = false;
    setSelectedIndex(index);
    setDisplayed({index, src: button.querySelector('img').currentSrc || photos[index].preview || photos[index].src});
    dialog.current.showModal();
    closeButton.current.focus({preventScroll: true});
    if (motionAllowed()) {
      dialog.current.animate([{opacity: 0}, {opacity: 1}], {duration: 260, fill: 'both'});
      stage.current.animate([{opacity: 0, transform: 'scale(.95)'}, {opacity: 1, transform: 'none'}], {duration: 420, easing: easeOut});
    }
  }

  async function requestClose() {
    const viewer = dialog.current;
    if (!viewer.open || closing.current) return;
    closing.current = true;
    if (motionAllowed()) {
      viewer.getAnimations().forEach(animation => animation.cancel());
      await viewer.animate([{opacity: 1}, {opacity: 0}], {duration: 200, easing: 'ease-out', fill: 'forwards'})
        .finished.catch(() => {});
    }
    if (viewer.open) viewer.close();
  }

  function closePhoto() {
    const viewer = dialog.current;
    if (viewer.open) return;
    viewer.getAnimations().forEach(animation => animation.cancel());
    stage.current.getAnimations().forEach(animation => animation.cancel());
    stage.current.style.transform = '';
    stage.current.style.opacity = '';
    busy.current = false;
    closing.current = false;
    incoming.current = 0;
    drag.current = null;
    setSelectedIndex(null);
    opener.current?.focus({preventScroll: true});
  }

  async function navigate(direction, fromX = 0) {
    if (busy.current) return;
    const step = index => (index + direction + photos.length) % photos.length;
    if (!motionAllowed()) {
      setSelectedIndex(step);
      return;
    }
    busy.current = true;
    await stage.current.animate([
      {opacity: 1 - Math.min(.5, Math.abs(fromX) / 600), transform: `translateX(${fromX}px)`},
      {opacity: 0, transform: `translateX(${-direction * 48}px)`},
    ], {duration: 170, easing: 'ease-in', fill: 'forwards'}).finished.catch(() => {});
    if (!dialog.current.open || closing.current) return;
    incoming.current = direction;
    setSelectedIndex(step);
  }

  function handleKeys(event) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    navigate(event.key === 'ArrowLeft' ? -1 : 1);
  }

  // Drag sideways to change photo, or drag down to close; the photo follows the pointer.
  function startDrag(event) {
    if (busy.current || closing.current || (event.pointerType === 'mouse' && event.button !== 0)) return;
    drag.current = {id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0, axis: ''};
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event) {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    current.dx = event.clientX - current.x;
    current.dy = event.clientY - current.y;
    if (!current.axis && Math.hypot(current.dx, current.dy) > 8) {
      current.axis = Math.abs(current.dx) > Math.abs(current.dy) ? 'x' : 'y';
    }
    const style = stage.current.style;
    if (current.axis === 'x') {
      style.transform = `translateX(${current.dx}px)`;
      style.opacity = String(1 - Math.min(.5, Math.abs(current.dx) / 600));
    } else if (current.axis === 'y' && current.dy > 0) {
      style.transform = `translateY(${current.dy}px) scale(${1 - Math.min(.12, current.dy / 1600)})`;
      style.opacity = String(1 - Math.min(.6, current.dy / 400));
    }
  }

  function endDrag(event) {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    drag.current = null;
    const style = stage.current.style;
    const from = {transform: style.transform || 'none', opacity: style.opacity || 1};
    style.transform = '';
    style.opacity = '';
    if (current.axis === 'x' && Math.abs(current.dx) > 60) {
      navigate(current.dx < 0 ? 1 : -1, current.dx);
    } else if (current.axis === 'y' && current.dy > 110) {
      requestClose();
    } else if (current.axis && motionAllowed()) {
      stage.current.animate([from, {transform: 'none', opacity: 1}], {duration: 260, easing: easeOut});
    }
  }

  const photo = displayed && photos[displayed.index];
  return <>
    <GalleryMosaic photos={photos} copy={copy} lang={lang} sectionRef={section} onOpen={openPhoto}/>
    <dialog ref={dialog} className="gallery-lightbox" aria-label={copy.title} onKeyDown={handleKeys}
      onCancel={event => { event.preventDefault(); requestClose(); }} onClose={closePhoto}>
      <button ref={closeButton} className="gallery-control gallery-close" type="button" aria-label={copy.close}
        onClick={requestClose}><X size={22} aria-hidden="true"/></button>
      <figure ref={stage} className="gallery-stage" onPointerDown={startDrag} onPointerMove={moveDrag}
        onPointerUp={endDrag} onPointerCancel={endDrag}>
        {photo && <img key={photo.src} src={displayed.src} alt={photo.alt[lang]} width={photo.width} height={photo.height}
          draggable="false" decoding="async"/>}
      </figure>
      <button className="gallery-control gallery-previous" type="button" aria-label={copy.previous}
        onClick={() => navigate(-1)}><ChevronLeft size={22} aria-hidden="true"/></button>
      <button className="gallery-control gallery-next" type="button" aria-label={copy.next}
        onClick={() => navigate(1)}><ChevronRight size={22} aria-hidden="true"/></button>
      {photo && <p className="gallery-position" role="status">{displayed.index + 1} / {photos.length}</p>}
    </dialog>
  </>;
}
