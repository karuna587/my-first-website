/* OER (Open Educational Resources) search.
   One search box looks in free, openly licensed or public-domain collections at the same time:
     Books             Internet Archive (Creative Commons or public domain only), Open Library (public scans), Zenodo
     Journal articles  DOAJ (Directory of Open Access Journals)
     Videos            Internet Archive (Creative Commons or public domain only), Wikimedia Commons
     Images            Wikimedia Commons
     Courses & lessons Zenodo lessons and presentations, and links to course websites
   Every result links to the item on its own website, with its licence. Nothing is copied to this website.
   If one collection does not answer, the others still show.
   When a Google Programmable Search Engine ID is saved in the Admin Portal, "OER websites (Google)"
   comes first: Google results from only the OER websites chosen in that search engine. */
(function () {
    'use strict';
    const WAIT = 9000;

    function el(tag, className, text) {
        const n = document.createElement(tag);
        if (className) n.className = className;
        if (text !== undefined && text !== null) n.textContent = text;
        return n;
    }
    /* Only normal web addresses are used. */
    function safe(url) {
        url = String(url || '').trim();
        if (url.startsWith('//')) url = 'https:' + url;
        return /^https?:\/\//i.test(url) ? url.replace(/^http:/i, 'https:') : '';
    }
    const plain = (html) => (new DOMParser().parseFromString(String(html || ''), 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim();
    const short = (text, n) => { text = plain(text); return text.length > n ? text.slice(0, n).replace(/\s+\S*$/, '') + '…' : text; };
    /* Words only: signs that mean something special to the search websites are removed. */
    const wordsOf = (text) => String(text).replace(/[+\-=&|<>!(){}[\]^"~*?:\\/]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 10);

    function getJson(url) {
        const stop = new AbortController(), timer = setTimeout(() => stop.abort(), WAIT);
        return fetch(url, { signal: stop.signal })
            .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
            .finally(() => clearTimeout(timer));
    }

    /* Licence names. Creative Commons addresses and codes become "CC BY-SA 4.0" and so on. */
    function licenceFromUrl(url) {
        const u = String(url || '').toLowerCase();
        let m = u.match(/creativecommons\.org\/licenses\/([a-z-]+)\/?([\d.]+)?/);
        if (m && m[1] === 'publicdomain') return 'Public domain';
        if (m) return 'CC ' + m[1].toUpperCase() + (m[2] ? ' ' + m[2] : '');
        if (/publicdomain\/zero/.test(u)) return 'CC0 (public domain)';
        if (/publicdomain/.test(u)) return 'Public domain';
        return '';
    }
    function licenceFromCode(code) {
        const c = String(code || '').toLowerCase();
        if (c === 'cc-zero' || c === 'cc0-1.0' || c === 'cc0') return 'CC0 (public domain)';
        const m = c.match(/^cc-([a-z-]+?)-?([\d.]+)?$/);
        return m ? 'CC ' + m[1].toUpperCase() + (m[2] ? ' ' + m[2] : '') : '';
    }

    /* ---------- The collections ---------- */
    function archive(kind) {
        return (words, page, size) => {
            const w = wordsOf(words);
            if (!w.length) return Promise.resolve([]);
            const q = '(' + w.join(' AND ') + ') AND licenseurl:(*creativecommons.org* OR *publicdomain*) AND mediatype:(' + (kind === 'video' ? 'movies' : 'texts') + ')';
            const p = new URLSearchParams({ q, rows: size, page, output: 'json' });
            ['identifier', 'title', 'creator', 'year', 'licenseurl', 'description'].forEach((f) => p.append('fl[]', f));
            return getJson('https://archive.org/advancedsearch.php?' + p).then((d) => (d.response.docs || []).map((x) => ({
                kind, title: [].concat(x.title || x.identifier)[0], by: [].concat(x.creator || []).slice(0, 3).join('; '), year: x.year || '',
                url: 'https://archive.org/details/' + encodeURIComponent(x.identifier), thumb: 'https://archive.org/services/img/' + encodeURIComponent(x.identifier),
                about: short([].concat(x.description || [])[0], 260), source: 'Internet Archive', licence: licenceFromUrl([].concat(x.licenseurl)[0]), licenceUrl: safe([].concat(x.licenseurl)[0])
            })).filter((x) => x.licence));
        };
    }
    function openLibrary(words, page, size) {
        const w = wordsOf(words);
        if (!w.length) return Promise.resolve([]);
        const p = new URLSearchParams({ q: w.join(' ') + ' ebook_access:public', fields: 'key,title,author_name,first_publish_year,cover_i,ebook_access,first_sentence,publisher', limit: size, page });
        return getJson('https://openlibrary.org/search.json?' + p).then((d) => (d.docs || []).filter((x) => x.ebook_access === 'public').map((x) => ({
            kind: 'book', title: x.title, by: (x.author_name || []).slice(0, 3).join('; '), year: x.first_publish_year || '',
            url: 'https://openlibrary.org' + x.key, thumb: x.cover_i ? 'https://covers.openlibrary.org/b/id/' + x.cover_i + '-S.jpg' : '',
            about: short([].concat(x.first_sentence || [])[0], 260), source: 'Open Library', licence: 'Free to read (public scan)', licenceUrl: ''
        })));
    }
    function doaj(words, page, size) {
        const w = wordsOf(words);
        if (!w.length) return Promise.resolve([]);
        return getJson('https://doaj.org/api/search/articles/' + encodeURIComponent(w.join(' AND ')) + '?' + new URLSearchParams({ page, pageSize: size }))
            .then((d) => (d.results || []).map((r) => {
                const b = r.bibjson || {}, doi = (b.identifier || []).find((i) => i.type === 'doi'), full = (b.link || []).find((l) => l.type === 'fulltext');
                return {
                    kind: 'article', title: b.title, by: (b.author || []).slice(0, 3).map((a) => a.name).join('; ') + ((b.author || []).length > 3 ? ' and others' : ''),
                    year: b.year || '', about: short(b.abstract, 260), url: safe(full && full.url) || (doi ? 'https://doi.org/' + doi.id : ''),
                    source: 'DOAJ' + (b.journal && b.journal.title ? ' · ' + b.journal.title : ''), licence: 'Open access journal', licenceUrl: ''
                };
            }));
    }
    function commons(kind) {
        return (words, page, size) => {
            const w = wordsOf(words);
            if (!w.length) return Promise.resolve([]);
            const p = new URLSearchParams({
                action: 'query', generator: 'search', gsrsearch: w.join(' ') + (kind === 'video' ? ' filetype:video' : ' filetype:bitmap|drawing'),
                gsrnamespace: 6, gsrlimit: size, gsroffset: (page - 1) * size, prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: 320,
                iiextmetadatafilter: 'LicenseShortName|Artist|ObjectName|DateTimeOriginal|ImageDescription', format: 'json', formatversion: 2, origin: '*'
            });
            return getJson('https://commons.wikimedia.org/w/api.php?' + p).then((d) => ((d.query && d.query.pages) || [])
                .sort((a, b) => a.index - b.index).map((x) => {
                    const i = (x.imageinfo || [])[0] || {}, m = i.extmetadata || {}, v = (k) => plain(m[k] && m[k].value);
                    return {
                        kind, title: v('ObjectName') || x.title.replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, ''), by: v('Artist').slice(0, 80),
                        year: (v('DateTimeOriginal').match(/\d{4}/) || [''])[0], url: safe(i.descriptionurl), thumb: safe(i.thumburl),
                        about: short(v('ImageDescription'), 200), source: 'Wikimedia Commons', licence: v('LicenseShortName'), licenceUrl: ''
                    };
                }).filter((x) => x.licence && x.url));
        };
    }
    function zenodo(kind) {
        const types = kind === 'book' ? ['publication-book'] : ['lesson', 'presentation'];
        return (words, page, size) => {
            const w = wordsOf(words);
            if (!w.length) return Promise.resolve([]);
            const p = new URLSearchParams({ q: w.join(' AND '), page, size, access_status: 'open' });
            types.forEach((t) => p.append('resource_type', t));
            return getJson('https://zenodo.org/api/records?' + p).then((d) => ((d.hits && d.hits.hits) || []).map((r) => {
                const m = r.metadata || {}, lic = licenceFromCode(m.license && m.license.id);
                return {
                    kind, title: m.title, by: (m.creators || []).slice(0, 3).map((c) => c.name).join('; '), year: String(m.publication_date || '').slice(0, 4),
                    about: short(m.description, 260), url: safe(r.links && r.links.self_html), source: 'Zenodo' + (m.resource_type && m.resource_type.title ? ' · ' + m.resource_type.title : ''),
                    licence: lic, licenceUrl: ''
                };
            }).filter((x) => x.licence && x.url));
        };
    }

    const KINDS = {
        book: { name: 'Books', more: 'See more books', sources: [archive('book'), openLibrary, zenodo('book')] },
        article: { name: 'Journal articles', more: 'See more articles', sources: [doaj] },
        video: { name: 'Videos', more: 'See more videos', sources: [archive('video'), commons('video')] },
        image: { name: 'Images', more: 'See more images', sources: [commons('image')] },
        course: { name: 'Courses & lessons', more: 'See more courses & lessons', sources: [zenodo('course')] }
    };
    const ORDER = ['book', 'article', 'video', 'image', 'course'];
    /* The filter names in the admin portal can be written freely; these words decide the kind. */
    function kindOf(filter) {
        const f = String(filter || '').toLowerCase();
        return /google/.test(f) ? 'google' : /website|directory|library list/.test(f) ? 'directory' : /book/.test(f) ? 'book' : /article|journal/.test(f) ? 'article' : /video/.test(f) ? 'video'
            : /image|photo|picture/.test(f) ? 'image' : /course|lesson|lecture/.test(f) ? 'course' : '';
    }

    /* Other OER websites, opened with the same words. The Indian websites open on their home page. */
    function otherSites(words) {
        const q = encodeURIComponent(words);
        return {
            search: [
                ['OER Commons', 'https://oercommons.org/search?f.search=' + q],
                ['OASIS', 'https://oasis.geneseo.edu/basic_search.php?search=' + q],
                ['MERLOT', 'https://www.merlot.org/merlot/materials.htm?keywords=' + q],
                ['MIT OpenCourseWare', 'https://ocw.mit.edu/search/?q=' + q],
                ['Project Gutenberg', 'https://www.gutenberg.org/ebooks/search/?query=' + q],
                ['Openverse', 'https://openverse.org/search/?q=' + q],
                ['Wikimedia Commons', 'https://commons.wikimedia.org/w/index.php?search=' + q + '&ns6=1'],
                ['DOAJ', 'https://doaj.org/search/articles?ref=quick-search&kw=' + q],
                ['Internet Archive', 'https://archive.org/search?query=' + q]
            ],
            india: [
                ['SWAYAM', 'https://swayam.gov.in/'],
                ['NPTEL', 'https://nptel.ac.in/'],
                ['National Digital Library of India', 'https://ndl.iitkgp.ac.in/'],
                ['e-PG Pathshala', 'https://epgp.inflibnet.ac.in/']
            ]
        };
    }

    /* Puts the lists of several collections together: first of each, then second of each, and so on. */
    function mix(lists) {
        const out = [], seen = new Set(), most = Math.max(0, ...lists.map((l) => l.length));
        for (let i = 0; i < most; i++) lists.forEach((l) => {
            const x = l[i];
            if (!x || !x.title || !x.url) return;
            const key = String(x.title).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 60);
            if (seen.has(key)) return;
            seen.add(key);
            out.push(x);
        });
        return out;
    }
    function fetchKind(kind, words, page, size) {
        return Promise.allSettled(KINDS[kind].sources.map((s) => s(words, page, size)))
            .then((all) => ({ items: mix(all.map((r) => (r.status === 'fulfilled' ? r.value : []))), failed: all.every((r) => r.status === 'rejected') }));
    }

    /* ---------- Showing the results: a full page with the kinds on the left ---------- */
    function link(text, url, className) {
        const a = el('a', className, text);
        a.href = url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        return a;
    }
    const single = { book: 'Book', article: 'Journal article', video: 'Video', image: 'Image', course: 'Course / lesson' };
    function item(x) {
        const li = el('li', 'oer-item' + (x.kind === 'image' ? ' oer-pic' : ''));
        if (x.thumb) {
            const img = el('img', 'oer-thumb');
            img.src = x.thumb;
            img.alt = '';
            img.loading = 'lazy';
            img.referrerPolicy = 'no-referrer';
            img.addEventListener('error', () => img.remove());
            li.append(img);
        }
        const body = el('div', 'oer-body');
        const tags = el('div', 'oer-tags');
        tags.append(el('span', 'oer-kind', single[x.kind]), x.licenceUrl ? link(x.licence, x.licenceUrl, 'oer-lic') : el('span', 'oer-lic', x.licence));
        body.append(tags, link(x.title, x.url, 'oer-title'));
        const line = [x.by, x.year].filter(Boolean).join(' · ');
        if (line) body.append(el('div', 'oer-by', line));
        if (x.about && x.kind !== 'image') body.append(el('p', 'oer-about', x.about));
        const foot = el('div', 'oer-foot');
        foot.append(el('span', 'oer-src', 'Source: ' + x.source), link('Open ↗', x.url, 'oer-open'));
        body.append(foot);
        li.append(body);
        return li;
    }
    function siteLinks(words, onlyCourses) {
        const s = otherSites(words), box = el('div', 'oer-sites');
        const row = (title, links) => {
            const p = el('div', 'oer-sites-row');
            p.append(el('strong', '', title));
            const chips = el('div', 'oer-chips');
            links.forEach(([name, url]) => chips.append(link(name, url, 'oer-chip')));
            p.append(chips);
            return p;
        };
        if (onlyCourses) {
            box.append(row('Find more courses on', s.search.filter(([n]) => /OER|OASIS|MERLOT|MIT/.test(n)).concat(s.india.slice(0, 2))));
            return box;
        }
        box.append(el('h3', '', 'Search on other OER websites'), row('Opens the search', s.search), row('Indian platforms (home page)', s.india));
        return box;
    }
    function waiting(text) { const p = el('p', 'oer-wait', text); p.setAttribute('role', 'status'); return p; }

    /* ---------- OER websites (Library list): the checked list from the Library's OER directory (oer-directory.json) ---------- */
    let directory = null;
    const CATS = ['E-books and textbooks', 'Journals and research papers', 'Theses', 'Full courses', 'Video lectures', 'Audio and podcasts',
        'Virtual labs and simulations', 'Images, maps and culture', 'Data, statistics and reports', 'Competitive exams', 'School and children', 'General reading'];
    const catOf = (x) => CATS[(x.k || 1) - 1];
    function loadDirectory() {
        if (!directory) directory = fetch('oer-directory.json?v=2', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
            .then((list) => list.map((x) => Object.assign(x, { key: [x.n, x.s, x.g, catOf(x), x.w, x.i, x.c].filter(Boolean).join(' ').toLowerCase() })))
            .catch((e) => { directory = null; throw e; });
        return directory;
    }
    const STOP = /^(a|an|and|the|of|in|on|for|to|by|with|from|at|as|or|is|free|open|online)$/;
    /* Scores a website: words in its name count most, then subject and group, then the description. */
    function rateSite(x, words) {
        const name = x.n.toLowerCase(), subj = ((x.s || '') + ' ' + x.g + ' ' + catOf(x)).toLowerCase(), what = (x.w || '').toLowerCase();
        let score = 0, hit = 0;
        words.forEach((w) => {
            const stem = w.length > 3 ? w.replace(/s$/, '') : w;
            const re = new RegExp('(^|[^a-z0-9])' + stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
            const inName = re.test(name), inSubj = re.test(subj), inWhat = re.test(what) || x.key.includes(stem);
            if (inName) score += 10;
            if (inSubj) score += 8;
            if (inWhat) score += 3;
            if (inName || inSubj || inWhat) hit++;
        });
        if (!hit) return 0;
        if (hit === words.length) score += 20;
        if (name === words.join(' ')) score += 30;
        return score;
    }
    /* Websites where the same words can be searched directly. */
    const SEARCH_HERE = {
        'oercommons.org': 'https://oercommons.org/search?f.search=', 'oasis.geneseo.edu': 'https://oasis.geneseo.edu/basic_search.php?search=',
        'www.merlot.org': 'https://www.merlot.org/merlot/materials.htm?keywords=', 'ocw.mit.edu': 'https://ocw.mit.edu/search/?q=',
        'www.gutenberg.org': 'https://www.gutenberg.org/ebooks/search/?query=', 'openverse.org': 'https://openverse.org/search/?q=',
        'commons.wikimedia.org': 'https://commons.wikimedia.org/w/index.php?ns6=1&search=', 'archive.org': 'https://archive.org/search?query=',
        'doaj.org': 'https://doaj.org/search/articles?ref=quick-search&kw=', 'core.ac.uk': 'https://core.ac.uk/search?q=',
        'www.base-search.net': 'https://www.base-search.net/Search/Results?lookfor=', 'europepmc.org': 'https://europepmc.org/search?query=',
        'arxiv.org': 'https://arxiv.org/search/?searchtype=all&query=', 'oatd.org': 'https://oatd.org/oatd/search?q=',
        'zenodo.org': 'https://zenodo.org/search?q=', 'en.wikibooks.org': 'https://en.wikibooks.org/w/index.php?search=',
        'dp.la': 'https://dp.la/search?q=', 'www.europeana.eu': 'https://www.europeana.eu/en/search?query=',
        'ideas.repec.org': 'https://ideas.repec.org/cgi-bin/htsearch?q=', 'directory.doabooks.org': 'https://directory.doabooks.org/discover?query=',
        'library.oapen.org': 'https://library.oapen.org/discover?query=', 'shodhganga.inflibnet.ac.in': 'https://shodhganga.inflibnet.ac.in/simple-search?query='
    };
    const hostOf = (u) => { try { return new URL(u).hostname; } catch (e) { return ''; } };
    function siteItem(x, words) {
        const li = el('li', 'oer-item oer-site');
        const body = el('div', 'oer-body'), tags = el('div', 'oer-tags');
        tags.append(el('span', 'oer-kind', catOf(x)));
        if (/^(Open access journal|Government exams)/.test(x.g)) tags.append(el('span', 'oer-kind oer-kind-2', x.g));
        if (x.l) tags.append(el('span', 'oer-lic', x.l));
        if (x.c) tags.append(el('span', 'oer-src', x.c));
        body.append(tags, link(x.n, x.u, 'oer-title'));
        const line = [x.s, x.i ? 'ISSN ' + x.i : ''].filter(Boolean).join(' · ');
        if (line) body.append(el('div', 'oer-by', line));
        if (x.w) body.append(el('p', 'oer-about', x.w));
        const foot = el('div', 'oer-foot');
        foot.append(el('span', 'oer-src', hostOf(x.u).replace(/^www\./, '')));
        const btns = el('span', 'oer-btns'), sh = SEARCH_HERE[hostOf(x.u)];
        if (sh && words && !x.i) btns.append(link('Search “' + words + '” here ↗', sh + encodeURIComponent(words), 'oer-open oer-here'));
        btns.append(link('Open website ↗', x.u, 'oer-open'));
        foot.append(btns);
        body.append(foot);
        li.append(body);
        return li;
    }
    function findSites(list, text) {
        const words = String(text).toLowerCase().split(/[^\p{L}\p{N}-]+/u).filter((w) => w.length > 1 && !STOP.test(w));
        if (!words.length) return [];
        return list.map((x) => ({ x, r: rateSite(x, words) })).filter((o) => o.r > 0).sort((a, b) => b.r - a.r).map((o) => o.x);
    }

    /* ---------- Google Programmable Search Engine (free version, shown by Google's own script) ---------- */
    const googleOk = (id) => /^[a-z0-9:_-]{6,60}$/i.test(String(id || ''));
    let googleReady = null, googleBox = null, googleWords = '';
    function loadGoogle(id) {
        if (googleReady) return googleReady;
        googleReady = new Promise((done, fail) => {
            window.__gcse = { parsetags: 'explicit', initializationCallback: () => done() };
            const sc = document.createElement('script');
            sc.async = true;
            sc.src = 'https://cse.google.com/cse.js?cx=' + encodeURIComponent(id);
            sc.onerror = () => { googleReady = null; fail(new Error('Google search did not load')); };
            document.head.append(sc);
            setTimeout(() => fail(new Error('Google search took too long')), 15000);
        });
        return googleReady;
    }
    function googlePanel(state) {
        if (!googleBox) {
            googleBox = el('div', 'oer-google');
            const spot = el('div');
            spot.id = 'oerGoogleResults';
            googleBox.append(waiting('Loading Google results…'), spot);
        }
        const show = () => {
            const cse = window.google && google.search && google.search.cse && google.search.cse.element;
            if (!cse) throw new Error('Google search did not load');
            if (!cse.getElement('oer')) cse.render({ div: 'oerGoogleResults', tag: 'searchresults-only', gname: 'oer', attributes: { linkTarget: '_blank', enableHistory: false, autoSearchOnLoad: false } });
            if (googleWords !== state.words) { googleWords = state.words; cse.getElement('oer').execute(state.words); }
            const w = googleBox.querySelector('.oer-wait');
            if (w) w.remove();
        };
        loadGoogle(state.googleId).then(show).catch(() => {
            const w = googleBox.querySelector('.oer-wait');
            if (w) w.textContent = 'Google search could not load just now. The other kinds on the left still work.';
        });
        return googleBox;
    }

    let now = null;
    /* words: what was typed. want: the kind asked for (from the filter or the address).
       box: where the page goes. onPick(name): called when a kind on the left is chosen. */
    function run(words, want, box, onPick, googleId) {
        const google = googleOk(googleId);
        const state = { words, want: kindOf(want) || 'directory', chosen: '', kinds: {}, box, onPick, googleId, google };
        if (state.want === 'google' && !google) state.want = 'directory';
        now = state;
        const nav = el('nav', 'oer-nav'), navList = el('ul', 'oer-nav-list'), status = waiting('Searching free and open collections…');
        nav.setAttribute('aria-label', 'Kinds of material found');
        nav.append(el('h2', 'oer-nav-head', 'Found for “' + words + '”'), navList, status);
        const main = el('div', 'oer-main');
        main.append(waiting('Searching…'));
        const layout = el('div', 'oer-layout');
        layout.append(nav, main);
        box.replaceChildren(layout, siteLinks(words));
        Object.assign(state, { nav, navList, status, main });
        {
            const b = el('button', 'oer-nav-btn oer-nav-dir');
            b.type = 'button';
            b.dataset.kind = 'directory';
            b.hidden = true;
            b.append(el('span', '', 'OER websites (Library list)'));
            b.addEventListener('click', () => { show(state, 'directory'); state.onPick('OER Websites'); });
            const li = el('li');
            li.append(b);
            navList.append(li);
            state.kinds.directory = { done: false, items: [], button: b, failed: false };
            loadDirectory().then((list) => {
                if (now !== state) return;
                const found = findSites(list, words);
                Object.assign(state.kinds.directory, { done: true, items: found, all: list });
                b.hidden = false;
                b.append(el('span', 'oer-count', String(found.length)));
                decide(state);
            }).catch(() => { if (now !== state) return; Object.assign(state.kinds.directory, { done: true, failed: true }); decide(state); });
        }
        if (google) {
            const b = el('button', 'oer-nav-btn oer-nav-google');
            b.type = 'button';
            b.dataset.kind = 'google';
            b.append(el('span', '', 'OER websites (Google)'));
            b.addEventListener('click', () => { show(state, 'google'); state.onPick('OER websites'); });
            const li = el('li');
            li.append(b);
            navList.append(li);
            state.kinds.google = { done: true, items: [], button: b, failed: false };
            if (state.want === 'google') show(state, 'google');
        }
        ORDER.forEach((k) => {
            const b = el('button', 'oer-nav-btn');
            b.type = 'button';
            b.dataset.kind = k;
            b.hidden = true;
            b.append(el('span', '', KINDS[k].name));
            b.addEventListener('click', () => { show(state, k); state.onPick(KINDS[k].name); });
            const li = el('li');
            li.append(b);
            navList.append(li);
            state.kinds[k] = { done: false, items: [], page: 1, failed: false, button: b };
            fetchKind(k, words, 1, k === 'image' ? 12 : 10).then((r) => {
                if (now !== state) return;
                Object.assign(state.kinds[k], { done: true, items: r.items, failed: r.failed, page: 2 });
                b.hidden = !r.items.length;
                b.append(el('span', 'oer-count', r.items.length + (r.items.length >= 10 ? '+' : '')));
                decide(state);
            });
        });
    }
    /* Shows the kind asked for if it was found; otherwise the first kind found, in the order of the list. */
    function decide(state) {
        const ks = state.kinds, all = ORDER.concat('directory').every((k) => ks[k].done);
        if (all) state.status.remove();
        if (state.chosen) return;
        const w = ks[state.want];
        if (!w) return;
        if (w.done && w.items.length) return show(state, state.want);
        if (!w.done) return;
        for (const k of ['directory'].concat(ORDER)) {
            if (!ks[k].done) return;
            if (ks[k].items.length) return show(state, k);
        }
        if (all) {
            const none = el('p', 'oer-none oer-empty', ORDER.every((k) => ks[k].failed)
                ? 'The open collections did not answer. Please try again in a minute.'
                : 'No free materials found for “' + state.words + '”. Try fewer or different words, or use the websites below.');
            state.main.replaceChildren(none);
        }
    }
    function show(state, k) {
        const s = state.kinds[k];
        if (!s || (k !== 'google' && !s.items.length)) return;
        state.chosen = k;
        Object.values(state.kinds).forEach((x) => { x.button.classList.toggle('on', x === s); x.button.setAttribute('aria-current', x === s ? 'true' : 'false'); });
        if (k === 'directory') {
            const head = el('div', 'oer-main-head');
            head.append(el('h2', 'oer-head', 'OER websites (Library list)'), el('p', 'oer-sub', 'Checked open educational websites and open access journals chosen by the Library. “Search here” runs your words on that website.'));
            /* Category buttons: only categories that have matches, in the Library's order. */
            const chips = el('div', 'oer-cats');
            chips.setAttribute('role', 'group');
            chips.setAttribute('aria-label', 'Filter by category');
            const count = {};
            s.items.forEach((x) => { count[x.k || 1] = (count[x.k || 1] || 0) + 1; });
            const ul = el('ul', 'oer-list'), more = el('button', 'oer-more', 'Show more');
            more.type = 'button';
            let list = s.items, shown = 0;
            const add = () => { ul.append(...list.slice(shown, shown + 25).map((x) => siteItem(x, state.words))); shown += 25; more.hidden = shown >= list.length; };
            const pick = (k, btn) => {
                list = k ? s.items.filter((x) => (x.k || 1) === k) : s.items;
                shown = 0;
                ul.replaceChildren();
                add();
                chips.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
            };
            const chip = (label, n, k) => {
                const b = el('button', 'oer-cat');
                b.type = 'button';
                b.append(label + ' ', el('span', 'oer-cat-n', String(n)));
                b.addEventListener('click', () => pick(k, b));
                chips.append(b);
                return b;
            };
            const allBtn = chip('All', s.items.length, 0);
            CATS.forEach((c, i) => { if (count[i + 1]) chip(c, count[i + 1], i + 1); });
            more.addEventListener('click', add);
            state.main.replaceChildren(head, chips, ul, more);
            pick(0, allBtn);
            return;
        }
        if (k === 'google') {
            const head = el('div', 'oer-main-head');
            head.append(el('h2', 'oer-head', 'OER websites (Google)'), el('p', 'oer-sub', 'Google results from open educational websites chosen by the Library. Check the licence on each website before you reuse a material.'));
            state.main.replaceChildren(head, googlePanel(state));
            return;
        }
        const head = el('div', 'oer-main-head');
        head.append(el('h2', 'oer-head', KINDS[k].name), el('p', 'oer-sub', 'Free to read or watch. Open an item to see it on its own website.'));
        const ul = el('ul', 'oer-list' + (k === 'image' ? ' oer-grid' : ''));
        ul.append(...s.items.map(item));
        const more = el('button', 'oer-more', 'Load more');
        more.type = 'button';
        more.addEventListener('click', () => {
            more.disabled = true;
            more.textContent = 'Loading…';
            fetchKind(k, state.words, s.page, k === 'image' ? 12 : 10).then((r) => {
                if (now !== state) return;
                const have = new Set(s.items.map((x) => x.url)), fresh = r.items.filter((x) => !have.has(x.url));
                s.items.push(...fresh);
                s.page++;
                if (state.chosen === k) ul.append(...fresh.map(item));
                more.disabled = false;
                more.textContent = 'Load more';
                if (!fresh.length) { more.replaceWith(el('p', 'oer-none', 'That is all we found here.')); }
            });
        });
        state.main.replaceChildren(head, ul, more);
        if (k === 'course') state.main.append(siteLinks(state.words, true));
        state.main.classList.remove('oer-fade');
        void state.main.offsetWidth;
        state.main.classList.add('oer-fade');
    }
    /* Back and forward in the browser: show another kind without searching again. */
    function select(want) {
        if (!now) return;
        const k = kindOf(want);
        if (k && now.kinds[k] && (k === 'google' || now.kinds[k].items.length)) show(now, k);
    }

    window.OerSearch = { run, select, kindOf, sources: KINDS, words: () => (now ? now.words : '') };
})();
