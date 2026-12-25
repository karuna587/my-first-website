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
    /* Dr. S.R. Ranganathan and About University Library each get a page of their own for the
       "More" button. It starts with the same photo and text. An empty address means no button. */
    function addMorePages(c) {
        [c.ranganathan, c.about].forEach((d) => {
            if (!d || d.link !== undefined) return;
            let page = c.pages.find((p) => p.title.toLowerCase() === d.heading.trim().toLowerCase());
            if (!page) {
                page = window.makePage(c.pages, d.heading);
                if (d.image) page.blocks.push({ type: 'photo', heading: '', image: d.image, caption: '' });
                page.blocks.push({ type: 'text', heading: d.tagline, text: d.text.replace(/\n+/g, '\n\n') });
            }
            d.link = window.PAGE_ADDRESS + page.slug;
        });
        return c;
    }
    window.upgradeContent = function (c) {
        /* Big photos were made smaller (same picture, quicker to open). Old names are changed to the new files. */
        const smaller = { 'Universityimg.png': 'Universityimg.jpg', 'uni image.png': 'uni-image.jpg', 's r r photo.png': 'srr-photo.jpg' };
        (function rename(o) {
            if (!o || typeof o !== 'object') return;
            Object.keys(o).forEach((k) => { if (typeof o[k] === 'string' && smaller[o[k]]) o[k] = smaller[o[k]]; else rename(o[k]); });
        })(c);
        /* The Library Catalog searches the library's own book list. Its Excel file has no
           Subject, Series or Accession No., so those filters are replaced. */
        if (!c.catalog) c.catalog = { updated: '' };
        const cat = c.search && c.search.tabs && c.search.tabs[0];
        if (cat && cat.options.replace(/\s/g, '').toLowerCase() === 'keyword,title,author,subject,isbn,series,callno.,accno.') cat.options = 'Keyword, Title, Author, Publisher, ISBN, Call No.';
        /* The fourth search tab: OER (Open Educational Resources). */
        if (c.search && Array.isArray(c.search.tabs) && c.search.tabs.length === 3) c.search.tabs.push({ tab: 'OER', placeholder: 'Search free books, articles, videos, images and courses...', options: 'Books, Journal Articles, Videos, Images, Courses and Lessons' });
        /* The OER tab is called "OER" and has no "All" filter: the results page shows every kind that was found. */
        const oer = c.search && c.search.tabs && c.search.tabs[3];
        if (oer && oer.tab === 'OER (Open Educational Resources)') oer.tab = 'OER';
        if (oer) oer.options = oer.options.split(',').map((o) => o.trim()).filter((o) => o && !/^all$/i.test(o)).join(', ');
        /* Google Programmable Search Engine for the OER page. The first time, the filter "OER Websites" is added in front. */
        if (c.search && c.search.googleId === undefined) c.search.googleId = '';
        if (oer && !oer.websitesAdded) {
            oer.websitesAdded = true;
            if (!/website/i.test(oer.options)) oer.options = 'OER Websites, ' + oer.options;
        }
        /* OER sources section of the Admin Portal: your own extra sources and the Subject filter list. */
        if (!c.oer) c.oer = { sources: [], subjects: 'Commerce, Economics, English, Tamil, History, Political Science, Sociology, Psychology, Education, Library and Information Science, Management, Law, Mathematics, Statistics, Physics, Chemistry, Botany, Zoology, Computer Science, Geography, Philosophy' };
        if (!Array.isArray(c.oer.sources)) c.oer.sources = [];
        /* OER now searches only Government of India and INFLIBNET sources. The filters are set once. */
        if (oer && !oer.govSources) {
            oer.govSources = true;
            oer.placeholder = 'Search courses, e-content, exam papers and theses...';
            oer.options = 'All sources, UG and PG courses, Competitive and entrance exams, Theses and research';
        }
        /* The main photo became a list of photos. */
        if (!Array.isArray(c.hero.images)) c.hero = { images: [{ name: 'University of Madras Campus Building', image: c.hero.image, link: '' }] };
        if (Array.isArray(c.pages)) return addMorePages(c);
        c.pages = [];
        [c.header.menu, c.topbar.links, c.footer.links].forEach((list) => list.forEach((item) => {
            const url = (item.url || '').trim(), label = (item.label || '').trim();
            if (!label || (url && url !== '#')) return;
            if (/^home$/i.test(label)) { item.url = 'index.html'; return; }
            const page = c.pages.find((p) => p.title.toLowerCase() === label.toLowerCase()) || window.makePage(c.pages, label);
            item.url = window.PAGE_ADDRESS + page.slug;
        }));
        return addMorePages(c);
    };
})();
