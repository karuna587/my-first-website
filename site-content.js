/* Fills the homepage with the content saved from the admin portal (content.json).
   If content.json cannot be loaded, the text already written in index.html stays. */
(function () {
    'use strict';
    const $ = (sel, root) => (root || document).querySelector(sel);
    const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
    const editMode = new URLSearchParams(location.search).has('edit') && window.parent !== window;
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
        if (/^https?:/i.test(a.getAttribute('href'))) { a.target = '_blank'; a.rel = 'noopener'; }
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
        if (path) img.src = imageUrl(path);
        return img;
    }
    function linkCard(className, item) {
        const card = item.link ? setLink(el('a'), item.link) : el('div');
        card.className = className;
        if (item.title) card.title = item.title;
        return card;
    }

    function infoCard(box, data) {
        box.replaceChildren(el('h3', '', data.heading));
        if (!data.items.length) { box.append(el('p', '', data.emptyText)); return; }
        const list = el('ul', 'info-list');
        data.items.forEach((item) => {
            const li = el('li');
            if (item.date) li.append(el('span', 'info-date', showDate(item.date)));
            const title = item.link ? setLink(el('a'), item.link) : el('span');
            title.className = 'info-title';
            title.textContent = item.title;
            li.append(title);
            if (item.description) li.append(el('p', '', item.description));
            list.append(li);
        });
        box.append(list);
    }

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
        const login = $('#loginLink');
        $('.top-right').replaceChildren(...c.topbar.links.map(makeLink), login);

        setImage('.logo-img', c.header.logo);
        setImage('.footer-logo', c.header.logo);
        setText('.logo-area h1', c.header.title);
        setText('.logo-area p', c.header.subtitle);
        $('.nav-links').replaceChildren(...c.header.menu.map((m) => { const li = el('li'); li.append(makeLink(m)); return li; }));

        setImage('.hero-img', c.hero.image);

        ['catalog', 'onos', 'etd'].forEach((key, i) => {
            const tab = c.search.tabs[i];
            searchConfig[key].placeholder = tab.placeholder;
            searchConfig[key].options = tab.options.split(',').map((o) => o.trim()).filter(Boolean)
                .map((o) => o.replace(/[<>"&]/g, ''));
            const btn = $$('.tab-btn')[i];
            btn.textContent = tab.tab;
            if (btn.classList.contains('active')) switchSearchTab(key, btn);
        });

        const boxes = $$('.info-card-box');
        infoCard(boxes[0], c.events);
        infoCard(boxes[1], c.news);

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
            const n = parseInt(String(value).replace(/[^0-9]/g, ''), 10) || 0;
            const counter = $$('.counter')[i];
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

        setText('.library-resources-bg h2', c.resources.heading);
        const shown = $('.lib-card.animate-slide') || editMode;
        $('.lib-grid').replaceChildren(...c.resources.items.map((item) => {
            const card = el('div', 'lib-card' + (shown ? ' animate-slide' : ''));
            const icon = el('div', 'lib-icon-box'), info = el('div', 'lib-card-info');
            icon.append(el('i', 'fa-solid ' + String(item.icon).replace(/[^\w-]/g, '')));
            info.append(el('div', 'count', item.count), el('div', 'label', item.label));
            card.append(icon, info);
            return card;
        }));
        if (!shown) {
            const watcher = new IntersectionObserver((entries) => {
                if (!entries.some((e) => e.isIntersecting)) return;
                $$('.lib-card').forEach((card, i) => setTimeout(() => card.classList.add('animate-slide'), i * 100));
                watcher.disconnect();
            }, { threshold: 0.2 });
            watcher.observe($('#libraryResourcesSection'));
        }

        setText('.publisher-section h2', c.publishers.heading);
        fillLoop($('.publisher-carousel-track'), c.publishers.items, 8, 40 / 31, (p) => {
            const card = linkCard('publisher-card', p), box = el('div', 'publisher-logo-box');
            box.append(cardImage(p.image, p.name));
            card.append(box);
            return card;
        });

        [['.srr', c.ranganathan], ['.heritage', c.about]].forEach(([prefix, d]) => {
            const box = $(prefix + '-content-box');
            setText(prefix + '-content-box h2', d.heading);
            setText(prefix + '-content-box .tagline', d.tagline);
            $$('p', box).forEach((p) => p.remove());
            d.text.split(/\n+/).filter((t) => t.trim()).forEach((t) => box.append(el('p', '', t)));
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
    }

    const reveal = () => document.documentElement.classList.remove('content-loading');
    window.SiteContent = { apply: (c, resolve) => { try { apply(c, resolve); } finally { reveal(); } } };

    if (!editMode) {
        fetch('content.json', { cache: 'no-cache' })
            .then((res) => { if (!res.ok) throw new Error('content.json: ' + res.status); return res.json(); })
            .then((c) => window.SiteContent.apply(c))
            .catch((err) => console.warn('Showing the built-in content.', err))
            .finally(reveal);
    }
})();
