import React, {useEffect, useId, useLayoutEffect, useRef, useState} from 'react';
import {ChevronLeft, ChevronRight, X} from 'lucide-react';

const compositionSize = 4;
const revealThreshold = .3;
const mosaicSizes = [
  '(min-width: 1152px) 560px, (max-width: 670px) 67vw, 50vw',
  '(min-width: 1152px) 720px, 65vw',
  '(min-width: 1152px) 355px, 32vw',
  '(min-width: 1152px) 355px, 32vw',
];
const portraitSizes = '(max-width: 670px) 50vw, (min-width: 1152px) 367px, 33vw';

export function GalleryMosaic({photos, copy, lang, featureRef, onOpen, onRevealEnd}) {
  const headingId = useId();
  const featured = photos.slice(0, compositionSize);
  const portraits = photos.slice(compositionSize);

  function renderTile(photo, index) {
    const image = <img src={photo.preview || photo.src} alt={photo.alt[lang]} width={photo.width} height={photo.height}
      srcSet={photo.preview && `${photo.preview} 640w, ${photo.src} ${photo.width}w`}
      sizes={mosaicSizes[index] || portraitSizes} loading="lazy" decoding="sync" draggable={false}
      style={{objectPosition: photo.position}}/>;
    if (!onOpen) return <a key={photo.src} className="gallery-tile" href={photo.src}>{image}</a>;
    return <button key={photo.src} type="button" className="gallery-tile" aria-haspopup="dialog"
      onClick={event => onOpen(index, event.currentTarget)}
      onAnimationEnd={index === compositionSize - 1 ? onRevealEnd : undefined}>{image}</button>;
  }

  return <section className="editorial-gallery" lang={lang} aria-labelledby={headingId}>
    <div ref={featureRef} className="gallery-feature">
      <header className="gallery-header">
        <span className="gallery-ornament" aria-hidden="true">✧</span>
        <h2 id={headingId}>{copy.title}</h2>
        <p className="gallery-subtitle">{copy.subtitle}</p>
      </header>
      <div className="gallery-mosaic">{featured.map(renderTile)}</div>
    </div>
    {portraits.length > 0 && <div className="gallery-portraits">
      {portraits.map((photo, index) => renderTile(photo, index + compositionSize))}
    </div>}
  </section>;
}

export default function EditorialGallery({photos, copy, lang}) {
  const feature = useRef(null);
  const dialog = useRef(null);
  const closeButton = useRef(null);
  const opener = useRef(null);
  const swipeStart = useRef(null);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [displayed, setDisplayed] = useState(null);

  useLayoutEffect(() => {
    const element = feature.current;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches || !('IntersectionObserver' in window)) return;

    element.dataset.reveal = 'pending';
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < revealThreshold) return;
      element.dataset.reveal = 'playing';
      observer.disconnect();
    }, {threshold: revealThreshold});
    observer.observe(element);

    const stopMotion = event => {
      if (!event.matches) return;
      observer.disconnect();
      element.dataset.reveal = 'complete';
    };
    reducedMotion.addEventListener('change', stopMotion);
    return () => {
      observer.disconnect();
      reducedMotion.removeEventListener('change', stopMotion);
    };
  }, []);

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

  function openPhoto(index, button) {
    opener.current = button;
    setSelectedIndex(index);
    setDisplayed({index, src: button.querySelector('img').currentSrc || photos[index].preview || photos[index].src});
    dialog.current.showModal();
    closeButton.current.focus({preventScroll: true});
  }

  function closePhoto() {
    if (dialog.current.open) return;
    setSelectedIndex(null);
    opener.current?.focus({preventScroll: true});
  }

  function navigate(offset) {
    setSelectedIndex(index => (index + offset + photos.length) % photos.length);
  }

  function handleKeys(event) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    navigate(event.key === 'ArrowLeft' ? -1 : 1);
  }

  function startSwipe(event) {
    if (event.pointerType === 'touch' && event.isPrimary) {
      swipeStart.current = {id: event.pointerId, x: event.clientX, y: event.clientY};
    }
  }

  function finishSwipe(event) {
    const start = swipeStart.current;
    if (!start || start.id !== event.pointerId) return;
    swipeStart.current = null;
    const distance = event.clientX - start.x;
    if (Math.abs(distance) >= 48 && Math.abs(distance) > Math.abs(event.clientY - start.y) * 1.3) {
      navigate(distance < 0 ? 1 : -1);
    }
  }

  const photo = displayed && photos[displayed.index];
  return <>
    <GalleryMosaic photos={photos} copy={copy} lang={lang} featureRef={feature} onOpen={openPhoto}
      onRevealEnd={() => { feature.current.dataset.reveal = 'complete'; }}/>
    <dialog ref={dialog} className="gallery-lightbox" aria-label={copy.title} onKeyDown={handleKeys} onClose={closePhoto}>
      <button ref={closeButton} className="gallery-control gallery-close" type="button" aria-label={copy.close}
        onClick={() => dialog.current.close()}><X size={22} aria-hidden="true"/></button>
      <figure className="gallery-stage" onPointerDown={startSwipe} onPointerUp={finishSwipe}
        onPointerCancel={() => { swipeStart.current = null; }}>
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
