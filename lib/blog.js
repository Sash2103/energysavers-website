// The blog's short versions (content/briefs.json, tools/make-briefs.py) and pictures (content/blog-images.json,
// tools/build-blog-images.py), and which second picture goes with a post.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadPosts } from './content';

let BRIEFS, IMAGES;
const read = f => JSON.parse(readFileSync(join(process.cwd(), 'content', f), 'utf8'));
export const brief = slug => (BRIEFS ||= read('briefs.json'))[slug];
export const blogImage = slug => (IMAGES ||= read('blog-images.json'))[slug];

const TOPICS = [
  ['air', /air-|smell/], ['ev', /(^|-)ev-|electric-vehicle|charging/], ['capacitor', /capacitor/], ['ups', /uninterrupted|ups-/],
  ['bms', /building-management|bms-|facility/], ['auto', /automation|siemens|helmholz|wincc|scada/], ['heat', /heat-pump|chiller/],
  ['audit', /audit/], ['pq', /harmonic|power-quality|static-var|eberle/], ['green', /sustainab/], ['energy', /energy-management|smart-metering|energy-solutions/],
];
const topicOf = slug => (TOPICS.find(([, re]) => re.test(slug)) || ['other'])[0];

/** A second picture for a post: another post's of the same subject, else the next different one */
export function secondImage(slug) {
  const mine = blogImage(slug);
  const posts = loadPosts();
  const t = topicOf(slug);
  const pool = posts.filter(p => p.slug !== slug && blogImage(p.slug).stem !== mine.stem);
  const same = pool.filter(p => topicOf(p.slug) === t);
  const pick = (same.length ? same : pool);
  const i = posts.findIndex(p => p.slug === slug);
  return blogImage(pick[i % pick.length].slug);
}
