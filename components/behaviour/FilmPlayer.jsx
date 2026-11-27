'use client';
import { useEffect } from 'react';
import { $, motionOn } from './dom';

// A background film (the hero's, and the inner page heads'): plays muted in a loop while its section is
// on screen, and fades in over the still frame once it is actually playing. It is never loaded with
// reduced motion, Save-Data or a 2G connection. There is no pause button (the owner asked for none).
// section, video: selectors of the section and its <video>.
export default function FilmPlayer({ section, video: videoSel }) {
  useEffect(() => {
    const box = $(section);
    const video = $(videoSel);
    if (!box || !video) return;
    const net = navigator.connection;
    if (!motionOn() || (net && (net.saveData || /2g$/.test(net.effectiveType || '')))) return;

    let visible = true;
    video.muted = true; // React does not write the muted attribute, and autoplay needs it

    const sync = () => {
      if (!visible || document.hidden) { video.pause(); return; }
      const p = video.play();
      if (p) p.catch(() => {}); // e.g. iOS Low Power Mode refuses autoplay: it stays on the still
    };
    const onPlaying = () => video.classList.add('is-playing');

    video.addEventListener('playing', onPlaying);
    const io = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; sync(); });
    io.observe(box);
    document.addEventListener('visibilitychange', sync);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', sync);
      video.removeEventListener('playing', onPlaying);
      video.pause();
    };
  }, [section, videoSel]);
  return null;
}
