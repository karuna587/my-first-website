/* Fills the homepage with the content saved from the admin portal (content.json).
   If content.json cannot be loaded, the text already written in index.html stays. */
(function () {
    'use strict';
    const $ = (sel, root) => (root || document).querySelector(sel);
    const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
    const query = new URLSearchParams(location.search);
    const editMode = query.has('edit') && window.parent !== window;
    const pageSlug = query.get('page');
    const partSlug = query.get('part');
    /* index.html?search=words&by=Title opens the Library Catalog results page. */
    const searchWords = pageSlug === null ? query.get('search') : null;
    /* index.html?oer=words&type=Books opens the OER (Open Educational Resources) results page. */
    const oerWords = pageSlug === null && searchWords === null ? query.get('oer') : null;
    const onHome = pageSlug === null && searchWords === null && oerWords === null;
    let imageUrl = (path) => path;

    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }
    function setText(sel, text) { const n = $(sel); if (n) n.textContent = text || ''; }
    function setImage(sel, path) {
        const n = $(sel), url = imageUrl(path || '');
        if (n && url && n.getAttribute('src') !== url) n.src = url;
    }
    /* Only normal web links are allowed; anything else becomes "#". */
    function safeUrl(url) {
        url = String(url || '').trim();
        if (!url) return '';
        if (/^www\./i.test(url)) url = 'https://' + url;
        try {
            const parsed = new URL(url, location.href);
            return /^(https?|mailto|tel|file):$/.test(parsed.protocol) && !/^file:/i.test(url) ? url : '#';
        } catch (e) { return '#'; }
    }
    function setLink(a, url) {
        a.href = safeUrl(url) || '#';
        if (/^https?:/i.test(a.getAttribute('href')) && a.origin !== location.origin) { a.target = '_blank'; a.rel = 'noopener'; }
        return a;
    }
    function makeLink(item) { return setLink(el('a', '', item.label), item.url); }
    function addLines(node, lines) {
        lines.forEach((line, i) => { if (i) node.append(el('br')); node.append(line); });
    }
    function showDate(value) {
        const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(value || '');
        if (!m) return value || '';
        return new Date(+m[1], m[2] - 1, +m[3]).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    }
    /* Moving strips need two equal halves. Short lists are repeated so no gap shows,
       and the time is scaled so the speed always stays the same. */
    function fillLoop(track, items, minimum, secondsPerItem, build) {
        track.replaceChildren();
        if (!items.length) return;
        const half = [];
        while (half.length < minimum || half.length % items.length) half.push(items[half.length % items.length]);
        [0, 1].forEach((copy) => half.forEach((item) => {
            const card = build(item);
            if (copy) card.setAttribute('aria-hidden', 'true');
            track.append(card);
        }));
        track.style.animationDuration = half.length * secondsPerItem + 's';
    }
    function cardImage(path, alt) {
        const img = el('img');
        img.alt = alt;
        img.loading = 'lazy';
        img.decoding = 'async';
        if (path) img.src = imageUrl(path);
        return img;
    }
    function linkCard(className, item) {
        const card = item.link ? setLink(el('a'), item.link) : el('div');
        card.className = className;
        if (item.title) card.title = item.title;
        return card;
    }

    /* Events and news in one thin moving line. A click on an item shows its details below. */
    function newsIcon(name) {
        const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
        svg.setAttribute('viewBox', '0 0 16 16');
        svg.setAttribute('width', '16');
        svg.setAttribute('height', '16');
        svg.setAttribute('aria-hidden', 'true');
        path.setAttribute('d', { pause: 'M4 2h3v12H4zM9 2h3v12H9z', play: 'M4 2l10 6-10 6z', close: 'M3 4.4L4.4 3 8 6.6 11.6 3 13 4.4 9.4 8 13 11.6 11.6 13 8 9.4 4.4 13 3 11.6 6.6 8z' }[name]);
        path.setAttribute('fill', 'currentColor');
        svg.append(path);
        return svg;
    }
    let newsSize = null;
    function newsLine(groups) {
        const area = $('.search-below-events-section');
        /* Hidden in the admin portal: the area takes no space, and the content below moves up. */
        groups = groups.filter((g) => !g.data.hidden);
        area.hidden = !groups.length;
        area.style.display = groups.length ? '' : 'none';
        groups = groups.map((g) => ({ ...g.data, id: g.id }));
        const bar = $('#newsBar'), view = $('.news-view', bar), track = el('div', 'news-track'), details = el('div', 'news-details');
        const still = editMode || matchMedia('(prefers-reduced-motion: reduce)').matches, any = groups.some((g) => g.items.length);
        if (newsSize) newsSize.disconnect();
        $$('.news-line > .news-button, .news-details', bar).forEach((n) => n.remove());
        bar.classList.remove('paused');
        bar.classList.toggle('still', still);
        details.hidden = true;
        details.id = 'newsDetails';
        details.setAttribute('aria-live', 'polite');
        const round = (icon, label, run) => {
            const b = el('button', 'news-button');
            b.type = 'button';
            b.append(newsIcon(icon));
            b.setAttribute('aria-label', label);
            b.addEventListener('click', run);
            return b;
        };
        let open = null;
        const mark = () => $$('.news-item', track).forEach((b) => b.setAttribute('aria-expanded', String(b.item === open)));
        const close = () => { open = null; details.hidden = true; bar.classList.remove('paused'); if (hold) hold(false); mark(); };
        const show = (item) => {
            if (open === item) { close(); return; }
            open = item;
            const text = el('div'), date = showDate(item.date);
            text.append(el('strong', '', (date ? date + ': ' : '') + item.title.trim()));
            if ((item.description || '').trim()) text.append(el('br'), item.description.trim());
            if (item.link) text.append(el('br'), setLink(el('a', '', 'Open the link'), item.link));
            details.replaceChildren(text, round('close', 'Close the details', close));
            details.hidden = false;
            if (hold) hold(true);
            mark();
        };
        const group = (g, copy) => {
            const box = el('div', copy ? 'info-card-box copy' : 'info-card-box for-' + g.id);
            box.append(el('span', 'news-heading', g.heading));
            g.items.forEach((item) => {
                const b = el('button', 'news-item'), date = showDate(item.date);
                b.type = 'button';
                b.item = item;
                /* The year is in the details; the line shows only day and month. */
                if (date) b.append(el('span', '', /^\d{4}-\d\d-\d\d$/.test(item.date) ? date.replace(/,?\s*\d{4}$/, '') : date));
                b.append(item.title.trim());
                b.setAttribute('aria-expanded', 'false');
                b.setAttribute('aria-controls', 'newsDetails');
                if (copy) b.tabIndex = -1;
                b.addEventListener('click', () => show(item));
                box.append(b);
            });
            if (!g.items.length) box.append(el('span', 'news-empty', g.emptyText));
            if (copy) box.setAttribute('aria-hidden', 'true');
            return box;
        };
        /* A heading with nothing under it is left out, unless both are empty. */
        const shown = editMode || !any ? groups : groups.filter((g) => g.items.length);
        track.append(...shown.map((g) => group(g, false)));
        view.replaceChildren(track);
        bar.append(details);
        let hold = null;
        if (still || !groups.length) return;
        let stopped = false;
        const button = round('pause', 'Stop the moving line', () => hold(!stopped));
        hold = (stop) => {
            stopped = stop;
            bar.classList.toggle('paused', stop);
            button.replaceChildren(newsIcon(stop ? 'play' : 'pause'));
            button.setAttribute('aria-label', stop ? 'Start the moving line' : 'Stop the moving line');
        };
        $('.news-line', bar).append(button);
        /* Enough copies are added to fill the line, so no gap is seen. */
        const own = track.children.length;
        const fit = () => {
            let one = 0;
            for (let i = 0; i < own; i++) one += track.children[i].getBoundingClientRect().width;
            if (!one) return;
            const rounds = Math.ceil(view.clientWidth / one) + 1;
            while (track.children.length > own * rounds) track.lastChild.remove();
            while (track.children.length < own * rounds) shown.forEach((g) => track.append(group(g, true)));
            track.style.setProperty('--one-round', one + 'px');
            track.style.animationDuration = one / 45 + 's';
            track.classList.add('move');
            mark();
        };
        newsSize = new ResizeObserver(fit);
        newsSize.observe(view);
        newsSize.observe(track.firstChild);
    }

    /* Publisher logos in publisher-logos.webp, in order: short name in content.json, full name shown. */
    const PUBLISHERS = [
        ['AAAS Science', 'AAAS Science'],
        ['ACM Digital Library', 'ACM Digital Library'],
        ['ACS', 'American Chemical Society Journals'],
        ['AIAA', 'American Institute of Aeronautics and Astronautics Journals'],
        ['AIP Publishing', 'American Institute of Physics Journals'],
        ['AMS', 'American Mathematical Society Journals'],
        ['APS', 'American Physical Society'],
        ['ASM', 'American Society for Microbiology Journals'],
        ['Annual Reviews', 'Annual Reviews Journals'],
        ['ASCE', 'ASCE Journals'],
        ['ASME', 'ASME Journals'],
        ['Bentham Science', 'Bentham Science Journals'],
        ['BMJ', 'BMJ Journals'],
        ['Cambridge', 'Cambridge University Press Journals'],
        ['CSH Press', 'Cold Spring Harbor Laboratory Press Journals'],
        ['Elsevier', 'Elsevier ScienceDirect Journals'],
        ['Emerald', 'Emerald Publishing Journals'],
        ['ICE', 'ICE Publishing Journals'],
        ['IEEE', 'IEEE Journals'],
        ['IndianJournals', 'IndianJournals'],
        ['IOPscience', 'Institute of Physics Journals'],
        ['LWW', 'Lippincott Williams & Wilkins Journals'],
        ['Oxford Academic', 'Oxford University Press Journals'],
        ['Project MUSE', 'Project MUSE'],
        ['RSC', 'Royal Society of Chemistry (RSC) Journals'],
        ['Sage Journals', 'Sage Publishing Journals'],
        ['SPIE', 'SPIE Digital Library'],
        ['Springer Nature', 'Springer Nature Journals'],
        ['Taylor & Francis', 'Taylor and Francis Journals'],
        ['Thieme', 'Thieme Journals'],
        ['Wiley', 'Wiley Journals'],
        ['World Scientific', 'World Scientific Publishing Journals'],
    ];

    /* New Arrival: same carousel as before, now reading the saved list. */
    let arrivals = [];
    function drawArrivals() {
        const track = $('#carouselTrack');
        if (!arrivals.length) {
            track.replaceChildren();
            setText('#metaTitle', 'New books will appear here soon');
            ['#metaAuthor', '#metaCallNum', '#metaIsbn'].forEach((s) => setText(s, '-'));
            return;
        }
        const slots = [];
        for (let i = 0; i < 5; i++) {
            const book = arrivals[(currentIndex + i) % arrivals.length];
            const isbn = String(book.isbn || '').replace(/[^0-9Xx]/g, '');
            const sources = [];
            if (book.image) sources.push(imageUrl(book.image));
            if (isbn) {
                sources.push('https://covers.openlibrary.org/b/isbn/' + isbn + '-L.jpg?default=false');
                sources.push('https://books.google.com/books/content?vid=ISBN' + isbn + '&printsec=frontcover&img=1&zoom=1');
            }
            const slot = el('div', 'book-slot ' + (i === 2 ? 'middle' : ''));
            const img = el('img');
            img.alt = book.title;
            img.onerror = () => { if (sources.length) img.src = sources.shift(); };
            if (sources.length) img.src = sources.shift();
            slot.append(img);
            slots.push(slot);
            if (i === 2) {
                setText('#metaTitle', book.title);
                setText('#metaAuthor', book.author || '-');
                setText('#metaIsbn', book.isbn || '-');
                setText('#metaCallNum', book.callNum || '-');
            }
        }
        track.replaceChildren(...slots);
    }

    function apply(c, resolveImage) {
        if (resolveImage) imageUrl = resolveImage;

        const hours = $('.top-left');
        hours.replaceChildren(el('strong', '', c.topbar.hoursLabel), ' ' + c.topbar.hours);
        hours.hidden = !!c.topbar.hoursHidden;
        const login = $('#loginLink');
        $('.top-right').replaceChildren($('#nightButton'), ...c.topbar.links.map(makeLink), login);
        window.SiteTheme.use(c.theme);
        /* A new book list from the Admin Portal gets a new address, so visitors never see an old saved copy. */
        if (window.CatalogSearch) window.CatalogSearch.version = c.catalog && c.catalog.updated || '';
        /* The University Blue theme shows the library name beside the photo. */
        const searchArea = $('.search-widget-container');
        if (searchArea) searchArea.dataset.title = c.header.subtitle.toLowerCase().replace(/(^|\s)\S/g, (t) => t.toUpperCase());

        setImage('.logo-img', c.header.logo);
        setImage('.footer-logo', c.header.logo);
        setText('.logo-area h1', c.header.title);
        setText('.logo-area p', c.header.subtitle);
        buildMenu(c);

        setText('.brand-col .brand-title', c.footer.title);
        setText('.brand-col .brand-subtitle', c.footer.subtitle);
        $('.footer-links').replaceChildren(...c.footer.links.map((m) => { const li = el('li'); li.append(makeLink(m)); return li; }));
        const contact = $$('.contact-info p');
        const fill = (p, label, parts) => { p.replaceChildren(el('strong', '', label), el('br')); addLines(p, parts); };
        fill(contact[0], 'Address:', c.footer.address.split('\n'));
        fill(contact[1], 'Contact Detail:', [c.footer.phone]);
        const mail = el('a', '', c.footer.email);
        mail.href = 'mailto:' + c.footer.email;
        fill(contact[2], 'Email ID:', [mail]);
        const map = $('.footer-map-container iframe');
        if (/^https:\/\/www\.google\.com\/maps\//.test(c.footer.mapUrl) && map.getAttribute('src') !== c.footer.mapUrl) map.src = c.footer.mapUrl;

        if (pageSlug !== null) showPage(c); else if (searchWords !== null) showCatalogPage(c); else if (oerWords !== null) showOerPage(c); else showHome(c);
    }

    /* ---------- Menu with drop-downs ---------- */
    /* Rows marked "sub" belong under the main menu name above them. */
    function closeMenus(except) {
        $$('.nav-links > li.open').forEach((li) => {
            if (li === except) return;
            li.classList.remove('open');
            $('.menu-arrow', li).setAttribute('aria-expanded', 'false');
        });
    }
    function openMenu(li) {
        closeMenus(li);
        const list = $('.submenu', li);
        list.classList.remove('to-left');
        li.classList.add('open');
        $('.menu-arrow', li).setAttribute('aria-expanded', 'true');
        if (list.getBoundingClientRect().right > document.documentElement.clientWidth - 8) list.classList.add('to-left');
    }
    function buildMenu(c) {
        const rows = c.header.menu, groups = [];
        rows.forEach((row) => { if (row.sub && groups.length) groups[groups.length - 1].subs.push(row); else groups.push({ row, subs: [] }); });
        /* The headings inside a menu page come first, in the order they were added. */
        groups.forEach((g) => {
            const page = c.pages.find((p) => g.row.url === window.PAGE_ADDRESS + p.slug);
            const split = page ? window.pageTopics(page) : { intro: [], topics: [] };
            g.subs = split.topics.map((t) => ({ label: t.title, url: t.address })).concat(g.subs);
            /* A name with a list only opens the list. If it also has content or an address
               of its own, that is added as the first item so people can still reach it. */
            const own = page ? split.intro.length : g.row.url && g.row.url !== '#';
            if (g.subs.length && own) g.subs.unshift({ label: g.row.label, url: g.row.url });
        });
        $('.nav-links').replaceChildren(...groups.map((g) => {
            const li = el('li');
            if (!g.subs.length) { li.append(makeLink(g.row)); return li; }
            const arrow = el('button', 'menu-arrow', g.row.label), list = el('ul', 'submenu');
            arrow.type = 'button';
            arrow.setAttribute('aria-expanded', 'false');
            g.subs.forEach((s) => { const item = el('li'); item.append(makeLink(s)); list.append(item); });
            li.append(arrow, list);
            /* Mouse: open on hover. Touch and keyboard: press the name. */
            li.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') openMenu(li); });
            li.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') closeMenus(); });
            let byMouse = false;
            arrow.addEventListener('pointerdown', (e) => { byMouse = e.pointerType === 'mouse'; });
            arrow.addEventListener('click', () => {
                if (byMouse) openMenu(li); else if (li.classList.contains('open')) closeMenus(); else openMenu(li);
                byMouse = false;
            });
            li.addEventListener('focusout', (e) => { if (e.relatedTarget && !li.contains(e.relatedTarget)) closeMenus(); });
            return li;
        }));
    }
    document.addEventListener('click', (e) => { if (!e.target.closest('.nav-links')) closeMenus(); });
    document.addEventListener('keydown', (e) => {
        const li = e.key === 'Escape' && $('.nav-links > li.open');
        if (!li) return;
        if (li.contains(document.activeElement)) $('.menu-arrow', li).focus();
        closeMenus();
    });

    /* ---------- Main photo: each photo stays 4 seconds, then the next one slides in ---------- */
    const STAY = 4000, SLIDE = 800;
    let slideTimer = null;
    function showSlides(list) {
        clearTimeout(slideTimer);
        const first = $('.hero-img');
        $$('.hero-slide').forEach((n) => n.remove());
        first.getAnimations().forEach((a) => a.cancel());
        first.style.transform = '';
        if (!list.length) return;
        setImage('.hero-img', list[0].image);
        first.alt = list[0].name || 'University of Madras';
        if (list.length < 2) return;
        const slides = [first].concat(list.slice(1).map((p) => {
            const img = el('img', 'hero-img hero-slide');
            img.alt = p.name || '';
            img.src = imageUrl(p.image);
            img.style.transform = 'translateX(100%)';
            img.setAttribute('aria-hidden', 'true');
            first.parentNode.append(img);
            return img;
        }));
        const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
        let now = 0;
        function next() {
            let to = (now + 1) % slides.length;
            /* A photo that has not loaded (or is missing) is skipped. */
            while (to !== now && !(slides[to].complete && slides[to].naturalWidth)) to = (to + 1) % slides.length;
            if (to === now || document.hidden) { slideTimer = setTimeout(next, STAY); return; }
            const out = slides[now], into = slides[to], timing = { duration: calm ? 0 : SLIDE, easing: 'ease-in-out' };
            out.style.transform = 'translateX(100%)';
            into.style.transform = 'translateX(0)';
            out.setAttribute('aria-hidden', 'true');
            into.removeAttribute('aria-hidden');
            out.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-100%)' }], timing);
            into.animate([{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], timing);
            now = to;
            slideTimer = setTimeout(next, STAY + timing.duration);
        }
        slideTimer = setTimeout(next, STAY);
    }

    /* ---------- Pages made in the admin portal ---------- */
    function pageBlock(b) {
        const box = el('section', 'page-block');
        if (b.heading) box.append(el('h2', '', b.heading));
        const figure = (path, caption) => {
            const f = el('figure');
            f.append(cardImage(path, caption || ''));
            if (caption) f.append(el('figcaption', '', caption));
            return f;
        };
        if (b.type === 'text') (b.text || '').split(/\n\s*\n/).filter((t) => t.trim()).forEach((t) => box.append(el('p', '', t.trim())));
        if (b.type === 'photo' && b.image) box.append(figure(b.image, b.caption));
        if (b.type === 'gallery') {
            const grid = el('div', 'page-gallery');
            b.items.forEach((p) => {
                const f = figure(p.image, p.name);
                if (p.link) { const a = setLink(el('a'), p.link); a.append(f); grid.append(a); } else grid.append(f);
            });
            box.append(grid);
        }
        if (b.type === 'table' && b.rows.length) {
            const wrap = el('div', 'page-table'), table = el('table'), head = el('thead'), body = el('tbody');
            b.rows.forEach((row, i) => {
                const tr = el('tr');
                row.forEach((v) => tr.append(el(i ? 'td' : 'th', '', v)));
                (i ? body : head).append(tr);
            });
            table.append(head, body);
            wrap.append(table);
            box.append(wrap);
        }
        if (b.type === 'links' || b.type === 'files') {
            const list = el('ul', 'page-links');
            b.items.forEach((item) => {
                const li = el('li'), address = b.type === 'files' ? item.file && imageUrl(item.file) : item.url;
                let a;
                if (b.type === 'files' && address) { a = el('a'); a.href = address; a.target = '_blank'; a.rel = 'noopener'; } else a = address ? setLink(el('a'), address) : el('span');
                a.textContent = item.label || (b.type === 'files' ? 'Open PDF' : item.url);
                li.append(a);
                list.append(li);
            });
            box.append(list);
        }
        return box;
    }
    /* Keeps the top bar, logo, menu and footer, and replaces only the middle of the page. */
    function pageArea() {
        let main = $('#sitePage');
        if (!main) {
            const keep = ['.top-bar', '.main-header', '.site-footer'].map((s) => $(s));
            Array.from(document.body.children).forEach((n) => { if (!keep.includes(n) && n.tagName !== 'SCRIPT' && n.tagName !== 'STYLE') n.remove(); });
            main = el('main', 'site-page');
            main.id = 'sitePage';
            $('.site-footer').before(main);
        }
        return main;
    }

    /* ---------- Library Catalog results page ---------- */
    let catalogPageReady = false;
    function showCatalogPage(c) {
        const main = pageArea();
        main.classList.add('catalog-page');
        const tab = c && c.search && c.search.tabs && c.search.tabs[0];
        const filters = (tab ? tab.options : 'Keyword, Title, Author, Publisher, ISBN, Call No.').split(',').map((o) => o.trim()).filter(Boolean);
        if (!catalogPageReady) {
            catalogPageReady = true;
            const inner = el('div', 'site-page-inner');
            const card = el('div', 'search-card catalog-search-card'), body = el('div', 'search-body');
            const form = el('form', 'search-input-group');
            form.setAttribute('role', 'search');
            const input = el('input');
            input.type = 'search';
            input.id = 'catalogInput';
            input.setAttribute('aria-label', 'Search the Library Catalog');
            const go = el('button', 'search-btn', 'Search');
            go.type = 'submit';
            form.append(input, go);
            const options = el('div', 'search-options');
            options.setAttribute('role', 'radiogroup');
            options.setAttribute('aria-label', 'Search in');
            const results = el('div', 'search-results');
            results.id = 'searchResults';
            results.setAttribute('aria-live', 'polite');
            body.append(form, options);
            card.append(body, results);
            inner.append(el('h1', '', (tab && tab.tab) || 'Library Catalog'), card);
            main.replaceChildren(inner);
            /* Shows the words and filter from the address, and searches. */
            const fromAddress = () => {
                const q = new URLSearchParams(location.search);
                const words = (q.get('search') || '').trim(), by = q.get('by') || '';
                input.value = words;
                const want = options.querySelector('input[value="' + CSS.escape(by) + '"]') || options.querySelector('input');
                if (want) want.checked = true;
                if (words) window.CatalogSearch.run(words, want ? want.value : '');
                else { results.replaceChildren(); input.focus(); }
            };
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                const words = input.value.trim();
                if (!words) { input.focus(); return; }
                const chosen = options.querySelector('input:checked');
                history.pushState(null, '', 'index.html?' + new URLSearchParams({ search: words, by: chosen ? chosen.value : '' }));
                fromAddress();
            });
            window.addEventListener('popstate', fromAddress);
            main.fromAddress = fromAddress;
        }
        const options = $('.catalog-search-card .search-options'), chosenNow = options.querySelector('input:checked');
        options.replaceChildren(...filters.map((name) => {
            const label = el('label', 'radio-option clickable-filter'), radio = el('input');
            radio.type = 'radio';
            radio.name = 'catalogFilter';
            radio.value = name.replace(/[<>"&]/g, '');
            label.append(radio, ' ' + radio.value);
            return label;
        }));
        if (chosenNow) { const again = options.querySelector('input[value="' + CSS.escape(chosenNow.value) + '"]'); if (again) again.checked = true; }
        $('#catalogInput').placeholder = (tab && tab.placeholder) || 'Search Library Catalog...';
        document.title = ((tab && tab.tab) || 'Library Catalog') + ' search - Chepauk Campus Library';
        if (!main.searched) { main.searched = true; main.fromAddress(); }
    }

    /* ---------- OER (Open Educational Resources) results page ---------- */
    /* index.html?oer=words&type=Books. The left side lists only the kinds that were found. */
    let oerPageReady = false;
    let oerGoogleId = '';
    function showOerPage(c) {
        const main = pageArea();
        main.classList.add('catalog-page', 'oer-page');
        const tab = c && c.search && c.search.tabs && c.search.tabs[3];
        const name = 'OER (Open Educational Resources)';
        oerGoogleId = (c && c.search && c.search.oerHelper) || '';
        window.OER_SETTINGS = (c && c.oer) || {};
        if (!oerPageReady) {
            oerPageReady = true;
            const inner = el('div', 'site-page-inner oer-page-inner');
            const top = el('div', 'oer-top');
            const back = el('a', 'oer-home', '← Home');
            back.href = 'index.html';
            top.append(back, el('h1', '', name));
            const card = el('div', 'search-card catalog-search-card oer-search-card'), body = el('div', 'search-body');
            const form = el('form', 'search-input-group');
            form.setAttribute('role', 'search');
            const input = el('input');
            input.type = 'search';
            input.id = 'oerInput';
            input.setAttribute('aria-label', 'Search free and open educational resources');
            const go = el('button', 'search-btn', 'Search');
            go.type = 'submit';
            form.append(input, go);
            const note = el('p', 'oer-note');
            note.append('Ministry of Education schemes (SWAYAM, NPTEL, NDLI, e-PG Pathshala, Shodhganga and more), other Government of India repositories, Tamil digital libraries, and international government and university sources. Use the filters on the left; results open on each source\u2019s own website. Check the terms of use there and give credit to the author.');
            body.append(form, note);
            card.append(body);
            const results = el('div', 'oer-results');
            results.id = 'oerResults';
            results.setAttribute('aria-live', 'polite');
            inner.append(top, card, results);
            main.replaceChildren(inner);
            const fromAddress = () => {
                const q = new URLSearchParams(location.search);
                const words = (q.get('oer') || '').trim(), type = q.get('type') || '';
                input.value = words;
                if (!words) { results.replaceChildren(); input.focus(); return; }
                if (!window.OerSearch) return;
                if (window.OerSearch.words() === words) window.OerSearch.select(type);
                else window.OerSearch.run(words, type, results, (kindName) => history.pushState(null, '', 'index.html?' + new URLSearchParams({ oer: words, type: kindName })), oerGoogleId);
            };
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                const words = input.value.trim();
                if (!words) { input.focus(); return; }
                const type = new URLSearchParams(location.search).get('type') || '';
                history.pushState(null, '', 'index.html?' + new URLSearchParams({ oer: words, type }));
                if (window.OerSearch && window.OerSearch.words() === words) window.OerSearch.run(words, type, results, (k) => history.pushState(null, '', 'index.html?' + new URLSearchParams({ oer: words, type: k })), oerGoogleId);
                else fromAddress();
            });
            window.addEventListener('popstate', fromAddress);
            main.fromAddress = fromAddress;
        }
        $('#oerInput').placeholder = (tab && tab.placeholder) || 'Search courses, e-content, exam papers and theses...';
        document.title = name + ' search - Chepauk Campus Library';
        if (!main.searched) { main.searched = true; main.fromAddress(); }
    }

    function showPage(c) {
        const main = pageArea();
        const page = c.pages.find((p) => p.slug === pageSlug), inner = el('div', 'site-page-inner');
        const split = page && window.isMenuPage(c, page.slug) ? window.pageTopics(page) : null;
        const topic = split && split.topics.find((t) => t.slug === partSlug);
        const title = topic ? topic.title : page ? page.title : 'Page not found';
        if (topic) {
            const path = el('p', 'page-path');
            path.textContent = page.title + ' / ' + topic.title;
            inner.append(path);
        }
        inner.append(el('h1', '', title));
        if (topic) topic.blocks.forEach((b, i) => inner.append(pageBlock(i ? b : { ...b, heading: '' })));
        else if (split && split.topics.length) {
            split.intro.forEach((b) => inner.append(pageBlock(b)));
            if (editMode) split.topics.forEach((t) => {
                inner.append(el('div', 'topic-note', 'Opens as its own page from the menu'));
                t.blocks.forEach((b) => inner.append(pageBlock(b)));
            });
            else {
                const list = el('ul', 'page-links');
                split.topics.forEach((t) => { const li = el('li'); li.append(makeLink({ label: t.title, url: t.address })); list.append(li); });
                inner.append(list);
            }
        } else if (page) page.blocks.forEach((b) => inner.append(pageBlock(b)));
        else {
            const p = el('p', '', 'This page is not available. '), a = el('a', '', 'Go to the home page');
            a.href = 'index.html';
            a.style.textDecoration = 'underline';
            p.append(a);
            inner.append(p);
        }
        main.replaceChildren(inner);
        document.title = title + ' - Chepauk Campus Library';
    }

    function showHome(c) {
        showSlides(c.hero.images.filter((p) => p.image));

        ['catalog', 'onos', 'etd', 'oer'].forEach((key, i) => {
            const tab = c.search.tabs[i];
            if (!tab) return;
            searchConfig[key].placeholder = tab.placeholder;
            searchConfig[key].options = key === 'oer' ? [] : tab.options.split(',').map((o) => o.trim()).filter(Boolean)
                .map((o) => o.replace(/[<>"&]/g, ''));   /* OER: no choices under the search box */
            const btn = $$('.tab-btn')[i];
            btn.textContent = tab.tab;
            if (key === 'oer') { const sub = document.createElement('span'); sub.className = 'tab-sub'; sub.textContent = '(Open Educational Resources)'; btn.append(sub); }
            if (btn.classList.contains('active')) switchSearchTab(key, btn);
        });

        newsLine([{ id: 'events', data: c.events }, { id: 'news', data: c.news }]);

        setText('.section-title-main', c.arrivals.heading);
        arrivals = c.arrivals.items;
        bookList.splice(0, bookList.length, ...(arrivals.length ? arrivals : [{}]));
        currentIndex = currentIndex % bookList.length;
        window.renderCarousel = drawArrivals;
        drawArrivals();

        setText('.research-metrics-bg h2', c.research.heading);
        setText('.research-metrics-bg .subtitle', c.research.subtitle);
        if (editMode) animated = true;
        const r = c.research;
        [r.scopusPublications, r.scopusCitations, r.scopusHIndex, r.wosPublications, r.wosCitations, r.wosHIndex].forEach((value, i) => {
            const n = parseInt(String(value).replace(/[^0-9]/g, ''), 10) || 0, counter = $$('.counter')[i];
            counter.dataset.target = n;
            if (animated) counter.textContent = n.toLocaleString();
        });

        const banners = $$('.duo-banner');
        banners[0].textContent = c.papers.heading;
        banners[1].textContent = c.unomBooks.heading;
        fillLoop($('.scroll-rtl'), c.papers.items, 6, 5, (p) => {
            const card = linkCard('paper-card', p), info = el('div', 'cite-info');
            addLines(info, ['Citation: ' + p.citations, 'Year: ' + p.year]);
            card.append(cardImage(p.image, p.title || 'Paper Thumbnail'), info);
            return card;
        });
        fillLoop($('.scroll-ltr'), c.unomBooks.items, 6, 5, (b) => {
            const card = linkCard('unom-book-card', b), info = el('div', 'book-code');
            addLines(info, [b.accNo, b.callNo]);
            card.append(cardImage(b.image, b.title || 'Book Front Page'), info);
            return card;
        });

        setText('.publisher-section h2', c.publishers.heading);
        fillLoop($('.publisher-carousel-track'), c.publishers.items, 8, 3, (p) => {
            const card = linkCard('publisher-card', p), known = /^(\d\d)\.PNG$/.exec(p.image), n = known ? known[1] - 1 : -1;
            let logo;
            if (PUBLISHERS[n]) {
                /* The first 32 logos come from one clear file, 8 in each row. */
                logo = el('div', 'publisher-logo');
                logo.style.backgroundPosition = (n % 8) / 7 * 100 + '% ' + Math.floor(n / 8) / 3 * 100 + '%';
            } else { logo = cardImage(p.image, ''); logo.className = 'publisher-photo'; }
            card.append(logo);
            const name = PUBLISHERS[n] && (p.name === PUBLISHERS[n][0] || !p.name) ? PUBLISHERS[n][1] : p.name;
            if (name) card.append(el('div', 'publisher-name', name));
            return card;
        });

        [['.srr', c.ranganathan], ['.heritage', c.about]].forEach(([prefix, d]) => {
            const box = $(prefix + '-content-box');
            setText(prefix + '-content-box h2', d.heading);
            setText(prefix === '.srr' ? '#srrTab' : '#aboutTab', d.heading);
            setText(prefix + '-content-box .tagline', d.tagline);
            $$('p, .more-link', box).forEach((n) => n.remove());
            d.text.split(/\n+/).filter((t) => t.trim()).forEach((t) => box.append(el('p', '', t)));
            if (d.link) {
                const more = setLink(el('a', 'more-link', 'More'), d.link);
                more.setAttribute('aria-label', 'More about ' + d.heading.replace(/^about\s+/i, ''));
                box.append(more);
            }
            setImage(prefix + '-image-box img', d.image);
        });

        setText('.reviews-section-title', c.testimonials.heading);
        fillLoop($('.reviews-track'), c.testimonials.items, 3, 35 / 3, (t) => {
            const card = el('div', 'review-card'), wrap = el('div'), info = el('div', 'reviewer-info'), details = el('div', 'reviewer-details');
            const initials = t.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
            details.append(el('h4', '', t.name), el('p', '', t.role));
            info.append(el('div', 'reviewer-avatar', initials), details);
            wrap.append(info, el('p', 'review-text', t.text));
            card.append(wrap);
            return card;
        });
    }

    /* ---------- ONOS tab: find a journal in the list kept in the admin portal ---------- */
    function setUpJournals() {
        const input = $('#searchInput'), box = el('div', 'journal-box'), FIRST = 50;
        let journals = null, loading = null, all = false, limit = FIRST;
        box.hidden = true;
        $('#searchResults').before(box);
        const load = () => {
            loading = loading || fetch('journals.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : { items: [] }))
                .then((d) => { journals = d.items.filter((j) => j.name).map((j) => ({ ...j, words: [j.name, j.publisher, j.subject, j.issn, String(j.issn).replace(/-/g, '')].join(' ').toLowerCase() })); })
                .catch(() => { loading = null; journals = []; });
            return loading;
        };
        const button = (label, run) => { const b = el('button', '', label); b.type = 'button'; b.addEventListener('click', run); return b; };
        function row(j) {
            const li = el('li'), info = el('div'), open = safeUrl(j.link);
            info.append(el('strong', '', j.name));
            const more = [j.publisher, j.subject, j.issn && 'ISSN ' + j.issn].filter(Boolean).join(', ');
            if (more) info.append(el('span', '', more));
            li.append(info);
            const add = (label, url, name) => { const a = setLink(el('a', name, label), url); a.setAttribute('aria-label', label + ': ' + j.name); li.append(a); };
            if (/^https?:/.test(open)) add('Open', open, 'open');
            if (j.issn || j.publisher) add('Find in ONOS', onosAddress(j.issn || j.name, j.issn ? 'ISSN' : 'Journal Title'), '');
            return li;
        }
        /* This note is always shown under the ONOS search box. */
        const note = el('p', 'onos-note', 'Note: Log in using your INFED account (available at the Library)');
        async function draw() {
            if (searchType !== 'onos') { box.hidden = true; return; }
            if (box.hidden) { box.replaceChildren(note); box.hidden = false; }
            await load();
            if (searchType !== 'onos') return;
            const chosen = $('input[name="searchFilter"]:checked'), filter = chosen ? chosen.value : '';
            /* An author or an article title is not the name of a journal. */
            if (!journals.length || /author|article/i.test(filter)) { box.replaceChildren(note); return; }
            const words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean), typed = words.join('').length > 1;
            if (!typed && !all) {
                box.replaceChildren(note, button('See the ONOS publishers (' + journals.length.toLocaleString('en-IN') + ')', () => { all = true; draw(); }));
                return;
            }
            const found = typed ? journals.filter((j) => words.every((w) => j.words.includes(w))) : journals.slice();
            const first = (j) => (j.name.toLowerCase().startsWith(words[0] || '') ? 0 : 1);
            if (typed) found.sort((a, b) => first(a) - first(b));
            const list = el('ul', 'journal-list');
            list.append(...found.slice(0, limit).map(row));
            if (found.length > limit) { const li = el('li'); li.append(button('Show more', () => { const top = list.scrollTop; limit += FIRST; draw().then(() => { $('.journal-list').scrollTop = top; }); })); list.append(li); }
            box.replaceChildren(note, ...(found.length ? [el('p', '', found.length.toLocaleString('en-IN') + (typed ? ' found in our ONOS list' : ' in our ONOS list')), list] : []));
        }
        const fresh = () => { limit = FIRST; draw(); };
        input.addEventListener('input', fresh);
        $('#optionsContainer').addEventListener('change', fresh);
        $('#optionsContainer').addEventListener('click', () => setTimeout(fresh));
        $$('.tab-btn').forEach((b) => b.addEventListener('click', () => { all = false; fresh(); }));
    }
    if (!editMode && onHome) setUpJournals();

    /* New Arrival: swipe (or drag with the mouse) left and right, without an end. */
    function setUpSwipe() {
        const area = $('.carousel-viewport'), track = $('#carouselTrack');
        let pointer = null, startX = 0, shift = 0;
        const pause = (seconds) => { window.arrivalsPausedUntil = Date.now() + seconds * 1000; };
        const pitch = () => (track.children.length > 1 ? track.children[1].offsetLeft - track.children[0].offsetLeft : 0) || 80;
        const step = (by) => { currentIndex = (currentIndex + by + arrivals.length) % arrivals.length; drawArrivals(); };
        area.addEventListener('dragstart', (e) => e.preventDefault());
        area.addEventListener('pointerdown', (e) => {
            if (!arrivals.length || pointer !== null || e.button) return;
            pointer = e.pointerId;
            startX = e.clientX;
            shift = 0;
            area.setPointerCapture(pointer);
            track.style.transition = 'none';
            pause(60);
        });
        area.addEventListener('pointermove', (e) => {
            if (e.pointerId !== pointer) return;
            const size = pitch();
            shift = e.clientX - startX;
            while (Math.abs(shift) > size) {
                const way = Math.sign(shift);
                step(-way);
                startX += way * size;
                shift -= way * size;
            }
            track.style.transform = 'translateX(' + shift + 'px)';
        });
        const finish = (e) => {
            if (e.pointerId !== pointer) return;
            pointer = null;
            const size = pitch();
            if (e.type === 'pointerup' && Math.abs(shift) > Math.min(30, size / 3)) {
                const way = Math.sign(shift);
                step(-way);
                track.style.transform = 'translateX(' + (shift - way * size) + 'px)';
            }
            track.getBoundingClientRect();
            track.style.transition = 'transform 0.25s ease-out';
            track.style.transform = 'translateX(0)';
            pause(6);
        };
        area.addEventListener('pointerup', finish);
        area.addEventListener('pointercancel', finish);
    }
    if (!editMode && onHome) setUpSwipe();

    const reveal = () => document.documentElement.classList.remove('content-loading');
    window.SiteContent = { apply: (c, resolve) => { try { apply(window.upgradeContent(c), resolve); } finally { reveal(); } } };

    if (!editMode) {
        fetch('content.json', { cache: 'no-cache' })
            .then((res) => { if (!res.ok) throw new Error('content.json: ' + res.status); return res.json(); })
            .then((c) => window.SiteContent.apply(c))
            .catch((err) => { console.warn('Showing the built-in content.', err); if (searchWords !== null) showCatalogPage(null); if (oerWords !== null) showOerPage(null); })
            .finally(reveal);
    }
})();
