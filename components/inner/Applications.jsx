// "Industrial applications" on the Heat Pumps page: a photo card per industry with its applications
// as a numbered ledger. The words are the old page's (built from its blocks); the Boiler and
// Calorifier cutouts (447 and 383 px) gave way to full-size photos.
import { HomeImg } from '@/lib/images';
import { tidy } from '@/lib/text';
import { Lines } from './parts';

const PHOTO = { 'food industry': 'app-food-industry', hospitality: 'app-hospitality' };
const text = i => (typeof i === 'string' ? i : i.text);

export default function Applications({ blocks }) {
  const heading = blocks.find(b => b.t === 'h4' || b.t === 'h3' || b.t === 'h2');
  const groups = [];
  const closing = [];
  for (const b of blocks) {
    if (b.t === 'h5') groups.push({ title: tidy(b.text), items: [] });
    else if (groups.length && b.t === 'ul') groups[groups.length - 1].items.push(...b.items.map(text));
    else if (groups.length && b.t === 'p') groups[groups.length - 1].items.push(b.text);
  }
  // the last line ("Similar applications in other industries") is about every industry, not the last one
  const last = groups[groups.length - 1];
  if (last && /^similar applications/i.test(last.items[last.items.length - 1] || '')) closing.push(last.items.pop());
  return (
    <section className="band apps" aria-labelledby="apps-title">
      <div className="wrap">
        <h2 className="band__title" id="apps-title">{tidy(heading.text)}</h2>
        <div className="apps__grid">
          {groups.map(g => (
            <article className="app-card" key={g.title}>
              <div className="app-card__media">
                <HomeImg name={PHOTO[g.title.toLowerCase()]} alt="" sizes="(min-width: 960px) 46vw, 100vw" />
                <h3 className="app-card__title">{g.title}</h3>
              </div>
              <ol className="app-card__list">
                {g.items.map((t, i) => (
                  <li key={i}><span className="app-card__no" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span><span><Lines text={t} /></span></li>
                ))}
              </ol>
            </article>
          ))}
        </div>
        {closing.map((t, i) => <p className="apps__closing" key={i}>{t}</p>)}
      </div>
    </section>
  );
}
