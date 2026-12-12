import React, {useEffect, useId, useLayoutEffect, useRef, useState} from 'react';
import {ChevronLeft, ChevronRight, X} from 'lucide-react';

// Every photo is shown at one size: rows of three on wider screens, two on phones (see gallery.css).
const tileSizes = '(max-width: 670px) 46vw, (min-width: 1152px) 360px, 31vw';

// The photo viewer's easing.
const easeOut = 'cubic-bezier(.22, 1, .36, 1)';
const motionAllowed = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function GalleryMosaic({photos, copy, lang, sectionRef, onOpen}) {
  const headingId = useId();

  function renderTile(photo, index) {
    // The frame holds the photo and, while it assembles, its tiles (sequentialAttach.js); without script it is a plain
    // photo.
    const image = <span className="gallery-frame">
      <img src={photo.preview || photo.src} alt={photo.alt[lang]} width={photo.width} height={photo.height}
        srcSet={photo.preview && `${photo.preview} 640w, ${photo.src} ${photo.width}w`}
        sizes={tileSizes} loading="lazy" decoding="async" draggable={false}
        style={{objectPosition: photo.position}}/>
    </span>;
    if (!onOpen) return <a key={photo.src} className="gallery-tile" href={photo.src}>{image}</a>;
    return <button key={photo.src} type="button" className="gallery-tile" aria-haspopup="dialog"
      onClick={event => onOpen(index, event.currentTarget)}>{image}</button>;
  }

  return <section ref={sectionRef} className="editorial-gallery" lang={lang} aria-labelledby={headingId}>
    <header className="gallery-header">
      <span className="gallery-ornament" aria-hidden="true">✧</span>
      <h2 id={headingId}>{copy.title}</h2>
      <p className="gallery-subtitle">{copy.subtitle}</p>
    </header>
    <div className="gallery-grid">{photos.map(renderTile)}</div>
  </section>;
}

// The photos assemble from square tiles as the guest scrolls (sequentialAttach.js, loaded with GSAP's ScrollTrigger
// as its own script once the gallery is on the page).
function useSequentialAttach(sectionRef) {
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;
    let detach = null, gone = false;
    import('./sequentialAttach.js').then(({attachGallery}) => {
      if (!gone) detach = attachGallery(section);
    });
    return () => { gone = true; detach?.(); };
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

  useSequentialAttach(section);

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
