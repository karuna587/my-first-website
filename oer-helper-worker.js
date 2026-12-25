/* OER helper for the Chepauk Campus Library website (Cloudflare Worker, free plan).
   Your web page cannot read SWAYAM, NPTEL, NDLI, Shodhganga ... directly (the browsers block it).
   This small helper runs on Cloudflare, reads the public search pages of ONLY the Ministry of Education's higher-education schemes,
   and returns the results (title, author, year, link) to your OER page.
   Nothing is stored. Every result links back to the source's own page.

   Address:  https://<your-helper>.workers.dev/?src=shodhganga&q=library+science&from=2020&to=2026&newest=1&start=0
   Check:    https://<your-helper>.workers.dev/?check=ndli   (shows what the source sent, to fix problems) */

const ALLOWED_PAGE = '*';
const SITE = 'https://karuna587.github.io/my-first-website/';   // your website: extra sources are read from its content.json            // You may change this to 'https://karuna587.github.io'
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
            if (p.get('status')) return new Response(JSON.stringify(await status(ctx)), { headers: { ...cors, 'cache-control': 'no-store' } });
            const src = p.get('src') || '', q = (p.get('q') || '').trim().slice(0, 150);
            if (!q) return new Response(JSON.stringify({ ok: false, error: 'No search words' }), { headers: cors, status: 400 });
            const f = {
                from: num(p.get('from')), to: num(p.get('to')), newest: p.get('newest') === '1',
                start: Math.max(0, parseInt(p.get('start'), 10) || 0),
                levels: (p.get('lvl') || '').split(',').filter(Boolean), lang: p.get('lang') || '',
                subject: (p.get('subject') || '').trim().slice(0, 60)
            };
            /* Sources with their own search get the subject as extra search words. */
            const qs = f.subject ? q + ' ' + f.subject : q;
            let out;
            if (DSPACE[src]) out = await dspace(DSPACE[src], qs, f);
            else if (src === 'nptel') out = await nptel(q, f, ctx);
            else if (src === 'swayam' || src === 'ignou') out = await swayam(q, f, src, ctx);
            else if (src === 'ndli') out = await ndli('he', qs, f, '', p.get('token'));
            else if (src === 'ndliexam') out = await ndli('cd', qs, f, '', p.get('token'));
            else if (src === 'epgp') out = await ndli('he', qs, f, 'inflibnet_epgp', p.get('token'));
            else if (src === 'cec') out = await ndli('he', qs, f, 'cec', p.get('token'));
            else if (src === 'eadhyayan') out = await eadhyayan(q, f, ctx);
            else if (src === 'swayamprabha') out = await ndli('he', qs, f, 'swayamprabha', p.get('token'));
            else if (src === 'vlab') out = await vlab(q, f, ctx);
            else if (src === 'custom') out = await custom(parseInt(p.get('id'), 10), qs, f, ctx);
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
const abs = (base, href) => { try { return new URL(href.replace(/&amp;/g, '&'), base).href.replace(/^http:/, 'https:'); } catch (e) { return ''; } };
async function get(url, timeout = 12000) {
    const r = await fetch(url, { headers: { 'user-agent': UA, accept: 'text/html,application/json;q=0.9,*/*;q=0.8' }, signal: AbortSignal.timeout(timeout), cf: { cacheTtl: 600 } });
    if (!r.ok) throw new Error(url.split('/')[2] + ' answered ' + r.status);
    return r.text();
}
const wordsOf = (q) => q.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1);
const matches = (title, words) => { const t = title.toLowerCase(); return words.every((w) => t.includes(w)); };
const inYears = (y, f) => !y || ((!f.from || y >= f.from) && (!f.to || y <= f.to));

/* Subject for sources searched by title: the subject must be in the title, the source's subject, or (NPTEL) its discipline. */
const NPTEL_DISC = { commerce: ['110'], management: ['110'], economics: ['109', '110'], english: ['109'], tamil: ['109'], hindi: ['109'], history: ['109'], 'political science': ['109'], sociology: ['109'],
    psychology: ['109'], philosophy: ['109'], education: ['109', '127'], 'library and information science': ['109'], law: ['129'], mathematics: ['111'], statistics: ['111'], physics: ['115'], chemistry: ['104'],
    botany: ['102'], zoology: ['102'], biotechnology: ['102'], 'computer science': ['106'], geography: ['105', '109'], 'civil engineering': ['105'], 'mechanical engineering': ['112'], 'electrical engineering': ['108'] };
/* NPTEL course numbers start with the discipline. */
const NPTEL_NAME = { 101: 'Aerospace Engineering', 102: 'Biotechnology', 103: 'Chemical Engineering', 104: 'Chemistry', 105: 'Civil Engineering', 106: 'Computer Science', 107: 'Engineering Design',
    108: 'Electrical Engineering', 109: 'Humanities and Social Sciences', 110: 'Management', 111: 'Mathematics', 112: 'Mechanical Engineering', 113: 'Metallurgy and Material Science',
    114: 'Ocean Engineering', 115: 'Physics', 116: 'Textile Engineering', 117: 'Electronics and Communication', 126: 'Agriculture' };
const hasSubject = (subject, ...texts) => { const w = wordsOf(subject); return !w.length || texts.some((t) => matches(String(t || ''), w)); };

/* ---------- DSpace (Shodhganga, Shodhgangotri, eGyanKosh) ---------- */
async function dspace(site, q, f) {
    const p = new URLSearchParams({ query: q, rpp: String(ROWS), start: String(f.start), etal: '3' });
    if (f.from || f.to) { p.set('filtername', 'dateIssued'); p.set('filterquery', '[' + (f.from || 1900) + ' TO ' + (f.to || new Date().getFullYear()) + ']'); p.set('filtertype', 'equals'); }
    if (f.newest) { p.set('sort_by', 'dc.date.issued_dt'); p.set('order', 'desc'); } else { p.set('sort_by', 'score'); p.set('order', 'desc'); }
    const page = site + 'simple-search?' + p, html = await get(page, 25000);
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
    const words = wordsOf(q), disc = NPTEL_DISC[(f.subject || '').toLowerCase()] || [];
    const all = list.filter(([t, path]) => matches(t, words) && (!f.subject || hasSubject(f.subject, t) || disc.includes((path.match(/\/courses\/(\d{3})/) || [])[1])));
    /* Same course with a new semester: keep one line, mark the semester. */
    const byPath = new Map();
    for (const [t, path, sem] of all) { const k = path; if (!byPath.has(k)) byPath.set(k, { title: t, url: 'https://nptel.ac.in' + path, year: null, by: 'NPTEL (IITs and IISc)', note: '', subject: NPTEL_NAME[(path.match(/\/courses\/(\d{3})/) || [])[1]] || '' }); if (sem) byPath.get(k).note = 'Open for ' + sem.replace(/(\D+)(\d+)/, (a, m, y) => m[0].toUpperCase() + m.slice(1) + ' ' + y); }
    const items = [...byPath.values()];
    return { total: items.length, items: items.slice(f.start, f.start + ROWS), page: 'https://nptel.ac.in/courses#q=' + encodeURIComponent(q), more: f.start + ROWS < items.length };
}

/* ---------- SWAYAM: all courses (learn.swayam2.ac.in), with CEC, UGC (e-PG Pathshala) and IGNOU courses ---------- */
const COORD = { noc: 'NPTEL', cec: 'CEC', ugc: 'UGC / e-PG Pathshala', nou: 'IGNOU', ntr: 'NITTTR', imb: 'IIM Bangalore', aic: 'AICTE', ini: 'INI', arp: 'ARPIT', nce: 'NCERT', nos: 'NIOS' };
async function swayamList(ctx) {
    return cached('swayam-v2', 43200, ctx, async () => {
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
        for (const m of html.matchAll(/href="\/uniquecourse\/([a-z]{3}\d\d_[a-z]{2}\d+)[^"]*"[\s\S]{0,8000}?<h3[^>]*>([\s\S]*?)<\/h3>/gi))
            if (!out.has(m[1])) out.set(m[1], [text(m[2]), m[1], '', '', '']);
        const cats = {};
        for (const m of html.matchAll(/href="\/uniquecourse\/([a-z]{3}\d\d_[a-z]{2}\d+)\?([^"]+)"/gi)) cats[m[1].toLowerCase()] = [...new URLSearchParams(m[2].replace(/&amp;/g, '&')).getAll('categories')].join(', ');
        /* 3. Course data streamed inside the page (Next.js), read around each course code */
        const flat = html.replace(/\\\\/g, '\\').replace(/\\"/g, '"');
        const codeRe = /"([a-z]{3}\d\d_[a-z]{2}\d+)"/gi;
        let m;
        while ((m = codeRe.exec(flat))) {
            const code = m[1].toLowerCase();
            if (out.has(code) && out.get(code)[2]) continue;
            const a = flat.lastIndexOf('{', m.index), from = Math.max(0, m.index - 900), win = flat.slice(from, m.index + 900);
            const pairs = [...win.matchAll(/"([A-Za-z_]+)"\s*:\s*"((?:[^"\\]|\\.){2,300})"/g)].map((x) => ({ k: x[1], v: x[2], at: from + x.index }));
            const near = (re) => pairs.filter((x) => re.test(x.k) && !/^https?:|^\/|\.(png|jpe?g|webp)$/i.test(x.v)).sort((x, y) => Math.abs(x.at - m.index) - Math.abs(y.at - m.index))[0];
            const t = near(/^(title|course_?name|courseTitle|name)$/i);
            if (!t) continue;
            const who = near(/instructor|professor|faculty|teacher|coordinator_?name/i), inst = near(/institut|universit|college|host/i), cat = near(/categor|discipline|subject/i);
            out.set(code, [text(t.v), code, who ? text(who.v) : '', inst ? text(inst.v) : '', cat ? text(cat.v) : (cats[code] || '')]);
        }
        for (const [code, row] of out) if (!row[4] && cats[code]) row[4] = cats[code];
        return [...out.values()];
    });
}
async function swayam(q, f, want, ctx) {
    const list = await swayamList(ctx), words = wordsOf(q);
    const pick = { cec: ['cec'], epgp: ['ugc'], ignou: ['nou'] }[want];
    let items = list.filter(([t, code, , , cat]) => matches(t, words) && hasSubject(f.subject, t, cat) && (!pick || pick.includes(code.slice(0, 3).toLowerCase())))
        .map(([t, code, who, inst, cat]) => ({ title: t, url: 'https://learn.swayam2.ac.in/uniquecourse/' + code, year: 2000 + +code.slice(3, 5), by: [who, inst].filter(Boolean).join(', '), subject: cat || '', note: 'Course by ' + (COORD[code.slice(0, 3).toLowerCase()] || 'SWAYAM') }))
        .filter((x) => inYears(x.year, f));
    if (f.newest) items.sort((a, b) => b.year - a.year);
    return { total: items.length, items: items.slice(f.start, f.start + ROWS), page: 'https://swayam.gov.in/courses?search=' + encodeURIComponent(q), more: f.start + ROWS < items.length, note: list.length < 100 ? 'Only part of the SWAYAM list could be read' : '' };
}

/* ---------- NDLI (National Digital Library of India): its own search service /ajax/doc-search.php ---------- */
async function ndli(kind, q, f, provider, token) {
    const filters = {};
    if (kind === 'he') {
        const lv = f.levels.filter((l) => l === 'ug' || l === 'pg');
        if (lv.length) filters.educationalLevel = lv;
        if (f.lang) filters.inLanguage = [f.lang];
        if (provider) filters.sourceOrganization = [provider];
    }
    if (kind === 'cd' && f.from && f.to && f.to - f.from <= 15) { filters.examYear = []; for (let y = f.to; y >= f.from; y--) filters.examYear.push(String(y)); }
    const page = 'https://www.ndl.gov.in/' + kind + '_search?' + new URLSearchParams({ key: q }) + Object.entries(filters).map(([k, vs]) => vs.map((v) => '&' + k + '%5B%5D=' + encodeURIComponent(v)).join('')).join('');
    const body = JSON.stringify({ pageToken: token || null, filters, last: null, domain: kind, template: 'list', key: q });
    const ask = async (cookie) => {
        const r = await fetch('https://www.ndl.gov.in/ajax/doc-search.php', { method: 'POST', body, signal: AbortSignal.timeout(20000),
            headers: { 'user-agent': UA, 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'XMLHttpRequest', referer: page, origin: 'https://www.ndl.gov.in', ...(cookie ? { cookie } : {}) } });
        const t = await r.text();
        try { return JSON.parse(t); } catch (e) { return null; }
    };
    let data = await ask('');
    if (!data || !Array.isArray(data.docs)) {
        const r = await fetch(page, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(15000) });
        const cookie = (r.headers.getSetCookie ? r.headers.getSetCookie() : [r.headers.get('set-cookie') || '']).map((c) => c.split(';')[0]).filter(Boolean).join('; ');
        data = await ask(cookie);
    }
    if (!data || !Array.isArray(data.docs)) throw new Error('NDLI did not answer the search');
    const html = data.docs.join(''), items = [], seen = new Set();
    const parts = html.split(/(?=<a[^>]+href="(?:https?:\/\/www\.ndl\.gov\.in)?\/(?:he|cd|re|se)_document\/)/i);
    for (const part of parts) {
        const m = part.match(/^<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
        if (!m) continue;
        const url = abs('https://www.ndl.gov.in/', m[1]).replace(/\?.*$/, ''), title = text(m[2]);
        if (!title) { continue; }
        if (seen.has(url)) continue;
        seen.add(url);
        const prov = text((part.match(/Content Provider:\s*<\/strong>([\s\S]*?)<\/(?:div|span|p)/i) || [])[1]);
        const date = (part.match(/Publication Date:\s*(\d{4})/i) || part.match(/title="Publication Date:\s*(\d{4})/i) || [])[1];
        const level = text((part.match(/Educational Level"[^>]*>(?:<\/[^>]+>)?\s*([^<]+)/i) || [])[1]);
        items.push({ title, url, year: date ? +date : null, by: prov, note: level });
    }
    const total = (text(data.msg || '').match(/([\d,]+)\s+resources?/i) || [])[1];
    return { total: total ? +total.replace(/,/g, '') : items.length, items, page, more: !!data.pageToken, next: data.pageToken || null };
}

/* ---------- e-Adhyayan (INFLIBNET e-books): all subject lists, searched by title, author and subject ---------- */
async function eadhyayan(q, f, ctx) {
    const base = 'https://ebooks.inflibnet.ac.in/eadhyayan/';
    const books = await cached('eadhyayan-v1', 86400, ctx, async () => {
        const home = await get(base, 20000), out = new Map();
        const genres = [...home.matchAll(/href="([^"]*\/eadhyayan\/site\/genre\?id=[^"]+)"[^>]*>[^<(]*\((\d+)\)/gi)].filter((g) => +g[2] > 0).map((g) => abs(base, g[1]));
        for (let i = 0; i < genres.length; i += 6) {
            const pages = await Promise.all(genres.slice(i, i + 6).map((u) => get(u.replace(/ /g, '%20'), 20000).catch(() => '')));
            for (const html of pages) for (const card of html.split(/<h5/i).slice(1)) {
                const title = text((card.match(/^[^>]*>([\s\S]*?)<\/h5>/i) || [])[1]);
                const link = (card.match(/href="([^"]*\/site\/get_url\/\d+)"/i) || [])[1];
                if (!title || !link) continue;
                const author = text((card.match(/Author\s*:\s*<\/[^>]+>\s*<[^>]+>([\s\S]*?)<\//i) || [])[1]);
                const subject = text((card.match(/Subject\s*:\s*<\/[^>]+>\s*<[^>]+>([\s\S]*?)<\//i) || [])[1]);
                out.set(link, [title, abs(base, link), author, subject]);
            }
        }
        return [...out.values()];
    });
    const words = wordsOf(q);
    const items = books.filter(([t, , a, s]) => matches(t + ' ' + a + ' ' + s, words) && hasSubject(f.subject, t, s)).map(([t, url, a, s]) => ({ title: t, url, year: null, by: a, note: 'e-Book', subject: s || '' }));
    return { total: items.length, items: items.slice(f.start, f.start + ROWS), page: base, more: f.start + ROWS < items.length };
}


/* ---------- Virtual Labs (Ministry of Education, NMEICT): all labs from the subject-area pages, searched by name and subject ---------- */
const VLAB_AREAS = ['electronics-and-communications', 'computer-science-and-engineering', 'electrical-engineering', 'mechanical-engineering', 'chemical-engineering',
    'biotechnology-and-biomedical-engineering', 'civil-engineering', 'physical-sciences', 'chemical-sciences', 'design-engineering-and-interdisciplinary', 'mathematics'];
async function vlabList(ctx) {
    return cached('vlab-v1', 86400, ctx, async () => {
        const out = new Map();
        const pages = await Promise.all(VLAB_AREAS.map((a) => get('https://www.vlab.co.in/broad-area-' + a, 20000).then((h) => [a, h]).catch(() => [a, ''])));
        for (const [a, html] of pages) {
            const area = text((html.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i) || [])[1]) || a.replace(/-/g, ' ');
            const cards = [...html.matchAll(/<a[^>]+href="([^"]+)"[^>]*>\s*<h4[^>]*>([\s\S]*?)<\/h4>\s*<\/a>/gi)];
            for (let i = 0; i < cards.length; i++) {
                const url = abs('https://www.vlab.co.in/', cards[i][1]), name = text(cards[i][2]);
                if (!/vlabs?\.(ac|co)\.in/i.test(url) || /^(IIT|IIIT|NIT|AMRITA|DAYALBAGH|COEP)\b/i.test(name) || out.has(url)) continue;
                /* The institute is the next heading that holds a link. */
                const after = html.slice(cards[i].index + cards[i][0].length, cards[i].index + cards[i][0].length + 3000);
                const inst = text((after.match(/<h4[^>]*>\s*<a[^>]*>([\s\S]*?)<\/a>\s*<\/h4>/i) || [])[1]);
                out.set(url, [name, url, inst, area]);
            }
        }
        return [...out.values()];
    });
}
async function vlab(q, f, ctx) {
    const labs = await vlabList(ctx), words = wordsOf(q);
    const items = labs.filter(([n, , i, a]) => matches(n + ' ' + a, words) && hasSubject(f.subject, n, a))
        .map(([n, url, i, a]) => ({ title: n, url, year: null, by: i ? i.replace(/\b\w+/g, (w) => w.length > 4 ? w[0] + w.slice(1).toLowerCase() : w) : 'Virtual Labs', note: 'Virtual lab', subject: a }));
    return { total: items.length, items: items.slice(f.start, f.start + ROWS), page: 'https://www.vlab.co.in/', more: f.start + ROWS < items.length };
}

/* ---------- Sources the library adds in the Admin Portal (content.json → oer.sources) ---------- */
async function siteSources(ctx) {
    return cached('site-sources-v1', 300, ctx, async () => {
        const c = JSON.parse(await get(SITE + 'content.json?t=' + Math.floor(Date.now() / 300000), 15000));
        return ((c.oer && c.oer.sources) || []).map((x) => ({ name: String(x.name || ''), search: String(x.search || ''), home: String(x.home || '') }));
    });
}
async function custom(id, q, f, ctx) {
    const list = await siteSources(ctx), x = list[id];
    if (!x || !/^https:\/\/[^/]+\/.*\{q\}/.test(x.search)) throw new Error('This source has no search address with {q}');
    /* DSpace repositories (address has simple-search): read them like eGyanKosh. */
    if (/\/simple-search\?/.test(x.search)) return dspace(x.search.split('simple-search')[0], q, f);
    const page = x.search.split('{q}').join(encodeURIComponent(q)), html = await get(page, 20000);
    const host = new URL(page).host, words = wordsOf(q), items = [], seen = new Set();
    for (const m of html.matchAll(/<a[^>]+href="([^"#]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
        const t = text(m[2]), url = abs(page, m[1]);
        if (t.length < 12 || seen.has(url) || !url.startsWith('https://') || new URL(url).host !== host) continue;
        if (!words.some((w) => t.toLowerCase().includes(w))) continue;
        seen.add(url);
        items.push({ title: t, url, year: +((t.match(/\b(19[5-9]\d|20[0-4]\d)\b/) || [])[1] || 0) || null, by: x.name });
    }
    return { total: items.length, items: items.slice(f.start, f.start + ROWS), page, more: f.start + ROWS < items.length };
}

/* ---------- Status: is each source working now? (Admin Portal) ---------- */
async function status(ctx) {
    const f = { from: 0, to: 0, newest: false, start: 0, levels: [], lang: '' }, q = 'library';
    const tests = [
        ['SWAYAM', () => swayam(q, f, 'swayam', ctx)], ['NPTEL', () => nptel(q, f, ctx)], ['SWAYAM Prabha (via NDLI)', () => ndli('he', q, f, 'swayamprabha')],
        ['NDLI', () => ndli('he', q, f, '')], ['NDLI exam papers', () => ndli('cd', 'reasoning', f, '')], ['e-PG Pathshala (via NDLI)', () => ndli('he', q, f, 'inflibnet_epgp')],
        ['e-Adhyayan', () => eadhyayanCount()], ['Virtual Labs', () => vlabCount()], ['Shodhganga', () => dspace(DSPACE.shodhganga, q, f)], ['Shodhgangotri', () => dspace(DSPACE.shodhgangotri, q, f)]
    ];
    let extra = [];
    try { extra = (await siteSources(ctx)).map((x, i) => [x.name + ' (added)', () => (/\{q\}/.test(x.search) ? custom(i, q, f, ctx) : ping(x.home))]); } catch (e) {}
    const results = await Promise.all(tests.concat(extra).map(async ([name, run]) => {
        const t0 = Date.now();
        try {
            const r = await run();
            const n = r.total || 0;
            return { name, ok: r.web ? r.ok : n > 0, total: n, ms: Date.now() - t0, note: r.web ? (r.ok ? 'Website opens' : 'Website did not open (' + r.code + ')') : (n > 0 ? '' : 'Answered, but found nothing') };
        } catch (e) { return { name, ok: false, total: 0, ms: Date.now() - t0, note: String(e && e.message || e) }; }
    }));
    return { ok: true, checkedAt: new Date().toISOString(), word: q, results };
}
/* Quick test for e-Adhyayan: read its subject list and add up the books (a full read needs too many requests for one check). */
async function vlabCount() {
    const html = await get('https://www.vlab.co.in/broad-area-physical-sciences', 15000);
    return { total: [...html.matchAll(/vlabs\.ac\.in[^"]*"[^>]*>\s*<h4/gi)].length };
}
async function eadhyayanCount() {
    const home = await get('https://ebooks.inflibnet.ac.in/eadhyayan/', 15000);
    const total = [...home.matchAll(/\/eadhyayan\/site\/genre\?id=[^"]+"[^>]*>[^<(]*\((\d+)\)/gi)].reduce((n, m) => n + +m[1], 0);
    return { total };
}
async function ping(url) {
    try { const r = await fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(15000), redirect: 'follow' }); return { web: true, ok: r.status < 400 || r.status === 401 || r.status === 403, code: r.status }; }
    catch (e) { return { web: true, ok: false, code: 'no answer' }; }
}

/* ---------- Check: what a source sends back (for fixing problems) ---------- */
async function check(src, q) {
    const urls = { ndli: 'https://www.ndl.gov.in/he_search?key=' + encodeURIComponent(q), ndliexam: 'https://www.ndl.gov.in/cd_search?key=' + encodeURIComponent(q), swayam: 'https://learn.swayam2.ac.in/unique-courses', nptel: 'https://nptel.ac.in/course-index', eadhyayan: 'https://ebooks.inflibnet.ac.in/eadhyayan/', shodhganga: DSPACE.shodhganga + 'simple-search?query=' + encodeURIComponent(q), shodhgangotri: DSPACE.shodhgangotri + 'simple-search?query=' + encodeURIComponent(q), egyankosh: DSPACE.egyankosh + 'simple-search?query=' + encodeURIComponent(q) };
    const url = urls[src];
    if (!url) return { error: 'Use one of: ' + Object.keys(urls).join(', ') };
    const r = await fetch(url, { headers: { 'user-agent': UA } }), html = await r.text();
    return {
        url, status: r.status, length: html.length,
        scripts: [...html.matchAll(/<script[^>]+src="([^"]+)"/gi)].map((m) => m[1]).slice(0, 30),
        apiHints: [...new Set([...html.matchAll(/["'`](\/?[\w\-/.]*(?:api|search|ajax|result|graphql|json)[\w\-/.?=&]*)["'`]/gi)].map((m) => m[1]))].slice(0, 40),
        links: [...html.matchAll(/href="([^"]+)"/gi)].map((m) => m[1]).filter((h) => /document|handle|course/.test(h)).slice(0, 10),
        start: html.slice(0, 1500),
        around: (() => { const i = html.indexOf('nou21_lb07', 200000); return i > 0 ? html.slice(i - 1200, i + 1200) : ''; })()
    };
}
