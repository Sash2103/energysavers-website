// The blog page: every post under its year. A wire runs down the left edge and fills with current as the page
// is scrolled (CSS scroll-driven animation, no script); each year's numeral stays beside its posts, and the
// cards rise in as they arrive. Browsers without scroll-driven animation show it all, static.
import Icon from '@/components/shared/Icon';
import { fmtDate } from '@/lib/content';
import { blogImage } from '@/lib/blog';
import BlogPic from './BlogPic';

export default function BlogIndex({ posts }) {
  const years = new Map();
  for (const p of posts) {
    const y = p.date.slice(0, 4);
    if (!years.has(y)) years.set(y, []);
    years.get(y).push(p);
  }
  return (
    <div className="band band--untitled blog">
      <div className="wrap blog__wrap">
        <div className="blog__wire" aria-hidden="true"><span className="blog__current" /></div>
        {[...years.keys()].sort().reverse().map(y => (
          <section className="blog-year" aria-labelledby={'y' + y} key={y}>
            <header className="blog-year__head">
              <h2 className="blog-year__title" id={'y' + y}><span className="blog-year__no">{y}</span></h2>
              <p className="blog-year__count">{years.get(y).length} {years.get(y).length === 1 ? 'post' : 'posts'}</p>
            </header>
            <ul className="blog-grid">
              {years.get(y).map((p, i) => (
                <li className="bcard" key={p.slug} style={{ '--i': i % 3 }}>
                  <a className="bcard__link" href={`/${p.slug}/`}>
                    <figure className="bcard__media">
                      <BlogPic image={blogImage(p.slug)} sizes="(min-width: 1100px) 28vw, (min-width: 700px) 45vw, 100vw" />
                    </figure>
                    <div className="bcard__body">
                      <time dateTime={p.date}>{fmtDate(p.date)}</time>
                      <h3 className="bcard__title">{p.title}</h3>
                      <span className="bcard__go" aria-hidden="true"><Icon name="arrow" /></span>
                    </div>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
