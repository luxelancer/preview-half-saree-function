import React, {useLayoutEffect, useRef} from 'react';

// One observer per threshold, even when several sections mount together.
const pools = new Map();
function observe(target, threshold, notify) {
  if (!pools.has(threshold)) {
    const listeners = new Map();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) listeners.get(entry.target)?.(entry);
    }, {threshold: [0, threshold]});
    pools.set(threshold, {observer, listeners});
  }
  const {observer, listeners} = pools.get(threshold);
  listeners.set(target, notify);
  observer.observe(target);
  return () => {
    if (!listeners.delete(target)) return;
    observer.unobserve(target);
    if (!listeners.size) {
      observer.disconnect();
      pools.delete(threshold);
    }
  };
}

// Render the original semantic tag. Groups mark their text with data-silk.
// For a tall layout use anchor to observe just its opening text.
// Time values are milliseconds and distance is in CSS pixels.
export default function SilkRise({
  as: Tag = 'div', variant = 'group', anchor, duration, delay, distance,
  threshold = .3, stagger = 100, once = true, disabled = false, className, ...props
}) {
  const ref = useRef(null);
  const completed = useRef(false);
  useLayoutEffect(() => {
    const root = ref.current;
    const target = anchor ? root.querySelector(anchor) : root;
    if (!target || disabled || (once && completed.current) || !window.IntersectionObserver) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches) {
      completed.current = true;
      return;
    }
    const items = variant === 'group' ? [...root.querySelectorAll('[data-silk]')] : [root];
    const thresholdRatio = Math.max(0, Math.min(1, threshold));
    const state = value => {
      for (const item of items) {
        if (value) item.dataset.silkState = value;
        else delete item.dataset.silkState;
      }
    };
    const stop = observe(target, thresholdRatio, entry => {
      // At extreme zoom an entire group may never fit the requested fraction.
      const tooTall = entry.boundingClientRect.height * thresholdRatio > entry.rootBounds?.height;
      if (entry.isIntersecting && (tooTall || entry.intersectionRatio >= thresholdRatio)) {
        state('rise');
        if (once) {
          completed.current = true;
          stop();
        }
      } else if (!once && !entry.isIntersecting) {
        state('waiting');
      }
    });
    let paragraph = 0;
    for (const item of items) {
      if (item.dataset.silk === 'paragraph') item.style.setProperty('--silk-offset', paragraph++ * stagger + 'ms');
    }
    state('waiting');
    function finish() {
      stop();
      state(null);
      for (const item of items) item.style.removeProperty('--silk-offset');
      motion.removeEventListener('change', finish);
    }
    motion.addEventListener('change', finish);
    return finish;
  }, [anchor, disabled, once, stagger, threshold, variant]);

  return <Tag {...props} ref={ref} className={className}
    data-silk={variant === 'group' ? undefined : variant}
    style={{
      ...props.style,
      '--silk-duration': duration == null ? undefined : duration + 'ms',
      '--silk-delay': delay == null ? undefined : delay + 'ms',
      '--silk-distance': distance == null ? undefined : distance + 'px',
    }}/>;
}
