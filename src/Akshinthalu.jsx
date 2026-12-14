import React, {useEffect, useRef} from 'react';
import './akshinthalu.css';

const random = (min, max) => min + Math.random() * (max - min);

function grain() {
  const node = document.createElement('i');
  node.className = 'akshinthalu-grain';
  if (Math.random() < .22) node.classList.add('ivory-grain');
  node.style.width = random(7, 12) + 'px';
  node.setAttribute('aria-hidden', 'true');
  return node;
}

export default function Akshinthalu() {
  const layer = useRef(null);
  useEffect(() => {
    const field = layer.current;
    if (!field.animate) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const narrow = matchMedia('(max-width: 670px)');
    const spills = new Set();

    function clear() {
      for (const animation of field.getAnimations({subtree: true})) animation.cancel();
      for (const animation of spills) animation.cancel();
      spills.clear();
      field.replaceChildren();
    }

    function populate() {
      clear();
      if (motion.matches || document.hidden) return;
      const count = narrow.matches ? 10 : 18;
      for (let i = 0; i < count; i++) {
        const node = grain();
        node.style.left = (i + Math.random()) / count * 100 + '%';
        field.append(node);
        const sway = random(-22, 22);
        const angle = random(-80, 80);
        const duration = random(7300, 11500);
        node.animate([
          {transform: `translate(0,-14px) rotate(${angle}deg)`, opacity: 0},
          {offset: .12, opacity: .82},
          {offset: .5, transform: `translate(${sway}px,50dvh) rotate(${angle + 95}deg)`},
          {offset: .94, opacity: .82},
          {transform: `translate(${-sway / 2}px,calc(100dvh + 14px)) rotate(${angle + 185}deg)`, opacity: 0}
        ], {duration, delay: -Math.random() * duration, iterations: Infinity});
      }
    }

    function spill(event) {
      if (motion.matches || document.hidden || !event.detail || event.button !== 0) return;
      const host = event.target.closest?.('dialog[open]') || field;
      for (let i = 0; i < 10; i++) {
        if (spills.size >= 70) {
          const oldest = spills.values().next().value;
          oldest.cancel();
          spills.delete(oldest);
        }
        const node = grain();
        node.classList.add('spilled-grain');
        node.style.left = event.clientX + 'px';
        node.style.top = event.clientY + 'px';
        host.append(node);
        const vx = random(-100, 100);
        const vy = random(-185, -60);
        const seconds = random(.8, 1.25);
        const spin = random(-240, 240);
        const angle = random(0, 180);
        const frames = Array.from({length: 13}, (_, step) => {
          const progress = step / 12;
          const t = progress * seconds;
          return {
            transform: `translate(${vx * t}px,${vy * t + 240 * t * t}px) rotate(${angle + spin * t}deg)`,
            opacity: Math.min(1, (1 - progress) * 4)
          };
        });
        const animation = node.animate(frames, {duration: seconds * 1000});
        spills.add(animation);
        animation.onfinish = animation.oncancel = () => {
          node.remove();
          spills.delete(animation);
        };
      }
    }

    populate();
    motion.addEventListener('change', populate);
    narrow.addEventListener('change', populate);
    document.addEventListener('visibilitychange', populate);
    document.addEventListener('click', spill, true);
    return () => {
      document.removeEventListener('click', spill, true);
      document.removeEventListener('visibilitychange', populate);
      narrow.removeEventListener('change', populate);
      motion.removeEventListener('change', populate);
      clear();
    };
  }, []);
  return <div className="akshinthalu-field" ref={layer} aria-hidden="true"/>;
}
