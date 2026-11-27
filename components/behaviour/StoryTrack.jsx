'use client';
import { useEffect } from 'react';
import { $, $$, clamp, motionOn } from './dom';
import { wavePath, waveY, WAVE_W } from '@/lib/wave';

// The blog story (components/blog/Story.jsx). Wide screens with motion: the section pins, the page's own
// scrolling slides the track sideways, and the current on the wave runs from left to right, leaving
// a clean sine behind it. Everything else is the same markup stacked, with reveals done in CSS.
export default function StoryTrack() {
  useEffect(() => {
    const box = $('[data-story]');
    if (!box) return;
    const wide = window.matchMedia('(min-width: 960px) and (min-height: 560px)');
    const track = $('.story__track', box);
    const viewport = $('.story__viewport', box);
    const panels = $$('[data-panel]', box);
    const ticks = $$('[data-tick]', box);
    const nos = $$('.story__no', box);
    const base = $('#story-wave');
    const dot = $('.story__dot', box);
    const live = $('#story-clip-live rect');
    let on = false, raf = 0, last = -1, active = -1;
    let travel = 0, start = 0, span = 1, centres = [], vwidth = 0;

    const measure = () => {
      track.style.transform = '';
      vwidth = viewport.clientWidth;
      travel = Math.max(0, track.scrollWidth - vwidth);
      span = travel * 1.15;                                    // a little more page than track: slow and readable
      box.style.height = span + window.innerHeight + 'px';
      start = box.getBoundingClientRect().top + window.scrollY;
      centres = panels.map(p => p.offsetLeft + p.offsetWidth / 2);
    };

    const frame = () => {
      raf = 0;
      const p = clamp((window.scrollY - start) / span, 0, 1);
      if (p === last) return;
      last = p;
      const x = p * travel;
      track.style.transform = `translate3d(${-x}px,0,0)`;
      const mid = x + vwidth / 2;
      let a = 0, best = Infinity;
      centres.forEach((c, i) => { const d = Math.abs(c - mid); if (d < best) { best = d; a = i; } });
      if (a !== active) {
        active = a;
        panels.forEach((el, i) => el.classList.toggle('is-active', i === a));
        ticks.forEach((el, i) => el.classList.toggle('is-active', i <= a));
      }
      nos.forEach(n => {
        const c = n.closest('[data-panel]');
        n.style.transform = `translate3d(${((centres[+c.dataset.panel] - mid) / vwidth) * -90}px,0,0)`;
      });
      base.setAttribute('d', wavePath(p));
      live.setAttribute('width', p * WAVE_W);
      dot.setAttribute('cx', p * WAVE_W);
      dot.setAttribute('cy', waveY(p, p));
      box.style.setProperty('--p', p.toFixed(4));
    };
    const tick = () => { if (!raf) raf = requestAnimationFrame(frame); };

    const set = next => {
      if (next === on) return;
      on = next;
      box.classList.toggle('is-pinned', on);
      if (on) {
        window.addEventListener('scroll', tick, { passive: true });
      } else {
        window.removeEventListener('scroll', tick);
        box.style.height = '';
        track.style.transform = '';
        nos.forEach(n => { n.style.transform = ''; });
        panels.forEach(el => el.classList.remove('is-active'));
        active = -1;
      }
    };
    const apply = () => {
      set(wide.matches && motionOn());
      if (!on) return;
      measure();
      if (travel < 120) { set(false); return; }       // a story too short to need pinning stays stacked
      last = -1; frame();
    };
    wide.addEventListener('change', apply);
    window.addEventListener('resize', apply);
    window.addEventListener('load', apply);
    apply();
    return () => {
      wide.removeEventListener('change', apply);
      window.removeEventListener('resize', apply);
      window.removeEventListener('load', apply);
      window.removeEventListener('scroll', tick);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
