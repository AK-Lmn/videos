// The pages of videos.flisk.si: home, results, watch. Server-rendered HTML, no framework, no build step. Every remote
// string (titles, channels, descriptions, hosts) goes through esc(); nothing remote is ever put in as markup.
import { SEARCH_LINK } from './opensearch.js';
import { SOURCE_NAMES } from './sources.js';
import { embedUrl, originalUrl } from './watch.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const countOf = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const svg = (d, size = 20, extra = '') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
export const ICON = {
  search: (s) => svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', s),
  play: (s) => svg('<path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/>', s),
  external: (s) => svg('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>', s),
  similar: (s) => svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8.5 11h5M11 8.5v5"/>', s),
};

// ---- small formatters ----
export const fmtDuration = (s) => {
  if (!Number.isFinite(s) || s < 0) return '';
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
};
export const fmtViews = (n, word = 'view') => {
  if (!Number.isFinite(n)) return '';
  const short = n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(/\.0$/, '')}M` : n >= 1e4 ? `${Math.round(n / 1e3)}K` : n >= 1e3 ? `${(n / 1e3).toFixed(1).replace(/\.0$/, '')}K` : String(n);
  return `${short} ${word}${n === 1 ? '' : 's'}`;
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fmtDate = (iso) => {
  const d = new Date(iso || NaN);
  return Number.isNaN(d.getTime()) ? '' : `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

// ---- links ----
export const watchPath = (r) => `/watch?src=${r.src}${r.src === 'peertube' ? `&host=${encodeURIComponent(r.host)}` : ''}&id=${encodeURIComponent(r.id)}`;
export const searchPath = ({ q, src, dur, page } = {}) => {
  const p = [];
  if (q) p.push(`q=${encodeURIComponent(q)}`);
  if (src && src !== 'all') p.push(`src=${src}`);
  if (dur) p.push(`dur=${dur}`);
  if (page && page > 1) p.push(`page=${page}`);
  return p.length ? `/?${p.join('&')}` : '/';
};

const FONTS = '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&display=swap">';
const BAR = '<script src="https://flisk.si/assets/bar.js" data-product="Videos" data-icon="play" data-accent="#e11d48" data-text="Search open video sources and watch the result." defer></script>';
const FAVICON = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="5.5" fill="#e11d48"/><path d="M9 6.8v10.4L17.4 12z" fill="#fff"/></svg>')}`;

const CSS = `
*{box-sizing:border-box}html,body{margin:0}body{font:15px/1.5 Geist,system-ui,-apple-system,Segoe UI,sans-serif;color:#1f2328;background:#fff}
a{color:#be123c;text-decoration:none}a:hover{text-decoration:underline}
.box{display:flex;align-items:center;gap:6px;border:1px solid #dfe1e5;border-radius:24px;padding:0 6px 0 16px;height:46px;background:#fff;box-shadow:0 1px 6px rgba(32,33,36,.08)}
.box:focus-within{box-shadow:0 1px 8px rgba(32,33,36,.2);border-color:transparent}
.box input{flex:1;min-width:0;border:0;outline:0;font:inherit;font-size:16px;background:transparent;color:inherit}
.ib{display:inline-grid;place-items:center;width:36px;height:36px;border-radius:50%;border:0;background:transparent;color:#5f6368;cursor:pointer;flex:none}
.ib:hover{background:#f1f3f4;text-decoration:none}.ib.go{color:#e11d48}
.logo{font-weight:700;font-size:22px;letter-spacing:-.02em;color:#1f2328;display:inline-flex;align-items:center;gap:8px}.logo b{font-weight:inherit}.logo span{color:#e11d48}.logo:hover{text-decoration:none}
.logo i{display:inline-grid;place-items:center;border-radius:22%;background:#e11d48;color:#fff;font-style:normal}
.home{min-height:calc(100vh - 60px);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px}
.home .logo{font-size:44px;margin-bottom:28px}.home form{width:min(620px,100%)}
.home .tag{color:#5f6368;margin:18px 0 0;text-align:center;max-width:560px;font-size:14px}
.chips{display:flex;gap:10px;justify-content:center;margin-top:22px;flex-wrap:wrap}
.chip{display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:18px;background:#f8f9fa;border:1px solid #f1f3f4;color:#3c4043;font-size:14px}.chip:hover{border-color:#dadce0;text-decoration:none}
header.top{display:flex;align-items:center;gap:20px;padding:18px 24px 0;flex-wrap:wrap}header.top form{flex:1;max-width:690px;min-width:260px}
.filters{display:flex;gap:6px 22px;flex-wrap:wrap;padding:14px 24px 0;align-items:center;font-size:14px}
.filters div{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.filters label{color:#70757a;font-size:13px;margin-right:2px}
.pill{display:inline-block;padding:4px 12px;border-radius:16px;border:1px solid #e1e3e6;color:#3c4043;white-space:nowrap}
.pill:hover{text-decoration:none;border-color:#c4c7cc}.pill.on{background:#fff1f2;border-color:#fda4af;color:#9f1239}
main{padding:18px 24px 60px}
.meta{color:#70757a;font-size:13px;margin:0 0 16px}
.note{margin:0 0 16px;padding:10px 14px;border-radius:10px;background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;font-size:14px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:22px 18px}
.v .th{position:relative;display:block;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:#eceff1 center/36px no-repeat url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M9 6.8v10.4L17.4 12z" fill="#c5cbd1"/></svg>')}")}
.v .th img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.v .dur{position:absolute;right:6px;bottom:6px;background:rgba(0,0,0,.78);color:#fff;font-size:12px;font-weight:500;padding:1px 6px;border-radius:5px}
.v h3{margin:8px 0 2px;font-size:15px;font-weight:600;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.v h3 a{color:#1f2328}.v p{margin:0;color:#5f6368;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.srcb{display:inline-block;margin-top:5px;padding:1px 8px;border-radius:10px;background:#f1f3f4;color:#5f6368;font-size:12px}
.srcb.archive{background:#eff6ff;color:#1e40af}.srcb.peertube{background:#fff1f2;color:#9f1239}
.pager{display:flex;gap:10px;margin-top:28px}.pager a{padding:8px 18px;border:1px solid #e1e3e6;border-radius:20px;color:#1f2328;font-weight:500}.pager a:hover{border-color:#c4c7cc;text-decoration:none}
.empty{color:#4d5156}.empty b{color:#202124}
footer.f{padding:0 24px 40px;color:#70757a;font-size:12px;max-width:720px}
.watch{max-width:1080px;margin:0 auto}
.player{position:relative;aspect-ratio:16/9;background:#000;border-radius:12px;overflow:hidden}.player iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.watch h1{font-size:22px;line-height:1.3;margin:16px 0 6px;overflow-wrap:anywhere}
.watch .by{color:#5f6368;font-size:14px;margin:0 0 12px}.watch .by b{color:#1f2328;font-weight:600}
.acts{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0 18px}
.btn{display:inline-flex;align-items:center;gap:8px;padding:8px 16px;border-radius:20px;border:1px solid #e1e3e6;color:#1f2328;font-weight:500;font-size:14px}.btn:hover{border-color:#c4c7cc;text-decoration:none}
.btn.main{background:#e11d48;border-color:#e11d48;color:#fff}.btn.main:hover{background:#be123c}
.desc{white-space:pre-line;background:#f8f9fa;border-radius:12px;padding:14px 16px;color:#3c4043;font-size:14px;overflow-wrap:anywhere}
@media (max-width:700px){header.top,.filters,main,footer.f{padding-left:16px;padding-right:16px}header.top{padding-top:14px}}
`;

const shell = (title, body, { bar = true, noindex = false } = {}) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="videos.flisk.si: search open video sources (PeerTube and the Internet Archive) and watch the result. Not YouTube.">${noindex ? '<meta name="robots" content="noindex">' : ''}<link rel="icon" href="${FAVICON}">${bar ? SEARCH_LINK : ''}${FONTS}<style>${CSS}</style></head><body>${BAR}${body}</body></html>`;

const logo = (size) => `<a class="logo" href="/"><i style="width:${size}px;height:${size}px">${ICON.play(Math.round(size * 0.62))}</i><b>videos<span>.</span>flisk</b></a>`;

// The filters (source, length) ride along as hidden fields, so a new search keeps them.
const searchBox = (q, { src, dur } = {}, autofocus = false) => `<form class="box" action="/" method="get" role="search"><input name="q" value="${esc(q)}" aria-label="Search videos" placeholder="Search open videos" autocomplete="off" maxlength="200"${autofocus ? ' autofocus' : ''}>${src && src !== 'all' ? `<input type="hidden" name="src" value="${esc(src)}">` : ''}${dur ? `<input type="hidden" name="dur" value="${esc(dur)}">` : ''}<button class="ib go" type="submit" aria-label="Search">${ICON.search(20)}</button></form>`;

export const homePage = () =>
  shell(
    'videos.flisk.si: search and watch open videos',
    `<div class="home">${logo(44)}${searchBox('', {}, true)}<p class="tag">Search PeerTube and the Internet Archive in one box and watch the result. These are open video sources, not YouTube.</p><div class="chips"><a class="chip" href="/?q=ljubljana">${ICON.search(16)}ljubljana</a><a class="chip" href="/?q=public+domain+film&amp;src=archive">${ICON.search(16)}public domain film</a><a class="chip" href="/?q=linux&amp;dur=short">${ICON.search(16)}linux, short</a></div></div>`,
  );

const DUR_FILTERS = [[null, 'Any length'], ['short', 'Short (under 4 min)'], ['medium', 'Medium (4 to 20 min)'], ['long', 'Long (over 20 min)']];
const SRC_FILTERS = [['all', 'All sources'], ['peertube', 'PeerTube'], ['archive', 'Internet Archive']];

const card = (r) =>
  `<article class="v"><a class="th" href="${esc(watchPath(r))}" aria-label="Watch ${esc(r.title)}">${r.thumbnail ? `<img src="${esc(r.thumbnail)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}${r.duration != null ? `<span class="dur">${esc(fmtDuration(r.duration))}</span>` : ''}</a><h3><a href="${esc(watchPath(r))}">${esc(r.title)}</a></h3>${r.channel ? `<p>${esc(r.channel)}</p>` : ''}<p>${esc([fmtViews(r.views, r.src === 'archive' ? 'download' : 'view'), fmtDate(r.published)].filter(Boolean).join(' · '))}</p><span class="srcb ${esc(r.src)}">${esc(r.src === 'peertube' ? `PeerTube · ${r.host}` : SOURCE_NAMES.archive)}</span></article>`;

export function resultsPage({ q, src, dur, page, results, sources, hasMore }) {
  const f = { q, src, dur };
  const filters = `<div class="filters"><div><label>Length</label>${DUR_FILTERS.map(([k, label]) => `<a class="pill${(dur || null) === k ? ' on' : ''}" href="${esc(searchPath({ q, src, dur: k }))}">${esc(label)}</a>`).join('')}</div><div><label>Source</label>${SRC_FILTERS.map(([k, label]) => `<a class="pill${src === k ? ' on' : ''}" href="${esc(searchPath({ q, src: k, dur }))}">${esc(label)}</a>`).join('')}</div></div>`;
  const failed = Object.keys(sources).filter((s) => sources[s] === 'failed');
  const alive = Object.keys(sources).filter((s) => sources[s] === 'ok');
  let note = '';
  if (failed.length && alive.length) note = `<p class="note">${esc(failed.map((s) => SOURCE_NAMES[s]).join(' and '))} did not answer, so these are ${esc(alive.map((s) => SOURCE_NAMES[s]).join(' and '))} results only. Try again in a minute.</p>`;
  else if (failed.length) note = `<p class="note">${esc(failed.map((s) => SOURCE_NAMES[s]).join(' and '))} did not answer. Try again in a minute.</p>`;
  const body = results.length
    ? `<p class="meta">${esc(countOf(results.length, 'video'))}${page > 1 ? `, page ${page}` : ''}</p><div class="grid">${results.map(card).join('')}</div>`
    : failed.length && !alive.length
      ? ''
      : `<p class="empty"><b>No videos for “${esc(q)}”.</b> Try other words${dur || src !== 'all' ? ', or <a href="' + esc(searchPath({ q })) + '">clear the filters</a>' : ''}.</p>`;
  const pager = page > 1 || hasMore ? `<nav class="pager" aria-label="Pages">${page > 1 ? `<a href="${esc(searchPath({ ...f, page: page - 1 }))}" rel="prev">Previous</a>` : ''}${hasMore ? `<a href="${esc(searchPath({ ...f, page: page + 1 }))}" rel="next">More videos</a>` : ''}</nav>` : '';
  return shell(`${q} - videos.flisk.si`, `<header class="top">${logo(30)}${searchBox(q, f)}</header>${filters}<main>${note}${body}${pager}</main><footer class="f">Results come from open video sources: PeerTube (through SepiaSearch) and the Internet Archive. Not YouTube.</footer>`, { noindex: true });
}

// The watch page: the player is one sandboxed iframe on the video's own host (the CSP for this page allows exactly that
// origin), then the text we know about it. `video` is null when the source did not answer.
export function watchPage({ src, host, id, video, q }) {
  const target = { src, host, id };
  const title = video?.title || (src === 'archive' ? id : `Video on ${host}`);
  const site = src === 'peertube' ? host : 'archive.org';
  const meta = video ? [video.views != null ? fmtViews(video.views, src === 'archive' ? 'download' : 'view') : '', fmtDate(video.published), video.duration != null ? fmtDuration(video.duration) : ''].filter(Boolean).join(' · ') : '';
  const more = `/?q=${encodeURIComponent(q || title)}`;
  return shell(
    `${title} - videos.flisk.si`,
    `<header class="top">${logo(30)}${searchBox('')}</header><main><div class="watch"><div class="player"><iframe src="${esc(embedUrl(target))}" title="${esc(title)}" sandbox="allow-scripts allow-same-origin allow-popups allow-presentation" referrerpolicy="no-referrer" allow="fullscreen" loading="lazy"></iframe></div><h1>${esc(title)}</h1><p class="by">${video?.channel ? `<b>${esc(video.channel)}</b> · ` : ''}${esc(meta ? `${meta} · ` : '')}<span class="srcb ${esc(src)}">${esc(src === 'peertube' ? `PeerTube · ${host}` : SOURCE_NAMES.archive)}</span></p><div class="acts"><a class="btn main" href="${esc(originalUrl(target))}" rel="noopener noreferrer" target="_blank">${ICON.external(16)}Open on ${esc(site)}</a><a class="btn" href="${esc(more)}">${ICON.similar(16)}More like this</a></div>${video?.description ? `<div class="desc">${esc(video.description)}</div>` : ''}${video ? '' : `<p class="note">The details of this video could not be loaded from ${esc(site)}, but the player may still work.</p>`}</div></main><footer class="f">The player is embedded from ${esc(site)} and runs in a sandbox. videos.flisk.si only links to open video sources, not YouTube.</footer>`,
    { noindex: true },
  );
}

export const messagePage = (title, text) => shell(`${title} - videos.flisk.si`, `<header class="top">${logo(30)}${searchBox('')}</header><main><p class="empty"><b>${esc(title)}</b> ${esc(text)}</p></main>`, { noindex: true });
