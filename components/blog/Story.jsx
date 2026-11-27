// A post as a story: its short version laid along a track the reader scrolls through. On a wide screen the
// section pins and the track slides sideways while a current runs along a sine wave and cleans it up
// (components/behaviour/StoryTrack.jsx); on phones, with reduced motion and without script it is a plain
// vertical stack. The words are the post's own (content/briefs.json), the full article is under it.
import Icon from '@/components/shared/Icon';
import { contactButton } from '@/components/inner/parts';
import { wavePath, WAVE_W, WAVE_H } from '@/lib/wave';
import BlogPic from './BlogPic';

const num = i => String(i).padStart(2, '0');

function Body({ text }) {
  if (text.includes(' · ')) {
    return <ul className="story__chips">{text.split(' · ').map((t, i) => <li key={i}>{t}</li>)}</ul>;
  }
  return <p className="story__text">{text}</p>;
}

export default function Story({ slug, title, brief, photo, label = 'Key points' }) {
  const pts = brief.points;
  // order of the track: opening, points (the photo after the second), closing
  const panels = [{ kind: 'dek', text: brief.dek }];
  pts.forEach((p, i) => {
    panels.push({ kind: 'point', n: i + 1, ...p });
    if (i === 1 && pts.length > 2) panels.push({ kind: 'photo' });
  });
  if (pts.length <= 2) panels.push({ kind: 'photo' });
  panels.push({ kind: 'close', text: brief.close });
  const marks = panels.map((p, i) => ({ ...p, i }));
  const tickLabel = p => (p.kind === 'point' ? num(p.n) : p.kind === 'dek' ? 'In short' : p.kind === 'close' ? 'Next' : '');

  return (
    <section className="story" aria-label={label} data-story style={{ '--n': panels.length }}>
      <div className="story__pin">
        <div className="story__hud" aria-hidden="true">
          <svg className="story__wave" viewBox={`0 0 ${WAVE_W} ${WAVE_H}`} preserveAspectRatio="none">
            <defs>
              <clipPath id="story-clip-live"><rect x="0" y="0" width="0" height={WAVE_H} /></clipPath>
            </defs>
            <path id="story-wave" className="story__wave-rest" d={wavePath(0)} fill="none" />
            <use href="#story-wave" className="story__wave-live" clipPath="url(#story-clip-live)" />
            <circle className="story__dot" cx="0" cy={WAVE_H / 2} r="5" />
          </svg>
          <ol className="story__ticks">
            {marks.map(p => <li key={p.i} data-tick={p.i}>{tickLabel(p)}</li>)}
          </ol>
        </div>
        <div className="story__viewport">
          <ol className="story__track">
            {marks.map(p => (
              <li className={`story__panel story__panel--${p.kind}`} key={p.i} data-panel={p.i}>
                {p.kind === 'dek' && (
                  <div className="story__inner">
                    <p className="story__kicker">In short</p>
                    <p className="story__lede">{p.text}</p>
                  </div>
                )}
                {p.kind === 'point' && (
                  <div className="story__inner">
                    <span className="story__no" aria-hidden="true">{num(p.n)}</span>
                    <h2 className="story__h">{p.h}</h2>
                    <Body text={p.t} />
                  </div>
                )}
                {p.kind === 'photo' && (
                  <figure className="story__figure"><BlogPic image={photo} sizes="(min-width: 960px) 40vw, 100vw" /></figure>
                )}
                {p.kind === 'close' && (
                  <div className="story__inner">
                    <p className="story__kicker">Next step</p>
                    {p.text && <p className="story__lede story__lede--close">{p.text}</p>}
                    <div className="story__actions">
                      {contactButton(slug, title)}
                      <a className="text-link" href="#full-article">Read the full article <Icon name="arrow" /></a>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
