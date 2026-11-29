// What the watch page shows about one video: title, description, channel. One request to the video's own source, kept
// 10 minutes in the Cache API.
//   peertube: GET https://<host>/api/v1/videos/<id>   (the host was validated as a plain public hostname, the path is fixed,
//             redirects are not followed, so the request cannot be steered anywhere else)
//   archive:  the Archive's advanced search for that one identifier (the metadata endpoint can be megabytes for big items)
import { getJson, cached, clean, plain, lines, parseArchive, seconds, archiveUrl } from './sources.js';
import { validId } from './validate.js';

export const embedUrl = ({ src, host, id }) => (src === 'peertube' ? `https://${host}/videos/embed/${id}` : `https://archive.org/embed/${id}`);
export const originalUrl = ({ src, host, id }) => (src === 'peertube' ? `https://${host}/videos/watch/${id}` : `https://archive.org/details/${id}`);
export const embedOrigin = ({ src, host }) => (src === 'peertube' ? `https://${host}` : 'https://archive.org');

const count = (v) => (v != null && v !== '' && Number.isFinite(+v) && +v >= 0 ? Math.round(+v) : null);
const isoDate = (s) => {
  const t = Date.parse(String(s ?? ''));
  return Number.isNaN(t) ? null : new Date(t).toISOString();
};
const DESCRIPTION_MAX = 1500;

export function parsePeerTube(j) {
  if (!j || typeof j !== 'object' || typeof j.name !== 'string') return null;
  return {
    title: clean(j.name, 200),
    description: lines(j.description, DESCRIPTION_MAX),
    channel: clean(j.channel?.displayName || j.account?.displayName || '', 100),
    duration: count(j.duration),
    views: count(j.views),
    published: isoDate(j.publishedAt),
  };
}

export function parseArchiveDetails(j) {
  const docs = parseArchive({ response: { docs: j?.response?.docs } });
  const raw = j?.response?.docs?.[0];
  if (!docs) return null;
  if (!docs.length) return { notFound: true };
  const d = docs[0];
  return { title: d.title, description: plain(raw.description, DESCRIPTION_MAX), channel: d.channel, duration: seconds(raw.runtime), views: d.views, published: d.published };
}

// { status: 'ok', video } | { status: 'notfound' } | { status: 'unavailable' } (the source did not answer: the player may still work)
export async function videoDetails({ src, host, id }, { fetch = globalThis.fetch, cache = globalThis.caches?.default } = {}) {
  if (src === 'peertube') {
    const hit = await cached(cache, 'watch', { src, host, id }, async () => {
      const { status, data } = await getJson(fetch, `https://${host}/api/v1/videos/${id}`, { redirect: 'manual' });
      if ([401, 403, 404, 410].includes(status)) return { notFound: true };
      const video = parsePeerTube(data);
      return video ? { video } : null;
    });
    return !hit ? { status: 'unavailable' } : hit.notFound ? { status: 'notfound' } : { status: 'ok', video: hit.video };
  }
  if (src === 'archive' && validId('archive', id)) {
    const hit = await cached(cache, 'watch', { src, id }, async () => {
      const { data } = await getJson(fetch, archiveUrl({ query: `identifier:"${id}" AND mediatype:movies`, page: 1, per: 1 }));
      const v = parseArchiveDetails(data);
      return v?.notFound ? { notFound: true } : v ? { video: v } : null;
    });
    return !hit ? { status: 'unavailable' } : hit.notFound ? { status: 'notfound' } : { status: 'ok', video: hit.video };
  }
  return { status: 'notfound' };
}
