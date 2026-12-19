/* Adds the "pages" list to content saved before pages existed, and gives every
   empty menu, top bar and Quick Links address its own page. Used by the website and the portal. */
(function () {
    'use strict';
    window.PAGE_ADDRESS = 'index.html?page=';
    window.makePage = function (pages, title) {
        const stem = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'page';
        let slug = stem;
        for (let n = 2; pages.some((p) => p.slug === slug); n++) slug = stem + '-' + n;
        const page = { slug: slug, title: title.trim(), blocks: [] };
        pages.push(page);
        return page;
    };
    /* A page named in the main menu is divided at its headings: every heading starts a page
       of its own. Parts without a heading belong to the heading above them. */
    window.isMenuPage = function (c, slug) {
        return c.header.menu.some((m) => !m.sub && m.url === window.PAGE_ADDRESS + slug);
    };
    window.pageTopics = function (page) {
        const intro = [], topics = [];
        page.blocks.forEach((b) => {
            const title = (b.heading || '').trim();
            if (title) {
                const stem = title.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'part';
                let slug = stem;
                for (let n = 2; topics.some((t) => t.slug === slug); n++) slug = stem + '-' + n;
                topics.push({ slug: slug, title: title, blocks: [b], address: window.PAGE_ADDRESS + page.slug + '&part=' + encodeURIComponent(slug) });
            } else (topics.length ? topics[topics.length - 1].blocks : intro).push(b);
        });
        return { intro: intro, topics: topics };
    };
    window.upgradeContent = function (c) {
        /* The main photo became a list of photos. */
        if (!Array.isArray(c.hero.images)) c.hero = { images: [{ name: 'University of Madras Campus Building', image: c.hero.image, link: '' }] };
        if (Array.isArray(c.pages)) return c;
        c.pages = [];
        [c.header.menu, c.topbar.links, c.footer.links].forEach((list) => list.forEach((item) => {
            const url = (item.url || '').trim(), label = (item.label || '').trim();
            if (!label || (url && url !== '#')) return;
            if (/^home$/i.test(label)) { item.url = 'index.html'; return; }
            const page = c.pages.find((p) => p.title.toLowerCase() === label.toLowerCase()) || window.makePage(c.pages, label);
            item.url = window.PAGE_ADDRESS + page.slug;
        }));
        return c;
    };
})();
