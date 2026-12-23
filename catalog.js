/* Library Catalog search.
   CatalogBuild turns the rows of a SOUL Excel or CSV file into catalog.json (used by the Admin Portal).
   CatalogSearch looks through catalog.json in the visitor's browser and shows the books under the search box. */
(function () {
    'use strict';

    /* ---------- Shared helpers ---------- */
    const STATUS = {
        AV: 'Available', IS: 'Issued', BI: 'At binding', IP: 'Being processed', LO: 'Lost', MI: 'Missing',
        WI: 'Withdrawn', RE: 'Reserved', OR: 'On order', DA: 'Damaged', TR: 'In transit'
    };
    const statusCode = (s) => {
        s = String(s || '').trim();
        if (!s) return 'AV';
        const up = s.toUpperCase();
        if (STATUS[up]) return up;
        const low = s.toLowerCase();
        const found = Object.keys(STATUS).find((k) => STATUS[k].toLowerCase() === low);
        if (found) return found;
        if (/^avail/.test(low)) return 'AV';
        if (/^(issue|on loan|loan|checked)/.test(low)) return 'IS';
        return up.slice(0, 20);
    };
    /* Lower case, no accents, only letters and numbers. Tamil letters are kept. */
    function norm(s) {
        return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
            .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
    }

    /* ---------- Building catalog.json from the Excel rows ---------- */
    const COLUMNS = {
        title: ['title', 'booktitle', 'titleofthebook'],
        author: ['author', 'authors', 'mainauthor', 'authorname'],
        edition: ['edition', 'edn'],
        publisher: ['publisher', 'publishername'],
        place: ['publisherplace', 'placeofpublication', 'place', 'pubplace', 'publicationplace'],
        year: ['year', 'yearofpublication', 'pubyear', 'publicationyear', 'yearofpub'],
        isbn: ['isbn', 'isbnno', 'isbnnumber'],
        callNo: ['callno', 'callnumber', 'classno', 'classnumber'],
        collection: ['collectiontype', 'collection'],
        subject: ['subject', 'subjects', 'department'],
        status: ['status', 'bookstatus', 'availability'],
        acc: ['accessionno', 'accno', 'accessionnumber', 'accession']
    };
    /* RecID, Price and DateofAcq are never put on the website. */
    const ORDER = ['title', 'author', 'edition', 'publisher', 'place', 'year', 'isbn', 'callNo', 'collection', 'subject', 'status', 'acc'];

    /* Removes the / : , . marks that catalogue records put at the end of each part. */
    function tidy(v) {
        if (v === null || v === undefined || typeof v === 'object') return '';
        let s = String(v).replace(/\s+/g, ' ').trim();
        s = s.replace(/\s+([,;:])/g, '$1').replace(/^[\s\/:;,.=]+/, '').replace(/(\s+\.|[\s\/:;,=])+$/, '').trim();
        return /^[\s.\/:;,=-]*$/.test(s) ? '' : s;
    }
    function ordinal(n) {
        const t = n % 100, e = n % 10;
        return n + (t > 10 && t < 14 ? 'th' : e === 1 ? 'st' : e === 2 ? 'nd' : e === 3 ? 'rd' : 'th') + ' ed.';
    }
    const CLEAN = {
        edition: (v) => { const s = tidy(v); return /^\d{1,2}$/.test(s) && +s > 0 ? ordinal(+s) : s; },
        isbn: (v) => { const s = tidy(v); return /^\d{9}$/.test(s) ? '0' + s : s; },
        place: (v) => { const s = tidy(v); return /^\d{4}-\d\d-\d\d/.test(s) ? '' : s; },
        status: (v) => statusCode(v)
    };

    function build(headers, rows) {
        const plain = (h) => String(h || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        const where = {};
        headers.forEach((h, i) => {
            const name = plain(h);
            const key = Object.keys(COLUMNS).find((k) => COLUMNS[k].includes(name));
            if (key && where[key] === undefined) where[key] = i;
        });
        if (where.title === undefined) throw new Error('The first row must have a “Title” heading.');
        const groups = new Map();
        let copies = 0;
        rows.forEach((row) => {
            const rec = {};
            ORDER.forEach((k) => { rec[k] = where[k] === undefined ? '' : (CLEAN[k] || tidy)(row[where[k]]); });
            if (!rec.title) return;
            copies++;
            /* Copies of the same book are shown together. */
            const key = [rec.title, rec.author, rec.edition, rec.publisher, rec.callNo].map(norm).join('|');
            const old = groups.get(key);
            if (old) { old.status.push(rec.status); old.acc.push(rec.acc); } else groups.set(key, { ...rec, status: [rec.status], acc: [rec.acc] });
        });
        if (!copies) throw new Error('No books were found below the headings.');
        const used = ORDER.filter((k) => k === 'status' || [...groups.values()].some((r) => k === 'acc' ? r.acc.some(Boolean) : r[k]));
        const list = [...groups.values()].sort((a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }));
        return {
            updated: new Date().toISOString(),
            copies: copies,
            fields: used,
            rows: list.map((r) => used.map((k) => k === 'status' ? r.status.join(',') : k === 'acc' ? r.acc.join(',') : r[k]))
        };
    }
    window.CatalogBuild = { build: build, statusName: (c) => STATUS[c] || c };

    /* ---------- Searching (website only) ---------- */
    /* 20 books on each page of results. */
    const PAGE_SIZE = 20;
    const SMALL = /^(a|an|and|the|of|in|on|for|to|by|with|from|at|as|or|is)$/;
    let data = null, loading = null, loadedFrom = null;
    let last = null; // the latest search, so sorting and pages can be changed

    function prepare(json) {
        const f = json.fields, at = (k) => f.indexOf(k);
        const books = json.rows.map((row) => {
            const b = {};
            f.forEach((k, i) => { b[k] = row[i] || ''; });
            b.status = (b.status || 'AV').split(',');
            b.acc = b.acc ? b.acc.split(',') : [];
            b.free = b.status.filter((s) => s === 'AV').length;
            b.T = ' ' + norm(b.title) + ' ';
            b.A = ' ' + norm(b.author) + ' ';
            b.P = ' ' + norm(b.publisher) + ' ';
            b.S = ' ' + norm(b.subject) + ' ';
            b.C = String(b.callNo || '').toLowerCase().replace(/\s+/g, '');
            b.I = String(b.isbn || '').toLowerCase().replace(/[^0-9x]/g, '');
            b.K = ' ' + norm([b.title, b.author, b.publisher, b.place, b.edition, b.year, b.callNo, b.collection, b.subject, b.acc.join(' ')].join(' ')) + ' ' + b.I + ' ';
            return b;
        });
        return { books: books, updated: json.updated, has: (k) => at(k) >= 0 };
    }

    function load() {
        const draft = window.parent !== window && window.parent.catalogDraftText ? window.parent.catalogDraftText() : null;
        if (draft) {
            if (loadedFrom !== draft) { data = prepare(JSON.parse(draft)); loadedFrom = draft; }
            return Promise.resolve(data);
        }
        if (data && loadedFrom === 'site') return Promise.resolve(data);
        loading = loading || fetch('catalog.json?v=' + encodeURIComponent(CatalogSearch.version || '1'))
            .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
            .then((json) => { data = prepare(json); loadedFrom = 'site'; return data; })
            .catch((e) => { loading = null; throw e; });
        return loading;
    }

    /* Which part of the record a filter name looks in. */
    function fieldFor(filter) {
        const f = String(filter || '').toLowerCase().replace(/[^a-z]/g, '');
        if (/title/.test(f)) return 'title';
        if (/author|writer/.test(f)) return 'author';
        if (/publisher/.test(f)) return 'publisher';
        if (/isbn|issn/.test(f)) return 'isbn';
        if (/call|class/.test(f)) return 'callNo';
        if (/acc/.test(f)) return 'acc';
        if (/subject|department/.test(f)) return 'subject';
        return 'keyword';
    }

    function find(words, field) {
        const books = data.books;
        if (field === 'isbn') {
            const q = words.toLowerCase().replace(/[^0-9x]/g, '');
            return q ? books.filter((b) => b.I.includes(q)) : [];
        }
        if (field === 'callNo') {
            const q = words.toLowerCase().replace(/\s+/g, '');
            const start = books.filter((b) => b.C.startsWith(q));
            return start.length ? start : books.filter((b) => b.C.includes(q));
        }
        if (field === 'acc') {
            const q = words.trim().toLowerCase();
            return books.filter((b) => b.acc.some((a) => a.toLowerCase() === q));
        }
        let list = norm(words).split(' ').filter(Boolean);
        const main = list.filter((w) => !SMALL.test(w));
        if (main.length) list = main;
        if (!list.length) return [];
        const hay = { title: 'T', author: 'A', publisher: 'P', subject: 'S' }[field] || 'K';
        return books.filter((b) => list.every((w) => b[hay].includes(' ' + w)));
    }

    const NAMES = { keyword: 'all fields', title: 'Title', author: 'Author', publisher: 'Publisher', isbn: 'ISBN', callNo: 'Call No.', acc: 'Accession No.', subject: 'Subject' };

    function run(words, filter) {
        let field = fieldFor(filter), note = '';
        showMessage('Searching the Library Catalog…');
        return load().then(() => {
            if ((field === 'acc' || field === 'subject') && !data.has(field)) { note = NAMES[field] + ' is not in the catalog yet, so all fields were searched.'; field = 'keyword'; }
            let found = find(words, field);
            if (!found.length && field !== 'keyword' && field !== 'isbn' && field !== 'acc') {
                const wider = find(words, 'keyword');
                if (wider.length) { note = 'Nothing was found in ' + NAMES[field] + ', so all fields were searched.'; found = wider; field = 'keyword'; }
            }
            last = { words: words, field: field, note: note, all: found, sort: 'title', onlyFree: false, page: 0 };
            draw();
        }).catch(() => showMessage('The Library Catalog could not load. Please check your internet connection and try again.'));
    }

    /* ---------- Showing the results ---------- */
    const box = () => document.getElementById('searchResults');
    function el(tag, cls, text) {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text !== undefined) n.textContent = text;
        return n;
    }
    function head(message) {
        const h = el('div', 'results-head'), p = el('p', '', '');
        if (typeof message === 'string') p.textContent = message; else p.append(...message);
        h.append(p);
        return h;
    }
    function showMessage(text) {
        const b = box();
        b.replaceChildren(head(text));
        b.hidden = false;
    }
    /* Puts <mark> around the searched words. */
    function marked(text, words) {
        const frag = document.createDocumentFragment();
        const list = norm(words).split(' ').filter((w) => w.length > 1 && !SMALL.test(w));
        if (!list.length || !text) { frag.append(text || ''); return frag; }
        const esc = list.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length);
        const re = new RegExp('(^|[^\\p{L}\\p{N}])(' + esc.join('|') + ')', 'giu');
        let at = 0, m;
        while ((m = re.exec(text))) {
            const start = m.index + m[1].length;
            frag.append(text.slice(at, start), el('mark', '', m[2]));
            at = start + m[2].length;
        }
        frag.append(text.slice(at));
        return frag;
    }
    const kind = (b) => b.free ? 'yes' : b.status.includes('IS') ? 'out' : 'no';
    function statusText(b) {
        const n = b.status.length, onShelf = b.free;
        if (n === 1) return CatalogBuild.statusName(b.status[0]);
        return onShelf ? onShelf + ' of ' + n + ' available' : 'All ' + n + ' ' + (b.status.every((s) => s === 'IS') ? 'issued' : 'not available');
    }
    /* A cover drawn from the title, because the catalog has no cover pictures. */
    function cover(b) {
        let hue = 0;
        for (const ch of b.title) hue = (hue * 31 + ch.charCodeAt(0)) % 360;
        const c = el('div', 'cat-cover');
        c.style.setProperty('--h', hue);
        c.setAttribute('aria-hidden', 'true');
        c.append(el('span', '', b.title.length > 70 ? b.title.slice(0, 68) + '…' : b.title));
        return c;
    }
    /* Book information, shown when the title is clicked. */
    function details(b) {
        const card = el('div', 'cat-card'), info = el('div', 'cat-info');
        info.append(el('p', 'cat-kicker', 'Book details'), el('h3', '', b.title));
        if (b.author) info.append(el('p', 'cat-by', 'by ' + b.author));
        const meta = [b.edition, [b.place, b.publisher].filter(Boolean).join(': '), b.year, b.isbn ? 'ISBN ' + b.isbn : ''].filter(Boolean).join(' · ');
        if (meta) info.append(el('p', 'cat-meta', meta));
        const facts = el('div', 'cat-facts');
        const fact = (label, value) => { const f = el('div'); f.append(el('small', '', label), value); facts.append(f); };
        if (b.callNo) fact('Call No.', el('b', '', b.callNo));
        fact('Copies', el('b', '', String(b.status.length)));
        fact('Status', el('span', 'cat-status ' + kind(b), statusText(b)));
        info.append(facts);
        if (b.status.length > 1 || b.acc.some(Boolean)) {
            const list = el('ul', 'cat-copies');
            b.status.forEach((s, i) => {
                const li = el('li', '', (b.status.length > 1 ? 'Copy ' + (i + 1) + ': ' : '') + CatalogBuild.statusName(s) + (b.acc[i] ? ' (Acc. No. ' + b.acc[i] + ')' : ''));
                li.dataset.s = s === 'AV' ? 'yes' : s === 'IS' ? 'out' : 'no';
                list.append(li);
            });
            info.append(list);
        }
        const extra = [b.collection ? 'Collection: ' + b.collection : '', b.subject ? 'Subject: ' + b.subject : ''].filter(Boolean).join(' · ');
        if (extra) info.append(el('p', 'cat-meta', extra));
        card.append(cover(b), info);
        return card;
    }
    function item(b) {
        const li = el('li', 'cat-item');
        const body = el('div', 'cat-body');
        const title = el('button', 'cat-title');
        title.type = 'button';
        title.setAttribute('aria-expanded', 'false');
        title.append(marked(b.title, last.words), b.edition ? el('span', 'cat-ed', ' · ' + b.edition) : '');
        const lines = el('div', 'cat-lines');
        const by = [b.author, [b.place, b.publisher].filter(Boolean).join(': ')].filter(Boolean);
        if (by.length) { const a = el('div', 'cat-author'); a.append(marked(by.join(' · '), last.words)); lines.append(a); }
        if (b.callNo) { const c = el('div', 'cat-codes'); c.append('Call No. ', el('b', '', b.callNo)); lines.append(c); }
        body.append(title, lines);
        const more = details(b);
        more.hidden = true;
        title.addEventListener('click', () => {
            more.hidden = !more.hidden;
            title.setAttribute('aria-expanded', String(!more.hidden));
        });
        li.append(body, more);
        return li;
    }
    function sorted() {
        let list = last.onlyFree ? last.all.filter((b) => b.free) : last.all.slice();
        const by = (k) => (a, b) => (a[k] || '~').localeCompare(b[k] || '~', 'en', { sensitivity: 'base', numeric: true });
        list.sort(last.sort === 'author' ? by('author') : by('title'));
        return list;
    }
    function pager(total) {
        const pages = Math.ceil(total / PAGE_SIZE);
        if (pages < 2) return null;
        const nav = el('nav', 'cat-pages');
        nav.setAttribute('aria-label', 'Result pages');
        const go = (p) => { last.page = p; draw(true); };
        const button = (label, p, current) => {
            const b = el('button', current ? 'on' : '', label);
            b.type = 'button';
            if (current) b.setAttribute('aria-current', 'page');
            b.disabled = p < 0 || p >= pages;
            b.addEventListener('click', () => go(p));
            return b;
        };
        nav.append(button('‹ Previous', last.page - 1));
        const show = new Set([0, pages - 1, last.page - 1, last.page, last.page + 1].filter((p) => p >= 0 && p < pages));
        let prev = -1;
        [...show].sort((a, b) => a - b).forEach((p) => {
            if (p - prev > 1) nav.append(el('span', 'gap', '…'));
            nav.append(button(String(p + 1), p, p === last.page));
            prev = p;
        });
        nav.append(button('Next ›', last.page + 1));
        return nav;
    }
    function draw(moved) {
        const b = box(), list = sorted(), total = list.length;
        const quote = '“' + last.words + '”', where = last.field === 'keyword' ? '' : ' in ' + NAMES[last.field];
        const titles = total === 1 ? '1 title' : total.toLocaleString('en-IN') + ' titles';
        b.replaceChildren(head(total ? [el('strong', '', titles), ' found for ' + quote + where] : 'No books found for ' + quote + where + '.'));
        if (last.note) b.append(el('p', 'cat-note', last.note));
        if (!last.all.length) {
            b.append(el('p', 'cat-note', 'Try fewer words, check the spelling, or choose Keyword to search all fields.'));
            b.hidden = false;
            return;
        }
        const tools = el('div', 'cat-tools');
        const sortLabel = el('label', '', 'Sort by ');
        const sort = el('select');
        [['title', 'Title A–Z'], ['author', 'Author A–Z']].forEach(([v, t]) => { const o = el('option', '', t); o.value = v; sort.append(o); });
        sort.value = last.sort;
        sort.addEventListener('change', () => { last.sort = sort.value; last.page = 0; draw(); });
        sortLabel.append(sort);
        const freeLabel = el('label', 'cat-free'), free = el('input');
        free.type = 'checkbox';
        free.checked = last.onlyFree;
        free.addEventListener('change', () => { last.onlyFree = free.checked; last.page = 0; draw(); });
        freeLabel.append(free, ' Available only');
        tools.append(sortLabel, freeLabel);
        b.append(tools);
        if (!total) b.append(el('p', 'cat-note', 'None of these books is available right now. Untick “Available only” to see them all.'));
        const start = last.page * PAGE_SIZE, ol = el('ol', 'cat-list');
        list.slice(start, start + PAGE_SIZE).forEach((book) => ol.append(item(book)));
        b.append(ol);
        const nav = pager(total);
        if (nav) b.append(nav);
        b.hidden = false;
        if (moved) b.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }

    const CatalogSearch = { run: run, load: load, version: '' };
    window.CatalogSearch = CatalogSearch;
})();
