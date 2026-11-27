'use client';
import { useEffect } from 'react';
import { motionOn } from './dom';

// Every <details> that opens text ("Full description", "Read more", the phone menu's Products): the
// height eases open and shut instead of jumping, and the plus turns sideways into a minus (CSS, on
// .is-open). Without script, or with reduced motion, they are plain <details>.
const SELECTOR = 'details.fold, details.tile__more, details.mobile-menu__products, details.article-fold';
const EASE = 'cubic-bezier(.22, .7, .18, 1)';

function toggle(d) {
  const summary = d.firstElementChild;
  if (d._anim) d._anim.cancel();
  const opening = !d.classList.contains('is-open');
  d.classList.toggle('is-open', opening);
  if (!motionOn()) { d.open = opening; return; }

  const from = d.offsetHeight;
  if (opening) d.open = true;
  const full = d.offsetHeight;
  const to = opening ? full : summary.offsetHeight + (full - d.clientHeight);
  d.style.overflow = 'hidden';
  const anim = d.animate({ height: [from + 'px', to + 'px'] }, { duration: opening ? 520 : 380, easing: EASE });
  d._anim = anim;
  const done = () => {
    if (d._anim !== anim) return;
    d._anim = null;
    if (!opening) d.open = false;
    d.style.overflow = '';
  };
  anim.onfinish = done;
  anim.oncancel = () => { if (d._anim === anim) d.style.overflow = ''; };
}

export default function Disclosures() {
  useEffect(() => {
    const onClick = e => {
      const summary = e.target.closest && e.target.closest('summary');
      const d = summary && summary.parentElement;
      if (!d || !d.matches(SELECTOR) || summary !== d.firstElementChild) return;
      e.preventDefault();
      toggle(d);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
  return null;
}
