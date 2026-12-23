/* OER helper for the Chepauk Campus Library website (Cloudflare Worker, free plan).
   Your web page cannot read SWAYAM, NPTEL, NDLI, Shodhganga ... directly (the browsers block it).
   This small helper runs on Cloudflare, reads the public search pages of ONLY these sources,
   and returns the results (title, author, year, link) to your OER page.
   Nothing is stored. Every result links back to the source's own page.

   Address:  https://<your-helper>.workers.dev/?src=shodhganga&q=library+science&from=2020&to=2026&newest=1&start=0
   Check:    https://<your-helper>.workers.dev/?check=ndli   (shows what the source sent, to fix problems) */

const ALLOWED_PAGE = '*';            // You may change this to 'https://karuna587.github.io'
const UA = 'Mozilla/5.0 (compatible; ChepaukLibraryOER/1.0; +https://karuna587.github.io/my-first-website/)';
const ROWS = 10;

const DSPACE = {
    shodhganga: 'https://shodhganga.inflibnet.ac.in/',
    shodhgangotri: 'https://shodhgangotri.inflibnet.ac.in/',
    egyankosh: 'https://egyankosh.ac.in/'
};

export default {
    async fetch(request, env, ctx) {
        const cors = { 'access-control-allow-origin': ALLOWED_PAGE, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=600' };
        if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
        const u = new URL(request.url), p = u.searchParams;
        try {
            if (p.get('check')) return new Response(JSON.stringify(await check(p.get('check'), p.get('q') || 'library science'), null, 1), { headers: cors });
            const src = p.get('src') || '', q = (p.get('q') || '').trim().slice(0, 150);
            if (!q) return new Response(JSON.stringify({ ok: false, error: 'No search words' }), { headers: cors, status: 400 });
            const f = {
                from: num(p.get('from')), to: num(p.get('to')), newest: p.get('newest') === '1',
                start: Math.max(0, parseInt(p.get('start'), 10) || 0),
                levels: (p.get('lvl') || '').split(',').filter(Boolean), lang: p.get('lang') || ''
            };
            let out;
            if (DSPACE[src]) out = await dspace(DSPACE[src], q, f);
            else if (src === 'nptel') out = await nptel(q, f, ctx);
            else if (['swayam', 'cec', 'epgp', 'ignou'].includes(src)) out = await swayam(q, f, src, ctx);
            else if (src === 'ndli') out = await ndli('he', q, f);
            else if (src === 'ndliexam') out = await ndli('cd', q, f);
            else if (src === 'eadhyayan') out = await wordpress('https://ebooks.inflibnet.ac.in/', q, f);
            else return new Response(JSON.stringify({ ok: false, error: 'Unknown source' }), { headers: cors, status: 400 });
            return new Response(JSON.stringify({ ok: true, src, ...out }), { headers: cors });
        } catch (e) {
            return new Response(JSON.stringify({ ok: false, error: String(e && e.message || e) }), { headers: cors });
        }
    }
};

/* ---------- small tools ---------- */
const num = (v) => { const n = parseInt(v, 10); return n > 1800 && n < 2200 ? n : 0; };
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };
function text(html) {
    return String(html || '').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ')
        .replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : (ENT[e.toLowerCase()] ?? m))
        .replace(/\s+/g, ' ').trim();
}
const abs = (base, href) => { try { return new URL(href.replace(/&amp;/g, '&'), base).href; } catch (e) { return ''; } };
async function get(url, timeout = 12000) {
    const r = await fetch(url, { headers: { 'user-agent': UA, accept: 'text/html,application/json;q=0.9,*/*;q=0.8' }, signal: AbortSignal.timeout(timeout), cf: { cacheTtl: 600 } });
    if (!r.ok) throw new Error(url.split('/')[2] + ' answered ' + r.status);
    return r.text();
}
const wordsOf = (q) => q.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1);
const matches = (title, words) => { const t = title.toLowerCase(); return words.every((w) => t.includes(w)); };
const inYears = (y, f) => !y || ((!f.from || y >= f.from) && (!f.to || y <= f.to));

/* ---------- DSpace (Shodhganga, Shodhgangotri, eGyanKosh) ---------- */
async function dspace(site, q, f) {
    const p = new URLSearchParams({ query: q, rpp: String(ROWS), start: String(f.start), etal: '3' });
    if (f.from || f.to) { p.set('filtername', 'dateIssued'); p.set('filterquery', '[' + (f.from || 1900) + ' TO ' + (f.to || new Date().getFullYear()) + ']'); p.set('filtertype', 'equals'); }
    if (f.newest) { p.set('sort_by', 'dc.date.issued_dt'); p.set('order', 'desc'); } else { p.set('sort_by', 'score'); p.set('order', 'desc'); }
    const page = site + 'simple-search?' + p, html = await get(page);
    if (/anubis|making sure you(&#39;|')re not a bot|proof-of-work/i.test(html) && !/\/handle\//.test(html)) throw new Error('This site asked for a robot check, so results could not be read now');
    const total = (html.match(/Results\s+\d+\s*-\s*\d+\s+of\s+(\d+)/i) || [])[1];
    const items = [];
    for (const row of html.split(/<tr[\s>]/i).slice(1)) {
        const link = row.match(/<a[^>]+href="([^"]*\/handle\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
        if (!link) continue;
        const cells = row.split(/<td/i).slice(1).map((c) => text('<td' + c));
        const year = (cells.join(' ').match(/\b(1[89]\d\d|20\d\d)\b/) || [])[1];
        const people = [...row.matchAll(/<a[^>]+href="[^"]*(?:type=author|type=researcher|type=guide|author=)[^"]*"[^>]*>([\s\S]*?)<\/a>/gi)].map((m) => text(m[1])).filter(Boolean);
        const others = cells.filter((c) => c && c !== text(link[2]) && !/^\d{4}([-/]\d\d)*$/.test(c) && !/^\d+-\w+-\d+$/.test(c));
        items.push({ title: text(link[2]), url: abs(site, link[1]), year: year ? +year : null, by: (people.length ? people : others.slice(0, 1)).slice(0, 3).join('; ') });
    }
    return { total: total ? +total : items.length, items, page, more: total ? f.start + ROWS < +total : false };
}

/* ---------- NPTEL: the full course list (nptel.ac.in/course-index), searched by title ---------- */
async function cached(key, ttl, ctx, make) {
    const cache = caches.default, req = new Request('https://oer-helper.cache/' + key);
    const hit = await cache.match(req);
    if (hit) return hit.json();
    const data = await make();
    ctx.waitUntil(cache.put(req, new Response(JSON.stringify(data), { headers: { 'cache-control': 'public, max-age=' + ttl } })));
    return data;
}
async function nptel(q, f, ctx) {
    const list = await cached('nptel-v1', 43200, ctx, async () => {
        const html = await get('https://nptel.ac.in/course-index', 20000), seen = new Set(), out = [];
        for (const m of html.matchAll(/<a[^>]+href="(\/courses\/[\w-]+)(\?semester=(\w+))?"[^>]*>([\s\S]*?)<\/a>/gi)) {
            const t = text(m[4]).replace(/^\w{3} \d{4} · /, '');
            if (!t || seen.has(m[1] + (m[3] || ''))) continue;
            seen.add(m[1] + (m[3] || ''));
            out.push([t, m[1], m[3] || '']);
        }
        return out;
    });
    const words = wordsOf(q), all = list.filter(([t]) => matches(t, words));
    /* Same course with a new semester: keep one line, mark the semester. */
    const byPath = new Map();
    for (const [t, path, sem] of all) { const k = path; if (!byPath.has(k)) byPath.set(k, { title: t, url: 'https://nptel.ac.in' + path, year: null, by: 'NPTEL (IITs and IISc)', note: '' }); if (sem) byPath.get(k).note = 'Open for ' + sem.replace(/(\D+)(\d+)/, (a, m, y) => m[0].toUpperCase() + m.slice(1) + ' ' + y); }
    const items = [...byPath.values()];
    return { total: items.length, items: items.slice(f.start, f.start + ROWS), page: 'https://nptel.ac.in/courses#q=' + encodeURIComponent(q), more: f.start + ROWS < items.length };
}

/* ---------- SWAYAM: all courses (learn.swayam2.ac.in), with CEC, UGC (e-PG Pathshala) and IGNOU courses ---------- */
const COORD = { noc: 'NPTEL', cec: 'CEC', ugc: 'UGC / e-PG Pathshala', nou: 'IGNOU', ntr: 'NITTTR', imb: 'IIM Bangalore', aic: 'AICTE', ini: 'INI', arp: 'ARPIT', nce: 'NCERT', nos: 'NIOS' };
async function swayamList(ctx) {
    return cached('swayam-v1', 43200, ctx, async () => {
        const html = await get('https://learn.swayam2.ac.in/unique-courses', 25000), out = new Map();
        /* 1. Next.js data inside the page, if present */
        const next = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
        if (next) {
            const walk = (o) => {
                if (!o || typeof o !== 'object') return;
                if (Array.isArray(o)) return o.forEach(walk);
                const code = o.courseId || o.course_id || o.uniqueCourseId || o.id, title = o.title || o.courseName || o.name;
                if (typeof code === 'string' && /^[a-z]{3}\d\d_[a-z]{2}\d+$/i.test(code) && typeof title === 'string') out.set(code, [title, code, text(o.instructorName || o.professor || o.faculty || ''), text(o.instituteName || o.institute || ''), text(o.category || '')]);
                Object.values(o).forEach(walk);
            };
            try { walk(JSON.parse(next[1])); } catch (e) {}
        }
        /* 2. Course cards in the page */
        for (const m of html.matchAll(/href="\/uniquecourse\/([a-z]{3}\d\d_[a-z]{2}\d+)[^"]*"[\s\S]{0,1500}?<h3[^>]*>([\s\S]*?)<\/h3>/gi))
            if (!out.has(m[1])) out.set(m[1], [text(m[2]), m[1], '', '', '']);
        return [...out.values()];
    });
}
async function swayam(q, f, want, ctx) {
    const list = await swayamList(ctx), words = wordsOf(q);
    const pick = { cec: ['cec'], epgp: ['ugc'], ignou: ['nou'] }[want];
    let items = list.filter(([t, code]) => matches(t, words) && (!pick || pick.includes(code.slice(0, 3).toLowerCase())))
        .map(([t, code, who, inst]) => ({ title: t, url: 'https://learn.swayam2.ac.in/uniquecourse/' + code, year: 2000 + +code.slice(3, 5), by: [who, inst].filter(Boolean).join(', '), note: 'Course by ' + (COORD[code.slice(0, 3).toLowerCase()] || 'SWAYAM') }))
        .filter((x) => inYears(x.year, f));
    if (f.newest) items.sort((a, b) => b.year - a.year);
    return { total: items.length, items: items.slice(f.start, f.start + ROWS), page: 'https://swayam.gov.in/courses?search=' + encodeURIComponent(q), more: f.start + ROWS < items.length, note: list.length < 100 ? 'Only part of the SWAYAM list could be read' : '' };
}

/* ---------- NDLI (National Digital Library of India) ---------- */
async function ndli(kind, q, f) {
    const p = new URLSearchParams({ key: q });
    if (kind === 'he') { if (f.levels.includes('ug')) p.append('educationalLevel[]', 'ug'); if (f.levels.includes('pg')) p.append('educationalLevel[]', 'pg'); if (f.lang) p.append('inLanguage[]', f.lang); }
    if (kind === 'cd' && f.from && f.to && f.to - f.from <= 15) for (let y = f.to; y >= f.from; y--) p.append('examYear[]', String(y));
    if (f.start) p.set('page', String(Math.floor(f.start / 20) + 1));
    const page = 'https://www.ndl.gov.in/' + kind + '_search?' + p, html = await get(page);
    const items = [], seen = new Set();
    for (const m of html.matchAll(/<a[^>]+href="((?:https?:\/\/www\.ndl\.gov\.in)?\/(?:he|cd|re|se)_document\/[^"?]+)[^"]*"[^>]*>([\s\S]*?)<\/a>/gi)) {
        const t = text(m[2]);
        if (!t || seen.has(m[1])) continue;
        seen.add(m[1]);
        const after = html.slice(m.index, m.index + 2500), prov = text((after.match(/Content Provider:\s*<\/strong>([\s\S]*?)<\//i) || [])[1]);
        const date = (after.match(/Publication Date:\s*(\d{4})/i) || [])[1];
        items.push({ title: t, url: abs('https://www.ndl.gov.in/', m[1]), year: date ? +date : null, by: prov });
    }
    const total = (text(html).match(/([\d,]+)\s+resources found/i) || [])[1];
    if (!items.length) throw new Error('NDLI builds its results with JavaScript, so they could not be read here');
    return { total: total ? +total.replace(/,/g, '') : items.length, items: items.slice(0, ROWS), page, more: items.length >= ROWS };
}

/* ---------- e-Adhyayan (INFLIBNET e-books, WordPress search) ---------- */
async function wordpress(site, q, f) {
    const page = site + '?s=' + encodeURIComponent(q) + (f.start ? '&paged=' + (Math.floor(f.start / 10) + 1) : ''), html = await get(page);
    const items = [], seen = new Set();
    for (const m of html.matchAll(/<h[1-4][^>]*class="[^"]*(?:entry-title|post-title)[^"]*"[^>]*>\s*<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
        if (seen.has(m[1])) continue;
        seen.add(m[1]);
        items.push({ title: text(m[2]), url: abs(site, m[1]), year: null, by: 'INFLIBNET e-book' });
    }
    return { total: items.length, items, page, more: /class="[^"]*next[^"]*"/.test(html) };
}

/* ---------- Check: what a source sends back (for fixing problems) ---------- */
async function check(src, q) {
    const urls = { ndli: 'https://www.ndl.gov.in/he_search?key=' + encodeURIComponent(q), ndliexam: 'https://www.ndl.gov.in/cd_search?key=' + encodeURIComponent(q), swayam: 'https://learn.swayam2.ac.in/unique-courses', nptel: 'https://nptel.ac.in/course-index', eadhyayan: 'https://ebooks.inflibnet.ac.in/?s=' + encodeURIComponent(q), shodhganga: DSPACE.shodhganga + 'simple-search?query=' + encodeURIComponent(q), shodhgangotri: DSPACE.shodhgangotri + 'simple-search?query=' + encodeURIComponent(q), egyankosh: DSPACE.egyankosh + 'simple-search?query=' + encodeURIComponent(q) };
    const url = urls[src];
    if (!url) return { error: 'Use one of: ' + Object.keys(urls).join(', ') };
    const r = await fetch(url, { headers: { 'user-agent': UA } }), html = await r.text();
    return {
        url, status: r.status, length: html.length,
        scripts: [...html.matchAll(/<script[^>]+src="([^"]+)"/gi)].map((m) => m[1]).slice(0, 30),
        apiHints: [...new Set([...html.matchAll(/["'`](\/?[\w\-/.]*(?:api|search|ajax|result|graphql|json)[\w\-/.?=&]*)["'`]/gi)].map((m) => m[1]))].slice(0, 40),
        links: [...html.matchAll(/href="([^"]+)"/gi)].map((m) => m[1]).filter((h) => /document|handle|course/.test(h)).slice(0, 10),
        start: html.slice(0, 1500)
    };
}
