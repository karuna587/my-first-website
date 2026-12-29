/* OER (Open Educational Resources) search - Government of India and INFLIBNET sources only.
   Sources: SWAYAM, SWAYAM Plus, NPTEL, e-PG Pathshala, e-Adhyayan, e-Pathya, CEC, eGyanKosh,
            NDLI (National Digital Library of India), Shodhganga, Shodhgangotri.
   These websites do not allow other websites to read their results directly, so this page builds
   the right search address for each source (with the filters that source understands) and the
   results open on the source's own website. Nothing is copied to this website.
   Filters on the left work like OERSI: Source, Level, Material type, Year, Language. */
(function () {
    'use strict';

    function el(tag, className, text) {
        const n = document.createElement(tag);
        if (className) n.className = className;
        if (text !== undefined && text !== null) n.textContent = text;
        return n;
    }
    const enc = encodeURIComponent;
    const THIS_YEAR = new Date().getFullYear();

    /* ---------- Filter choices ---------- */
    const LEVELS = [
        ['ug', 'Undergraduate (UG)'],
        ['pg', 'Postgraduate (PG)'],
        ['exam', 'Competitive exams'],
        ['entrance', 'Entrance exams'],
        ['research', 'Research (PhD)']
    ];
    const KINDS = [
        ['course', 'Online courses (MOOCs)'],
        ['module', 'e-Content modules'],
        ['video', 'Video lectures'],
        ['book', 'e-Books & study material'],
        ['paper', 'Question papers'],
        ['thesis', 'Theses & synopses'],
        ['lab', 'Virtual labs & experiments'],
        ['article', 'Research articles & reports'],
        ['docs', 'Laws, debates & official records'],
        ['heritage', 'Rare books, maps & archives']
    ];
    const LANGS = [['', 'Any language'], ['eng', 'English'], ['hin', 'Hindi'], ['tam', 'Tamil']];

    /* ---------- The sources (who runs them and what they offer) ---------- */
    const SOURCES = [
        { id: 'swayam', name: 'SWAYAM', home: 'https://swayam.gov.in/', by: 'Ministry of Education, Government of India',
          about: 'India’s national MOOC platform: free undergraduate and postgraduate courses across engineering, sciences, humanities, management and law.' },
        { id: 'nptel', name: 'NPTEL', home: 'https://nptel.ac.in/', by: 'IITs and IISc',
          about: 'Open video lectures, transcripts and problem sets, mainly for engineering, technology and core sciences.' },
        { id: 'swayamprabha', name: 'SWAYAM Prabha', home: 'https://www.swayamprabha.gov.in/', by: 'Ministry of Education, Government of India',
          about: 'Educational TV channels (DTH) with lectures for school, UG, PG and exam preparation; searched through NDLI.' },
        { id: 'epgp', name: 'e-PG Pathshala', home: 'https://epgp.inflibnet.ac.in/', by: 'INFLIBNET Centre for UGC',
          about: 'Peer-reviewed, curriculum-based e-text modules and video lectures in 70+ postgraduate subjects.' },
        { id: 'eadhyayan', name: 'e-Adhyayan', home: 'https://epgp.inflibnet.ac.in/', by: 'INFLIBNET Centre',
          about: 'Companion to e-PG Pathshala with 700+ open-access postgraduate e-books.' },
        { id: 'ndli', name: 'NDLI', full: 'National Digital Library of India', home: 'https://www.ndl.gov.in/', by: 'IIT Kharagpur for the Ministry of Education',
          about: 'Single-window library of open academic books, articles, lecture notes, question papers and exam material from Indian and global institutions.' },
        { id: 'vlab', name: 'Virtual Labs', home: 'https://www.vlab.co.in/', by: 'Ministry of Education (NMEICT), IIT Delhi and partner institutes',
          about: 'Online simulation labs and experiments in science and engineering.' },
        { id: 'shodhganga', name: 'Shodhganga', home: 'https://shodhganga.inflibnet.ac.in/', by: 'INFLIBNET Centre',
          about: 'Full-text PhD theses and dissertations from Indian universities.' },
        { id: 'shodhgangotri', name: 'Shodhgangotri', home: 'https://shodhgangotri.inflibnet.ac.in/', by: 'INFLIBNET Centre',
          about: 'Approved PhD research synopses (research in progress) from Indian universities.' },
        /* More free sources for university users */
        { id: 'egyankosh', name: 'eGyanKosh', home: 'https://egyankosh.ac.in/', by: 'IGNOU', about: 'IGNOU study material, e-books and video lectures.' },
        { id: 'cec', name: 'CEC', full: 'Consortium for Educational Communication', home: 'https://cec.nic.in/cec/', by: 'CEC (UGC Inter-University Centre)', about: 'e-Content modules and video lectures for undergraduate subjects; searched through NDLI.' },
        { id: 'eparlib', name: 'Parliament Digital Library', home: 'https://eparlib.sansad.in/', by: 'Lok Sabha Secretariat', about: 'Lok Sabha debates, committee reports and budget speeches.' },
        { id: 'indiacode', name: 'India Code', home: 'https://www.indiacode.nic.in/', by: 'Legislative Department, Ministry of Law and Justice', about: 'Central and state Acts.' },
        { id: 'nopr', name: 'NOPR', full: 'NIScPR Online Periodicals Repository', home: 'https://nopr.niscpr.res.in/', by: 'CSIR-NIScPR', about: 'Open-access Indian science journal articles.' },
        { id: 'krishikosh', name: 'Krishikosh', home: 'https://krishikosh.egranth.ac.in/', by: 'ICAR', about: 'Agriculture theses, old books and reports.' },
        { id: 'madurai', name: 'Project Madurai', home: 'https://www.projectmadurai.org/', by: 'Project Madurai volunteers', about: 'Free e-texts of Tamil literary classics. Search in Tamil or English.' },
        { id: 'noolaham', name: 'Noolaham', full: 'Noolaham Digital Library', home: 'https://noolaham.org/', by: 'Noolaham Foundation', about: 'Tamil books, periodicals and documents from Sri Lanka.' },
        { id: 'openstax', name: 'OpenStax', home: 'https://openstax.org/', by: 'Rice University', about: 'Free peer-reviewed textbooks.' },
        { id: 'arxiv', name: 'arXiv', home: 'https://arxiv.org/', by: 'Cornell University', about: 'Research papers in physics, mathematics, computer science, statistics and economics.' },
        { id: 'pmc', name: 'PubMed Central', home: 'https://pmc.ncbi.nlm.nih.gov/', by: 'US National Library of Medicine', about: 'Full-text biomedical and life-science articles.' },
        { id: 'ncbibooks', name: 'NCBI Bookshelf', home: 'https://www.ncbi.nlm.nih.gov/books/', by: 'US National Library of Medicine', about: 'Free medical and science books.' },
        { id: 'eric', name: 'ERIC', home: 'https://eric.ed.gov/', by: 'US Department of Education', about: 'Education research papers.' },
        { id: 'ntrs', name: 'NASA Technical Reports', home: 'https://ntrs.nasa.gov/', by: 'NASA', about: 'Technical reports and papers in science and engineering.' },
        { id: 'worldbank', name: 'World Bank Open Knowledge', home: 'https://openknowledge.worldbank.org/', by: 'World Bank', about: 'Reports and research papers on development and economics.' },
        { id: 'whoiris', name: 'WHO IRIS', home: 'https://iris.who.int/', by: 'World Health Organization', about: 'WHO publications and reports.' },
        { id: 'loc', name: 'Library of Congress', home: 'https://www.loc.gov/', by: 'US Library of Congress', about: 'Rare books, maps, manuscripts and photos free to view online (with the World Digital Library).' },
        { id: 'europeana', name: 'Europeana', home: 'https://www.europeana.eu/', by: 'European Union', about: 'Books, manuscripts, maps, art and archives free to reuse.' }
    ];
    /* Indian or global: the switch at the top of the results shows one group at a time. */
    const GLOBAL = new Set(['noolaham', 'openstax', 'arxiv', 'pmc', 'ncbibooks', 'eric', 'ntrs', 'worldbank', 'whoiris', 'loc', 'europeana']);
    SOURCES.forEach((x) => { x.region = GLOBAL.has(x.id) ? 'global' : 'india'; });
    const REGIONS = [['india', 'Indian sources'], ['global', 'Global sources']];
    const SOURCE = Object.fromEntries(SOURCES.map((s) => [s.id, s]));

    /* Free sites whose results cannot be read by the helper: offered as links (folded away) under the results. {q} = the search words. */
    const MORE_SITES = [
        ['india', 'SWAYAM Plus', 'https://swayamplus.education.gov.in/', 'Job-linked online courses with credits (Ministry of Education, IIT Madras)'],
        ['india', 'Spoken Tutorial', 'https://spoken-tutorial.org/', 'Video lessons on free software (IIT Bombay)'],
        ['india', 'FOSSEE', 'https://fossee.in/', 'Free software for science and engineering (IIT Bombay)'],
        ['india', 'Indian Culture Portal', 'https://indianculture.gov.in/', 'Rare books, manuscripts, archives and gazetteers (Ministry of Culture)'],
        ['india', 'Abhilekh Patal', 'https://www.abhilekh-patal.in/', 'National Archives of India records (sign-up for full records)'],
        ['india', 'National Mission for Manuscripts', 'https://www.namami.gov.in/', 'Catalogue of Indian manuscripts (Ministry of Culture)'],
        ['india', 'Bharatavani', 'https://bharatavani.in/', 'Dictionaries and knowledge in Indian languages (CIIL)'],
        ['india', 'Open Government Data', 'https://www.data.gov.in/', 'Government datasets'],
        ['india', 'MoSPI', 'https://www.mospi.gov.in/', 'Official statistics and survey reports'],
        ['india', 'Census of India', 'https://censusindia.gov.in/', 'Census tables and reports'],
        ['india', 'Reserve Bank of India', 'https://www.rbi.org.in/', 'Reports, bulletins and economic statistics'],
        ['india', 'Museums of India', 'https://museumsofindia.gov.in/', 'Museum objects with pictures and descriptions'],
        ['india', 'Tamil Digital Library', 'https://www.tamildigitallibrary.in/', 'Rare Tamil books, periodicals and manuscripts (Govt of Tamil Nadu)'],
        ['india', 'Tamil Virtual Academy', 'https://www.tamilvu.org/', 'Tamil literature, dictionaries and courses (Govt of Tamil Nadu)'],
        ['india', 'Roja Muthiah Research Library', 'https://www.rmrl.in/', 'Rare Tamil books, journals and newspapers'],
        ['india', 'Tamil Heritage Foundation', 'https://www.tamilheritage.org/', 'Tamil manuscripts, e-books, audio and video'],
        ['global', 'MIT OpenCourseWare', 'https://ocw.mit.edu/search/?q={q}', 'Course material and video lectures (MIT)'],
        ['global', 'Open Textbook Library', 'https://open.umn.edu/opentextbooks/', 'Open textbooks (University of Minnesota)'],
        ['global', 'LibreTexts', 'https://libretexts.org/', 'Open textbooks (UC Davis)'],
        ['global', 'MERLOT', 'https://www.merlot.org/merlot/materials.htm?keywords={q}', 'Peer-reviewed learning material (California State University)'],
        ['global', 'OpenLearn', 'https://www.open.edu/openlearn/', 'Free short courses (The Open University, UK)'],
        ['global', 'HathiTrust', 'https://babel.hathitrust.org/cgi/ls?q1={q}&lmt=ft', 'Public-domain digitised books'],
        ['global', 'UNESCO Digital Library', 'https://unesdoc.unesco.org/', 'UNESCO reports and publications'],
        ['global', 'CORE', 'https://core.ac.uk/search?q={q}', 'Open-access research papers (The Open University and Jisc)'],
        ['global', 'BASE', 'https://www.base-search.net/Search/Results?lookfor={q}', 'Search engine for open-access papers (Bielefeld University)'],
        ['global', 'Tamil Lexicon', 'https://dsal.uchicago.edu/dictionaries/tamil-lex', 'University of Madras Tamil Lexicon, searchable (University of Chicago)'],
        ['global', 'Cologne Tamil Lexicons', 'https://www.sanskrit-lexicon.uni-koeln.de/tamildictionaries/index.html', 'Digitised Tamil dictionaries (University of Cologne)'],
        ['global', 'Digital Tamil Studies', 'https://tamil.digital.utsc.utoronto.ca/', 'Tamil-language digital collections (University of Toronto)']
    ];

    /* ---------- Search addresses ---------- */
    /* NDLI: educationalLevel[]=ug|pg, inLanguage[]=eng, sourceOrganization[]=nptel|inflibnet_epgp|cec ... */
    function ndliHe(words, f, provider) {
        const p = new URLSearchParams({ key: words });
        if (f.levels.includes('ug')) p.append('educationalLevel[]', 'ug');
        if (f.levels.includes('pg')) p.append('educationalLevel[]', 'pg');
        if (f.lang) p.append('inLanguage[]', f.lang);
        if (provider) p.append('sourceOrganization[]', provider);
        return 'https://www.ndl.gov.in/he_search?' + p;
    }
    /* NDLI career development (competitive and entrance exams): examYear[]=2025 ... */
    function ndliCd(words, f) {
        const p = new URLSearchParams({ key: words });
        if (f.from && f.to && f.to - f.from <= 15) for (let y = f.to; y >= f.from; y--) p.append('examYear[]', String(y));
        return 'https://www.ndl.gov.in/cd_search?' + p;
    }
    /* DSpace sites (Shodhganga, Shodhgangotri, eGyanKosh): year range and newest first. */
    function dspace(site, words, f) {
        const p = new URLSearchParams({ query: words });
        if (f.from || f.to) {
            p.set('filtername', 'dateIssued');
            p.set('filterquery', '[' + (f.from || 1900) + ' TO ' + (f.to || THIS_YEAR) + ']');
            p.set('filtertype', 'equals');
        }
        if (f.newest) { p.set('sort_by', 'dc.date.issued_dt'); p.set('order', 'desc'); }
        return site + 'simple-search?' + p;
    }

    /* Each card is one search on one source. uses = the filters that source understands. */
    const CARDS = [
        { src: 'ndli', hs: 'ndli', title: 'NDLI – UG & PG study material', levels: ['ug', 'pg'], kinds: ['module', 'video', 'book', 'paper', 'course'],
          uses: ['level', 'language'], url: (w, f) => ndliHe(w, f),
          what: 'Books, lecture notes, e-content and university question papers marked for undergraduate and postgraduate courses.' },
        { src: 'ndli', hs: 'ndliexam', title: 'NDLI – Competitive & entrance exam material', levels: ['exam', 'entrance'], kinds: ['paper', 'book'],
          uses: ['year'], url: (w, f) => ndliCd(w, f),
          what: 'Previous question papers and practice sets (banking, SSC, railways, entrance tests and more) from NDLI Career Development.' },
        { src: 'swayam', hs: 'swayam', title: 'SWAYAM courses', levels: ['ug', 'pg'], kinds: ['course', 'video'],
          uses: [], lang: 'eng', url: (w) => 'https://swayam.gov.in/courses?search=' + enc(w),
          what: 'Free MOOCs from universities, UGC, CEC, IGNOU, NPTEL and other national coordinators.' },
        { src: 'nptel', hs: 'nptel', licence: 'CC BY-SA',  title: 'NPTEL courses & video lectures', levels: ['ug', 'pg'], kinds: ['course', 'video'],
          uses: [], noYear: true, lang: 'eng', url: (w) => 'https://nptel.ac.in/courses#q=' + enc(w),
          what: 'IIT and IISc courses with videos, transcripts and assignments. Use the UG / PG filter on the NPTEL page.' },
        { src: 'swayamprabha', hs: 'swayamprabha', title: 'SWAYAM Prabha video lectures', levels: ['ug', 'pg', 'exam'], kinds: ['video'],
          uses: ['level', 'language'], url: (w, f) => ndliHe(w, f, 'swayamprabha'), via: 'NDLI',
          what: 'Lectures from the SWAYAM Prabha TV channels, searched through NDLI.' },
        { src: 'epgp', hs: 'epgp', licence: 'CC BY-SA',  title: 'e-PG Pathshala modules', levels: ['pg', 'ug'], kinds: ['module', 'video'],
          uses: ['level', 'language'], url: (w, f) => ndliHe(w, f, 'inflibnet_epgp'), via: 'NDLI',
          what: 'e-PG Pathshala modules, searched through NDLI (NDLI lists every e-PG Pathshala module and links back to it).' },
        { src: 'eadhyayan', hs: 'eadhyayan', licence: 'CC BY-SA',  title: 'e-Adhyayan e-books', levels: ['pg', 'ug'], kinds: ['book'],
          uses: [], noYear: true, lang: 'eng', url: () => 'https://epgp.inflibnet.ac.in/', browse: true,
          what: 'Postgraduate e-books made from e-PG Pathshala. Opens on the e-PG Pathshala portal – choose e-Adhyayan there.' },
        { src: 'vlab', hs: 'vlab', title: 'Virtual Labs', levels: ['ug', 'pg'], kinds: ['lab'],
          uses: [], noYear: true, lang: 'eng', url: () => 'https://www.vlab.co.in/', browse: true,
          what: 'Simulation labs in science and engineering from IITs and partner institutes.' },
        { src: 'shodhganga', hs: 'shodhganga', title: 'Shodhganga theses', levels: ['research'], kinds: ['thesis'],
          uses: ['year', 'newest'], url: (w, f) => dspace('https://shodhganga.inflibnet.ac.in/', w, f),
          what: 'Full-text PhD theses from Indian universities.' },
        { src: 'shodhgangotri', hs: 'shodhgangotri', title: 'Shodhgangotri synopses', levels: ['research'], kinds: ['thesis'],
          uses: ['year', 'newest'], url: (w, f) => dspace('https://shodhgangotri.inflibnet.ac.in/', w, f),
          what: 'PhD synopses and research proposals (research in progress).' },
        /* More free sources (title-search links are used only if the helper is missing) */
        ...[
            ['egyankosh', ['ug', 'pg'], ['book', 'video', 'module'], 'IGNOU study material', (w) => 'https://egyankosh.ac.in/simple-search?query=' + enc(w), {}],
            ['cec', ['ug'], ['module', 'video'], 'CEC e-content and videos', (w) => 'https://www.ndl.gov.in/he_search?key=' + enc(w) + '&sourceOrganization%5B%5D=cec', { via: 'NDLI', uses: ['level', 'language'] }],
            ['eparlib', ['research', 'pg', 'exam'], ['docs'], 'Parliament debates and reports', (w) => 'https://eparlib.sansad.in/simple-search?query=' + enc(w), { lang: 'eng' }],
            ['indiacode', ['pg', 'research', 'exam'], ['docs'], 'Indian Acts (India Code)', (w) => 'https://www.indiacode.nic.in/simple-search?query=' + enc(w), { lang: 'eng' }],
            ['nopr', ['research', 'pg'], ['article'], 'CSIR journal articles (NOPR)', (w) => 'https://nopr.niscpr.res.in/simple-search?query=' + enc(w), { lang: 'eng' }],
            ['krishikosh', ['research', 'pg'], ['thesis', 'book', 'article'], 'Agriculture theses and reports (Krishikosh)', () => 'https://krishikosh.egranth.ac.in/', { lang: 'eng' }],
            ['madurai', ['ug', 'pg', 'research'], ['book'], 'Tamil classics (Project Madurai)', () => 'https://www.projectmadurai.org/pmworks.html', { noYear: true, lang: 'tam' }],
            ['noolaham', ['research', 'pg'], ['book', 'heritage'], 'Tamil documents (Noolaham)', (w) => 'https://noolaham.org/wiki/index.php?search=' + enc(w), { noYear: true, lang: 'tam' }],
            ['openstax', ['ug'], ['book'], 'Free textbooks (OpenStax)', () => 'https://openstax.org/subjects', { noYear: true, lang: 'eng', licence: 'CC BY' }],
            ['arxiv', ['research', 'pg'], ['article'], 'Research papers (arXiv)', (w) => 'https://arxiv.org/search/?searchtype=all&query=' + enc(w), { lang: 'eng' }],
            ['pmc', ['research', 'pg'], ['article'], 'Medical and life-science articles (PubMed Central)', (w) => 'https://pmc.ncbi.nlm.nih.gov/search/?term=' + enc(w), { lang: 'eng' }],
            ['ncbibooks', ['pg', 'research'], ['book'], 'Medical and science books (NCBI Bookshelf)', (w) => 'https://www.ncbi.nlm.nih.gov/books/?term=' + enc(w), { lang: 'eng' }],
            ['eric', ['research', 'pg'], ['article'], 'Education research (ERIC)', (w) => 'https://eric.ed.gov/?q=' + enc(w), { lang: 'eng' }],
            ['ntrs', ['research'], ['article'], 'NASA technical reports', (w) => 'https://ntrs.nasa.gov/search?q=' + enc(w), { lang: 'eng' }],
            ['worldbank', ['research', 'pg'], ['article', 'docs'], 'World Bank reports', (w) => 'https://openknowledge.worldbank.org/search?query=' + enc(w), { lang: 'eng' }],
            ['whoiris', ['research'], ['article', 'docs'], 'WHO publications', (w) => 'https://iris.who.int/search?query=' + enc(w), { lang: 'eng' }],
            ['loc', ['research'], ['heritage'], 'Library of Congress digital collections', (w) => 'https://www.loc.gov/search/?q=' + enc(w), {}],
            ['europeana', ['research'], ['heritage'], 'Europeana cultural heritage', (w) => 'https://www.europeana.eu/en/search?query=' + enc(w), {}]
        ].map(([src, levels, kinds, title, url, more]) => ({ src, hs: src, title, levels, kinds, uses: ['year'], url, what: SOURCES.find((x) => x.id === src).about, ...more }))
    ];

    /* ---------- Sources and subjects added in the Admin Portal (OER sources section) ---------- */
    const DEFAULT_SUBJECTS = 'Commerce, Economics, English, Tamil, History, Political Science, Sociology, Psychology, Education, Library and Information Science, Management, Law, Mathematics, Statistics, Physics, Chemistry, Botany, Zoology, Computer Science, Geography, Philosophy';
    let SUBJECTS = [];
    const KIND_WORDS = [['course', /course|mooc/i], ['module', /module|e-?content|lesson/i], ['video', /video|lecture/i], ['book', /book|study|material/i], ['paper', /question|paper|exam/i], ['thesis', /thes|dissert|synops/i]];
    function addCustom(settings) {
        for (let i = SOURCES.length - 1; i >= 0; i--) if (SOURCES[i].custom) SOURCES.splice(i, 1);
        for (let i = CARDS.length - 1; i >= 0; i--) if (CARDS[i].custom) CARDS.splice(i, 1);
        const list = (settings && Array.isArray(settings.sources)) ? settings.sources : [];
        list.forEach((x, i) => {
            const name = String(x.name || '').trim(), search = String(x.search || '').trim(), home = String(x.home || '').trim() || search;
            if (!name || !/^https:\/\//.test(home)) return;
            const id = 'c' + i, kindText = String(x.kind || '');
            const kinds = KIND_WORDS.filter(([, re]) => re.test(kindText)).map(([k]) => k);
            SOURCES.push({ id, name, home, by: String(x.by || '').trim() || 'Added by the library', about: kindText || 'Added by the library.', custom: true, region: 'both' });
            const hasQ = /^https:\/\//.test(search) && search.includes('{q}');
            CARDS.push({ src: id, hs: hasQ ? 'custom' : '', cid: i, custom: true, title: name, levels: ['ug', 'pg', 'exam', 'entrance', 'research'], kinds: kinds.length ? kinds : ['book', 'module'],
                uses: [], url: (w) => hasQ ? search.split('{q}').join(enc(w)) : home, browse: !hasQ,
                what: (kindText ? kindText + '. ' : '') + 'Added by the library.' });
        });
        Object.keys(SOURCE).forEach((k) => delete SOURCE[k]);
        SOURCES.forEach((x) => { SOURCE[x.id] = x; });
        SUBJECTS = String((settings && settings.subjects) || DEFAULT_SUBJECTS).split(',').map((t) => t.trim()).filter(Boolean);
    }
    function subjectGroup(f, onChange) {
        const box = groupBox('oer-fgroup oer-fsubject', 'Subject');
        const ul = el('ul', 'oer-flist oer-subjects');
        [''].concat(SUBJECTS).forEach((sub) => {
            const li = el('li'), lab = el('label', 'oer-fopt'), input = el('input');
            input.type = 'radio';
            input.name = 'oer-subject';
            input.checked = f.subject === sub;
            input.value = sub;
            input.addEventListener('change', () => { f.subject = sub; onChange(); });
            lab.append(input, el('span', 'oer-fname', sub || 'Any subject'));
            li.append(lab);
            ul.append(li);
        });
        box.append(ul, el('p', 'oer-fhelp', 'The subject is added to your search words in every source.'));
        return box;
    }

    /* Filter groups start closed; a group the user opens stays open while they use it. */
    const openGroups = new Set();
    function groupBox(cls, title) {
        const box = el('details', cls);
        box.open = openGroups.has(title);
        box.addEventListener('toggle', () => { if (box.open) openGroups.add(title); else openGroups.delete(title); });
        box.append(el('summary', 'oer-fhead', title));
        return box;
    }

    /* Choice from the home-page search box ("type" in the address). */
    function preset(type) {
        const t = String(type || '').toLowerCase();
        const f = { sources: [], levels: [], kinds: [], from: 0, to: 0, lang: '', newest: true, subject: '', region: (state && state.f && state.f.region) || 'india' };
        if (/ug|pg|course/.test(t)) f.levels = ['ug', 'pg'];
        else if (/competitive|entrance|exam/.test(t)) f.levels = ['exam', 'entrance'];
        else if (/thes|research/.test(t)) f.levels = ['research'];
        else if (/book/.test(t)) f.kinds = ['book'];
        else if (/video/.test(t)) f.kinds = ['video'];
        return f;
    }

    /* ---------- Page ---------- */
    let state = null;

    const inRegion = (card, f) => { const r = SOURCE[card.src] && SOURCE[card.src].region; return !r || r === 'both' || r === (f.region || 'india'); };
    function shown(card, f) {
        if (!inRegion(card, f)) return false;
        if (f.sources.length && !f.sources.includes(card.src)) return false;
        if (f.levels.length && !card.levels.some((l) => f.levels.includes(l))) return false;
        if (f.kinds.length && !card.kinds.some((k) => f.kinds.includes(k))) return false;
        if (skipWhy(card, f)) return false;
        return true;
    }
    /* A source that cannot keep to the year or language filter is left out (and named), so the list only holds matching items. */
    function skipWhy(card, f) {
        if ((f.from || f.to) && card.noYear) return 'year';
        if (f.lang && !card.uses.includes('language') && card.lang !== f.lang) return 'language';
        return '';
    }
    /* Material type of one result: fixed for most sources, read from the title for NDLI. */
    function kindsOf(x, card) {
        const t = String(x.title || '') + ' ' + String(x.note || '');
        if (card.hs === 'ndliexam') return /question|paper|previous|model test|mock|solved/i.test(t) ? ['paper'] : ['book'];
        if (card.hs === 'ndli') {
            if (/question paper|exam(ination)? paper|previous year|model paper/i.test(t)) return ['paper'];
            if (/video|lecture \d|\blecture\b/i.test(t)) return ['video'];
            if (/\bmooc\b|\bcourse\b/i.test(t)) return ['course'];
            if (/module|e-?content|lesson|\bunit\b|e-?text/i.test(t)) return ['module'];
            return ['book'];
        }
        return card.kinds;
    }

    function checkGroup(title, items, list, counts, onChange, open) {
        const box = groupBox('oer-fgroup', title);
        const ul = el('ul', 'oer-flist');
        items.forEach(([value, label]) => {
            const li = el('li'), lab = el('label', 'oer-fopt'), input = el('input');
            input.type = 'checkbox';
            input.value = value;
            input.checked = list.includes(value);
            input.addEventListener('change', () => {
                const i = list.indexOf(value);
                if (input.checked && i < 0) list.push(value);
                if (!input.checked && i >= 0) list.splice(i, 1);
                onChange();
            });
            lab.append(input, el('span', 'oer-fname', label));
            if (counts) lab.append(el('span', 'oer-count', String(counts[value] || 0)));
            li.append(lab);
            ul.append(li);
        });
        box.append(ul);
        return box;
    }

    function yearGroup(f, onChange) {
        const box = groupBox('oer-fgroup', 'Year');
        const row = el('div', 'oer-years');
        const make = (label, key) => {
            const lab = el('label', 'oer-year'), input = el('input');
            input.type = 'number';
            input.min = '1950';
            input.max = String(THIS_YEAR);
            input.placeholder = key === 'from' ? '1950' : String(THIS_YEAR);
            input.value = f[key] || '';
            input.addEventListener('change', () => {
                const v = parseInt(input.value, 10);
                f[key] = v >= 1900 && v <= THIS_YEAR + 1 ? v : 0;
                if (f.from && f.to && f.from > f.to) [f.from, f.to] = [f.to, f.from];
                onChange();
            });
            lab.append(el('span', '', label), input);
            return lab;
        };
        row.append(make('From', 'from'), make('To', 'to'));
        const quick = el('div', 'oer-quick');
        [['Last 2 years', 2], ['Last 5 years', 5], ['Last 10 years', 10], ['Any year', 0]].forEach(([label, n]) => {
            const b = el('button', 'oer-cat', label);
            b.type = 'button';
            b.setAttribute('aria-pressed', String(n ? f.to === THIS_YEAR && f.from === THIS_YEAR - n + 1 : !f.from && !f.to));
            b.addEventListener('click', () => { f.from = n ? THIS_YEAR - n + 1 : 0; f.to = n ? THIS_YEAR : 0; onChange(); });
            quick.append(b);
        });
        box.append(row, quick);
        return box;
    }

    function langGroup(f, onChange) {
        const box = groupBox('oer-fgroup', 'Language');
        const sel = el('select', 'oer-lang');
        sel.setAttribute('aria-label', 'Language');
        LANGS.forEach(([v, label]) => { const o = el('option', '', label); o.value = v; o.selected = f.lang === v; sel.append(o); });
        sel.addEventListener('change', () => { f.lang = sel.value; onChange(); });
        box.append(sel, el('p', 'oer-fhelp', 'Hindi is searched on NDLI, CEC, e-PG Pathshala and SWAYAM Prabha; Tamil also on Project Madurai and Noolaham. English keeps the English-language sources.'));
        return box;
    }

    function chipsFor(card, f) {
        const sent = [], not = [];
        const lv = f.levels.filter((l) => ['ug', 'pg'].includes(l)).map((l) => l.toUpperCase());
        if (lv.length) (card.uses.includes('level') ? sent : not).push('Level: ' + lv.join(', '));
        if (f.from || f.to) (card.uses.includes('year') ? sent : not).push('Year: ' + (f.from || '…') + '–' + (f.to || THIS_YEAR));
        if (f.lang) (card.uses.includes('language') ? sent : not).push('Language: ' + LANGS.find((l) => l[0] === f.lang)[1]);
        if (f.newest && card.uses.includes('newest')) sent.push('Newest first');
        return { sent, not };
    }


    /* ---------- Results pulled through the OER helper (Cloudflare Worker) ---------- */
    const hitCache = new Map(), PAGE = 20;
    function helperUrl(card, words, f, start, token) {
        const p = new URLSearchParams({ src: card.hs, q: state.words, start: String(start || 0), rows: String(PAGE) });
        if (f.subject) p.set('subject', f.subject);
        if (token) p.set('token', token);
        if (card.hs === 'custom') p.set('id', String(card.cid));
        if (f.from) p.set('from', f.from);
        if (f.to) p.set('to', f.to);
        /* Sources are asked for their best matches; this page then shows them newest first. */
        if (f.levels.length) p.set('lvl', f.levels.join(','));
        if (f.lang) p.set('lang', f.lang);
        return state.helper.replace(/\/+$/, '') + '/?' + p;
    }
    function loadHits(url) {
        if (!hitCache.has(url)) {
            const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 25000);
            hitCache.set(url, fetch(url, { signal: stop.signal }).then((r) => r.json()).finally(() => clearTimeout(timer))
                .catch((e) => { hitCache.delete(url); return { ok: false, error: e.name === 'AbortError' ? 'The source took too long to answer' : 'The helper could not be reached' }; }));
        }
        return hitCache.get(url);
    }
    function hitItem(x) {
        const li = el('li', 'oer-hit'), a = el('a', 'oer-hit-title', x.title || 'Untitled');
        a.href = /^https:\/\//.test(x.url) ? x.url : '#';
        a.target = '_blank';
        a.rel = 'noopener';
        const meta = [x.by, x.year, x.note].filter(Boolean).join(' · ');
        li.append(a);
        if (meta) li.append(el('span', 'oer-hit-meta', meta));
        return li;
    }
    function fillHits(box, card, words, f, start) {
        const wait = el('p', 'oer-wait', start ? 'Loading more…' : 'Pulling results from ' + SOURCE[card.src].name + '…');
        box.append(wait);
        loadHits(helperUrl(card, words, f, start)).then((d) => {
            wait.remove();
            if (!d || !d.ok) { box.append(el('p', 'oer-none', 'Could not read results here right now' + (d && d.error ? ' (' + d.error + ')' : '') + '. Use “See results” to open them on the source.')); return; }
            if (!start) box.append(el('p', 'oer-total', (d.total || 0).toLocaleString('en-IN') + (d.total === 1 ? ' result' : ' results') + ' found' + (card.hsNote ? ' · ' + card.hsNote : '') + (d.note ? ' · ' + d.note : '')));
            let list = box.querySelector('.oer-hits-list');
            if (!list) { list = el('ol', 'oer-hits-list'); box.append(list); }
            (d.items || []).forEach((x) => list.append(hitItem(x)));
            if (!start && !(d.items || []).length) box.append(el('p', 'oer-none', 'No results on this source for these words and filters.'));
            if (d.more) {
                const more = el('button', 'oer-more', 'Show more from ' + SOURCE[card.src].name);
                more.type = 'button';
                more.addEventListener('click', () => { more.remove(); fillHits(box, card, words, f, (start || 0) + 10); });
                box.append(more);
            }
        });
    }

    /* ---------- One combined result list from all sources ---------- */
    /* Ranking: how many search words are in the title (with word endings ignored), the exact phrase,
       a short and clear title, a newer year and the source's own order. */
    const STOPW = new Set('a an and are as at by for from in into is of on or the to with'.split(' '));
    /* Word matching: "libraries" = "library", "computing" = "computer", but "information" is not "informal" and "physics" is not "physiology". */
    const stemW = (w) => { w = String(w || '').toLowerCase(); if (!/^[a-z0-9]+$/.test(w)) return w;
        if (w.length > 4 && /ies$/.test(w)) w = w.slice(0, -3) + 'y'; else if (/(sses|xes|ches|shes)$/.test(w)) w = w.slice(0, -2); else if (w.length > 3 && /s$/.test(w) && !/(ss|us|is)$/.test(w)) w = w.slice(0, -1);
        if (w.length > 5 && /ing$/.test(w)) w = w.slice(0, -3); else if (w.length > 4 && /ed$/.test(w)) w = w.slice(0, -2);
        if (w.length > 4 && /e$/.test(w)) w = w.slice(0, -1);
        return w; };
    const sameW = (a, b) => { if (!a || !b) return false; if (a === b) return true;
        const [s, l] = a.length <= b.length ? [a, b] : [b, a];
        if (!l.startsWith(s)) return false;
        if (!/^[a-z0-9]+$/.test(l)) return s.length >= 3;   /* Tamil and other scripts: word start is enough */
        const rest = l.slice(s.length);
        if (/ic$/.test(s) && /^(al|ally)$/.test(rest)) return false;   /* "physics" is not "physical" */
        return s.length >= 4 && /^(s|es|e|er|ers|ing|ed|al|ally|ly|ic|ical)$/.test(rest); };
    const toks = (t) => String(t || '').toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w && !STOPW.has(w));
    /* Short forms in the search are written out, as the helper does (LIS = library information science). */
    const SHORTW = { lis: 'library information science', ict: 'information communication technology', ai: 'artificial intelligence', ml: 'machine learning',
        dbms: 'database management', iot: 'internet things', hrm: 'human resource management', evs: 'environmental studies', maths: 'mathematics', math: 'mathematics',
        cse: 'computer science', ece: 'electronics communication', eee: 'electrical electronics', mech: 'mechanical', chem: 'chemistry', phy: 'physics', bio: 'biology',
        eco: 'economics', econ: 'economics', mgmt: 'management', ir: 'information retrieval', os: 'operating systems', dsa: 'data structures algorithms', nlp: 'natural language processing',
        gis: 'geographic information', kms: 'knowledge management', km: 'knowledge management', ipr: 'intellectual property rights' };
    const qToks = (q) => [...new Set(toks(q).flatMap((w) => SHORTW[w] ? SHORTW[w].split(' ') : [w]))];
    function share(x) {
        const qw = qToks(state.words);
        if (!qw.length) return 1;
        const tt = toks([x.title, x.subject].join(' ')).map(stemW);   /* only the title and subject count, not the publisher's name */
        return qw.filter((w) => { const sw = stemW(w); return tt.some((y) => sameW(sw, y)); }).length / qw.length;
    }
    function score(x, words, rank) {
        const t = String(x.title || '').toLowerCase(), tt = toks(t).map(stemW), qw = qToks(words);
        if (!qw.length) return -rank;
        const hit = qw.filter((w) => { const sw = stemW(w); return tt.some((y) => sameW(sw, y)); }).length;
        let s = (hit / qw.length) * 40;
        if (hit === qw.length) s += 20;
        const phrase = qw.join(' ');
        if (qw.length > 1 && toks(t).join(' ').includes(phrase)) s += 25;
        if (tt[0] && sameW(stemW(qw[0]), tt[0])) s += 5;
        s -= Math.max(0, tt.length - 12) * 0.4;
        if (x.year) s += Math.max(0, 6 - (new Date().getFullYear() - x.year)) * 0.5;
        if (state.f.subject && x.subject && x.subject.toLowerCase().includes(state.f.subject.toLowerCase())) s += 5;
        return s - rank * 0.6;
    }
    /* The same item found in two sources (NDLI also lists NPTEL, e-PG Pathshala and SWAYAM Prabha) is shown once. */
    const VIA_NDLI = new Set(['ndli', 'ndliexam', 'epgp', 'swayamprabha', 'cec']);
    const sameKey = (t) => String(t || '').toLowerCase().replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').replace(/\b(noc|nptel|new|video|lecture|lectures|module|e-?text)\b/g, ' ').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
    function combined(cards, words, f, head) {
        const feeds = cards.filter((c) => c.hs).map((c) => ({ card: c, start: 0, more: false, total: 0, error: '', done: false, next: null }));
        const wrap = el('div', 'oer-combined');
        /* Loading panel: spinner, progress bar, which sources are still being read */
        const prog = el('div', 'oer-progress'), spin = el('span', 'oer-spinner'), ptext = el('span', 'oer-ptext');
        const bar = el('div', 'oer-pbar'), fill = el('span', 'oer-pfill'), waiting = el('p', 'oer-pwait');
        prog.setAttribute('role', 'status');
        bar.append(fill);
        const prow = el('div', 'oer-prow');
        prow.append(spin, ptext);
        prog.append(prow, bar, waiting);
        const lines = el('p', 'oer-total'), chipsBar = el('div', 'oer-cats oer-avail'), failNote = el('p', 'oer-fhelp oer-failed');
        const empty = el('p', 'oer-none', 'No results for these words and filters. Try other words or remove a filter.');
        const list = el('ol', 'oer-hits-list oer-all'), moreBtn = el('button', 'oer-more', 'Load more results');
        moreBtn.type = 'button';
        moreBtn.hidden = true;
        const showBtn = el('button', 'oer-more oer-show', 'Show more results'), weakNote = el('p', 'oer-weak');
        showBtn.type = 'button';
        showBtn.hidden = weakNote.hidden = true;
        lines.hidden = failNote.hidden = empty.hidden = true;
        /* Results by source: folded away; the user opens it only if they want to see each source's numbers. */
        const bySource = el('details', 'oer-bysource'), bySum = el('summary', '', 'See results by source');
        bySource.append(bySum, chipsBar);
        bySource.hidden = true;
        const pager = el('nav', 'oer-pager');
        pager.setAttribute('aria-label', 'Result pages');
        pager.hidden = true;
        wrap.append(prog, lines, bySource, failNote, empty, list, pager, weakNote);
        const items = [], seen = new Set(), byKey = new Map();
        const STEP = 50;
        let lastRound = [], picked = '', logged = false, page = 1, pages = 1, fullN = 0, showWeak = false, inView = 0, fetching = false;
        const goTo = (n) => { page = n; drawList(); drawStatus(lastRound); try { wrap.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} };
        const strict = !!(f.from || f.to || f.kinds.length);   /* filters checked on each result here */
        const kept = {};                                       /* results kept per source after those checks */
        const keyOf = (d) => cardKey(d.card);

        function drawList() {
            const mine = items.filter((x) => !picked || cardKey(x.card) === picked);
            const pool = mine.filter((x) => showWeak || !x.weak);
            /* Best match groups first (all search words in the title, then most words); inside each group, newest first. */
            const sorted = pool.sort((x, y) => (x.weak - y.weak) || ((y.tier || 0) - (x.tier || 0)) || ((y.year || 0) - (x.year || 0)) || (y.s - x.s));
            inView = pool.length;
            pages = Math.max(1, Math.ceil(pool.length / STEP));
            if (page > pages) page = pages;
            fullN = pool.filter((x) => x.tier === 2).length;
            /* Group headings: "all your words" / "most" / "some". Newest first inside each group. */
            const rows = [], one = qToks(state.words).length < 2;
            let lastG = null;
            sorted.slice((page - 1) * STEP, page * STEP).forEach((x) => {
                const g = x.weak ? 'weak' : x.tier === 2 ? 'all' : x.tier === 1 ? 'most' : 'some';
                if (g !== lastG && !one) {
                    rows.push(el('li', 'oer-ghead', { all: 'Match all your search words', most: 'Match most of your search words', some: 'Match some of your search words', weak: 'Weaker matches' }[g]));
                }
                lastG = g;   /* the year shows on each result's own line, with no year headings */
                rows.push(allItem(x));
            });
            list.replaceChildren(...rows);
            drawPager();
            const weakN = mine.filter((x) => x.weak).length;
            weakNote.hidden = !weakN || page < pages;
            weakNote.replaceChildren();
            if (weakN) {
                const b = el('button', 'oer-link', showWeak ? 'Hide them again' : 'Show them');
                b.type = 'button';
                b.addEventListener('click', () => { showWeak = !showWeak; drawList(); facets(); drawStatus(lastRound); });
                weakNote.append(showWeak ? weakN + ' weaker matches are shown at the end (your search words are not in their titles). ' : weakN + ' weaker matches are hidden (your search words are not in their titles). ', b);
            }
        }
        /* Page numbers: 50 results on each page. "Next" on the last page fetches more from the sources. */
        function drawPager() {
            const canFetch = feeds.some((d) => d.more);
            pager.replaceChildren();
            pager.hidden = !inView || (pages <= 1 && !canFetch);
            if (pager.hidden) return;
            const btn = (label, n, opts = {}) => {
                const b = el('button', 'oer-pg' + (opts.cur ? ' oer-pg-cur' : ''), label);
                b.type = 'button';
                if (opts.cur) b.setAttribute('aria-current', 'page');
                if (opts.aria) b.setAttribute('aria-label', opts.aria);
                b.disabled = !!opts.off;
                b.addEventListener('click', () => opts.fetch ? fetchMore() : goTo(n));
                return b;
            };
            pager.append(btn('‹ Previous', page - 1, { off: page === 1, aria: 'Previous page' }));
            const nums = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
            let last = 0;
            [...nums].sort((a, b) => a - b).forEach((n) => {
                if (n - last > 1) pager.append(el('span', 'oer-pg-gap', '…'));
                pager.append(btn(String(n), n, { cur: n === page, aria: 'Page ' + n }));
                last = n;
            });
            if (page < pages) pager.append(btn('Next ›', page + 1, { aria: 'Next page' }));
            else if (canFetch) pager.append(btn(fetching ? 'Loading…' : 'Next ›', 0, { fetch: true, off: fetching, aria: 'Load the next page' }));
        }
        function fetchMore() {
            if (fetching) return;
            fetching = true;
            const want = page + 1;
            drawPager();
            round(() => { fetching = false; goTo(Math.min(want, Math.max(1, Math.ceil(items.filter((x) => (!picked || cardKey(x.card) === picked) && (showWeak || !x.weak)).length / STEP)))); });
        }
        function drawChips() {
            const have = feeds.filter((d) => d.done && !d.error && d.total > 0);
            const make = (label, n, key) => {
                const b = el('button', 'oer-cat', label + ' ');
                b.type = 'button';
                b.append(el('span', 'oer-cat-n', n));
                b.setAttribute('aria-pressed', String(picked === key));
                b.addEventListener('click', () => { picked = key; page = 1; drawChips(); drawList(); drawStatus(lastRound); });
                return b;
            };
            const shownHave = strict ? have.filter((d) => kept[keyOf(d)]) : have;
            chipsBar.replaceChildren(make('All sources', String(shownHave.length), ''), ...shownHave.map((d) => make(d.card.title, (strict ? kept[keyOf(d)] + (d.more ? '+' : '') : d.total.toLocaleString('en-IN')), keyOf(d))));
            chipsBar.hidden = false;
            bySource.hidden = !shownHave.length;
            const pk = picked && shownHave.find((d) => keyOf(d) === picked);
            bySum.textContent = pk ? 'Showing only: ' + pk.card.title + ' (change)' : 'See results by source (' + shownHave.length + ' sources)';
            /* Source filter on the left: show the real number of results */
            const sums = {};
            feeds.forEach((d) => { if (d.done && !d.error) sums[d.card.src] = (sums[d.card.src] || 0) + (strict ? (kept[keyOf(d)] || 0) : d.total); });
            document.querySelectorAll('.oer-fsource .oer-count').forEach((c) => { const id = c.dataset.src; if (id in sums) c.textContent = sums[id].toLocaleString('en-IN'); });
        }
        /* Filters: after the search, hide the choices that have no results for these words.
           A group where the user has ticked something keeps all its choices, so it can be changed. */
        function facets() {
            const nav = document.querySelector('.oer-filters');
            if (!nav) return;
            const has = { src: new Set(), level: new Set(), kind: new Set() };
            items.filter((x) => showWeak || !x.weak).forEach((x) => {
                has.src.add(x.card.src); (x.also || []).forEach((a) => { const s = SOURCES.find((y) => y.name === a.name); if (s) has.src.add(s.id); });
                x.card.levels.forEach((l) => has.level.add(l));
                (x.kinds || x.card.kinds).forEach((k) => has.kind.add(k));
            });
            const failed = new Set(feeds.filter((d) => d.error).map((d) => d.card.src));
            const hideIn = (cls, keep, busy) => {
                const g = nav.querySelector('.' + cls);
                if (!g) return;
                let any = false;
                g.querySelectorAll('li').forEach((li) => {
                    const i = li.querySelector('input'), on = busy || i.checked || keep(i.value);
                    li.hidden = !on;
                    if (on) any = true;
                });
                g.hidden = !any;
            };
            hideIn('oer-fsource', (v) => has.src.has(v) || failed.has(v), f.sources.length > 0);
            hideIn('oer-flevel', (v) => has.level.has(v), f.levels.length > 0);
            hideIn('oer-fkind', (v) => has.kind.has(v), f.kinds.length > 0);
            const inItems = (sub) => {
                /* A subject shows when one of its main words (not "science", "studies" ...) is in a result's subject or title. */
                const all = toks(sub), main = all.filter((x) => !/^(science|sciences|studies|study|engineering|technology|education)$/.test(x));
                const w = (main.length ? main : all).map(stemW);
                return items.some((x) => (showWeak || !x.weak) && (() => { const t = toks((x.subject || '') + ' ' + (x.title || '')).map(stemW); return w.some((a) => t.some((y) => sameW(a, y))); })());
            };
            hideIn('oer-fsubject', (v) => v === '' || inItems(v), !!f.subject);
        }
        function drawStatus(round) {
            lastRound = round;
            const todo = round.length, finished = round.filter((d) => d.done).length;
            const pending = round.filter((d) => !d.done).map((d) => SOURCE[d.card.src].name);
            const busy = finished < todo;
            prog.hidden = !busy;
            ptext.textContent = 'Please wait – searching ' + todo + ' sources for “' + words + '”… ' + finished + ' of ' + todo + ' done';
            fill.style.width = Math.round((finished / Math.max(1, todo)) * 100) + '%';
            waiting.textContent = pending.length ? 'Still loading: ' + [...new Set(pending)].join(', ') : '';
            const total = feeds.reduce((n, d) => n + (d.total || 0), 0), ok = feeds.filter((d) => d.done && !d.error).length;
            lines.hidden = !items.length && busy;
            const found = strict || picked ? inView : Math.max(total, inView);
            const moreAt = feeds.some((d) => d.more);
            lines.textContent = (inView ? (strict ? inView.toLocaleString('en-IN') + ' results match your filters' : 'About ' + found.toLocaleString('en-IN') + ' results found')
                + (qToks(state.words).length > 1 ? ' · ' + fullN.toLocaleString('en-IN') + (moreAt ? '+' : '') + ' match all your words' : '')
                + ' · page ' + page + ' of ' + pages + (moreAt ? '+' : '') + ' (50 per page) · newest first' : '') + (busy ? (inView ? ' · ' : '') + 'more loading…' : '');
            const failed = feeds.filter((d) => d.error).map((d) => SOURCE[d.card.src].name);
            failNote.hidden = !failed.length;
            failNote.textContent = 'Could not read now: ' + [...new Set(failed)].join(', ') + ' – please try again later.';
            empty.hidden = busy || items.length > 0;
            if (!busy) drawPager();
            head.querySelector('.oer-sub') && (head.querySelector('.oer-sub').textContent = busy
                ? 'Searching all matching sources… results appear as each source answers.'
                : 'One list from all matching sources: best matches first, newest first within them. Titles open on the source’s own website.');
        }
        function round(after) {
            const todo = feeds.filter((d) => d.start === 0 && !d.done || d.more);
            todo.forEach((d) => { d.done = false; });
            lastRound = todo;
            drawStatus(todo);
            todo.forEach((d) => loadHits(helperUrl(d.card, words, f, d.start, d.next)).then((r) => {
                if (!r || !r.ok) { d.error = (r && r.error) || 'error'; d.more = false; }
                else {
                    if (!d.start) d.total = r.total || 0;
                    (r.items || []).forEach((x, i) => {
                        if (!x || !/^https:\/\//.test(x.url || '') || seen.has(x.url)) return;
                        /* No year from the source: take it from the title ("… Question Paper - June 2025"). */
                        if (!x.year) { const ty = String(x.title || '').match(/\b(19[5-9]\d|20[0-4]\d)\b/g); if (ty) { const yy = Math.max(...ty.map(Number)); if (yy <= THIS_YEAR) x.year = yy; } }
                        if ((f.from || f.to) && (!x.year || (f.from && x.year < f.from) || (f.to && x.year > f.to))) return;
                        const kinds = kindsOf(x, d.card);
                        if (f.kinds.length && !kinds.some((k) => f.kinds.includes(k))) return;
                        seen.add(x.url);
                        const sh = share(x), weak = sh < (qToks(state.words).length === 2 ? 1 : 0.5);   /* two-word searches need both words */
                        const tier = sh >= 1 ? 2 : sh >= 0.75 ? 1 : 0;   /* all words in the title first, then most words */
                        if (!weak) kept[keyOf(d)] = (kept[keyOf(d)] || 0) + 1;
                        const key = sameKey(x.title), sc = score(x, words, i + d.start), twin = key.length > 7 && byKey.get(key);
                        if (twin && VIA_NDLI.has(twin.card.hs) && !VIA_NDLI.has(d.card.hs)) {
                            /* Show the item from its own website first; NDLI goes to "Also on". */
                            twin.also = twin.also.filter((a) => a.name !== SOURCE[d.card.src].name).concat({ name: SOURCE[twin.card.src].name, url: twin.url });
                            Object.assign(twin, { title: x.title, url: x.url, by: x.by || twin.by, note: x.note || '', card: d.card, kinds });
                            twin.s = Math.max(twin.s, sc) + 2;
                            twin.weak = twin.weak && weak;
                            twin.tier = Math.max(twin.tier || 0, tier);
                            return;
                        }
                        if (twin) {
                            if (twin.card.src !== d.card.src && !twin.also.some((a) => a.name === SOURCE[d.card.src].name)) twin.also.push({ name: SOURCE[d.card.src].name, url: x.url });
                            if (!twin.subject && x.subject) twin.subject = x.subject;
                            if (!twin.year && x.year) twin.year = x.year;
                            twin.s = Math.max(twin.s, sc) + 2;
                            twin.tier = Math.max(twin.tier || 0, tier);
                            return;
                        }
                        const it = { ...x, card: d.card, s: sc, also: [], kinds, weak, tier };
                        if (key.length > 7) byKey.set(key, it);
                        items.push(it);
                    });
                    d.more = !!r.more;
                    d.next = r.next || null;
                    d.start += PAGE;
                }
                d.done = true;
                drawList();
                drawChips();
                drawStatus(todo);
                if (feeds.every((x) => x.done)) facets();
                if (after && todo.every((x) => x.done)) { const go = after; after = null; go(); }
                if (!logged && feeds.every((x) => x.done)) {
                    logged = true;
                    const total = feeds.reduce((n, x) => n + (x.total || 0), 0);
                    fetch(state.helper.replace(/\/+$/, '') + '/?log=' + encodeURIComponent(state.words) + '&n=' + total, { cache: 'no-store' }).catch(() => {});
                    if (total < 3) fetch(state.helper.replace(/\/+$/, '') + '/?suggest=' + encodeURIComponent(state.words)).then((x) => x.json()).then((g) => {
                        if (!g || !g.suggestion || g.suggestion === state.words.toLowerCase()) return;
                        const tip = el('p', 'oer-didyou'), link = el('a', '', g.suggestion);
                        link.href = 'index.html?oer=' + encodeURIComponent(g.suggestion) + '&type=' + encodeURIComponent(state.type || '');
                        tip.append('Did you mean: ', link, ' ?');
                        wrap.insertBefore(tip, lines);
                    }).catch(() => {});
                }
            }));
        }
        round();
        return wrap;
    }
    const cardKey = (c) => (c.custom ? 'custom' + c.cid : c.hs);
    /* One result: the title, then one short line (source · type · year). The rest opens with "Details". */
    let detailN = 0;
    function allItem(x) {
        const li = el('li', 'oer-hit oer-hit-all' + (x.weak ? ' oer-is-weak' : ''));
        li.dataset.key = cardKey(x.card);
        const a = el('a', 'oer-hit-title', x.title || 'Untitled');
        a.href = x.url;
        a.target = '_blank';
        a.rel = 'noopener';
        const line = el('div', 'oer-line');
        line.append(el('span', 'oer-badge-s oer-b-' + x.card.src, SOURCE[x.card.src].name), el('span', 'oer-kind', KINDS.find((k) => k[0] === (x.kinds || x.card.kinds)[0])[1]));
        if (x.year) line.append(el('span', 'oer-yr', String(x.year)));
        if (x.also && x.also.length) line.append(el('span', 'oer-yr', '+' + x.also.length + ' more ' + (x.also.length === 1 ? 'site' : 'sites')));
        const facts = [['By', x.by], ['Subject', x.subject], ['About', x.note], ['Licence', x.card.licence]].filter(([, v]) => v);
        li.append(a, line);
        if (facts.length || (x.also && x.also.length)) {
            const id = 'oer-d' + (++detailN), btn = el('button', 'oer-info', 'Details'), box = el('div', 'oer-details');
            btn.type = 'button';
            btn.setAttribute('aria-expanded', 'false');
            btn.setAttribute('aria-controls', id);
            box.id = id;
            box.hidden = true;
            facts.forEach(([k, v]) => { const p = el('p', ''); p.append(el('b', '', k + ': '), String(v)); box.append(p); });
            if (x.also && x.also.length) {
                const p = el('p', '');
                p.append(el('b', '', 'Also on: '));
                x.also.forEach((o, i) => { const l = el('a', '', o.name + ' ↗'); l.href = o.url; l.target = '_blank'; l.rel = 'noopener'; if (i) p.append(', '); p.append(l); });
                box.append(p);
            }
            btn.addEventListener('click', () => { const open = box.hidden; box.hidden = !open; btn.setAttribute('aria-expanded', String(open)); btn.textContent = open ? 'Hide details' : 'Details'; });
            line.append(btn);
            li.append(box);
        }
        return li;
    }
    function directLinks(cards, words, f) {
        const box = el('section', 'oer-sites oer-direct');
        box.append(el('h3', '', 'Search directly on each source'));
        const row = el('div', 'oer-chips');
        cards.forEach((c) => { const a = el('a', 'oer-chip', c.title + ' ↗'); a.href = c.url(words, f); a.target = '_blank'; a.rel = 'noopener'; row.append(a); });
        box.append(row);
        return box;
    }
    function cardItem(card, words, f) {
        const s = SOURCE[card.src], url = card.url(words, f);
        const li = el('li', 'oer-item oer-card');
        const badge = el('span', 'oer-badge oer-b-' + card.src, s.name);
        const body = el('div', 'oer-body');
        const tags = el('div', 'oer-tags');
        card.kinds.slice(0, 3).forEach((k) => tags.append(el('span', 'oer-kind', KINDS.find((x) => x[0] === k)[1])));
        const title = el('a', 'oer-title', card.browse ? card.title : card.title + ' for “' + words + '”');
        title.href = url;
        title.target = '_blank';
        title.rel = 'noopener';
        body.append(tags, title, el('p', 'oer-about', card.what));
        const { sent, not } = chipsFor(card, f);
        if (sent.length || not.length) {
            const row = el('div', 'oer-sent');
            sent.forEach((t) => row.append(el('span', 'oer-lic', '✓ ' + t)));
            not.forEach((t) => row.append(el('span', 'oer-kind-2', t + ' – set it on the site')));
            body.append(row);
        }
        const foot = el('div', 'oer-foot');
        foot.append(el('span', 'oer-src', 'Source: ' + (s.full ? s.full + ' (' + s.name + ')' : s.name) + (card.via ? ' · searched via ' + card.via : '') + ' · ' + s.by));
        const btns = el('div', 'oer-btns'), open = el('a', 'oer-open oer-here', card.browse ? 'Open ' + s.name + ' ↗' : 'See results ↗');
        open.href = url;
        open.target = '_blank';
        open.rel = 'noopener';
        btns.append(open);
        foot.append(btns);
        body.append(foot);
        if (state.helper && card.hs) {
            const hits = el('div', 'oer-hits');
            body.insertBefore(hits, foot);
            fillHits(hits, card, words, f, 0);
        }
        li.append(badge, body);
        return li;
    }

    function contributors() {
        const box = el('section', 'oer-sites oer-contrib');
        box.append(el('h3', '', 'Sources of this information (contributors)'));
        box.append(el('p', 'oer-fhelp', 'The OER section searches only these Government of India, UGC and INFLIBNET sources. All materials stay on their own websites and belong to their contributors.'));
        const ul = el('ul', 'oer-clist');
        SOURCES.forEach((s) => {
            const li = el('li'), a = el('a', 'oer-chip', s.full ? s.name + ' – ' + s.full : s.name);
            a.href = s.home;
            a.target = '_blank';
            a.rel = 'noopener';
            li.append(a, el('span', 'oer-cby', ' · ' + s.by), el('p', 'oer-cabout', s.about));
            ul.append(li);
        });
        box.append(ul);
        return box;
    }

    function draw() {
        const { f, box } = state, words = f.subject ? state.words + ' ' + f.subject : state.words;
        const counts = {};
        const levelCounts = {}, kindCounts = {};
        const base = { ...f, sources: [] };
        CARDS.forEach((c) => {
            if (shown(c, { ...f, sources: [] })) counts[c.src] = (counts[c.src] || 0) + 1;
            if (shown(c, { ...base, levels: [] }) && (!f.sources.length || f.sources.includes(c.src))) c.levels.forEach((l) => { levelCounts[l] = (levelCounts[l] || 0) + 1; });
            if (shown(c, { ...base, kinds: [] }) && (!f.sources.length || f.sources.includes(c.src))) c.kinds.forEach((k) => { kindCounts[k] = (kindCounts[k] || 0) + 1; });
        });
        const cards = CARDS.filter((c) => shown(c, f));

        const layout = el('div', 'oer-layout');
        const nav = el('aside', 'oer-nav oer-filters');
        nav.setAttribute('aria-label', 'Filters');
        const head = el('div', 'oer-fbar');
        head.append(el('p', 'oer-nav-head', 'Filters'));
        const clear = el('button', 'oer-clear', 'Clear all');
        clear.type = 'button';
        clear.addEventListener('click', () => { state.f = preset(''); draw(); });
        head.append(clear);
        const toggle = el('button', 'oer-ftoggle', 'Filters ▾');
        toggle.type = 'button';
        toggle.setAttribute('aria-expanded', 'false');
        const groups = el('div', 'oer-fgroups');
        toggle.addEventListener('click', () => { const on = nav.classList.toggle('open'); toggle.setAttribute('aria-expanded', String(on)); });
        groups.append(
            subjectGroup(f, draw),
            (() => { const g = checkGroup('Source', SOURCES.filter((x) => x.region === 'both' || x.region === (f.region || 'india')).map((x) => [x.id, x.name]), f.sources, counts, draw, f.sources.length > 0); g.classList.add('oer-fsource'); g.querySelectorAll('input').forEach((i) => { const c = i.parentNode.querySelector('.oer-count'); if (c) { c.dataset.src = i.value; c.textContent = '–'; } }); return g; })(),
            (() => { const g = checkGroup('Level / purpose', LEVELS, f.levels, null, draw, f.levels.length > 0); g.classList.add('oer-flevel'); g.append(el('p', 'oer-fhelp', 'UG and PG are checked by NDLI, e-PG Pathshala and SWAYAM Prabha. The other choices pick the sources that hold that material.')); return g; })(),
            (() => { const g = checkGroup('Material type', KINDS, f.kinds, null, draw); g.classList.add('oer-fkind'); g.append(el('p', 'oer-fhelp', 'Each result is checked for its type. NDLI items are sorted by their title (question paper, video, module or book).')); return g; })(),
            yearGroup(f, draw),
            langGroup(f, draw)
        );
        nav.append(toggle, head, groups);
        if (box.querySelector('.oer-filters.open')) nav.classList.add('open');

        const main = el('div', 'oer-main oer-fade');
        const mh = el('div', 'oer-main-head');
        mh.append(el('h2', 'oer-head', 'Results for “' + state.words + '”' + (f.subject ? ' in ' + f.subject : '')),
            el('p', 'oer-sub', cards.length + (cards.length === 1 ? ' source search matches' : ' source searches match') + ' your filters. ' + (state.helper ? 'Results are pulled live from each source; titles open on the source’s own website.' : 'Each one opens that source’s own results in a new tab.')));
        main.prepend(regionSwitch(f));
        main.append(mh);
        const left = { year: [], language: [] };
        const kept = new Set(cards.map((c) => c.src));
        CARDS.forEach((c) => { const why = inRegion(c, f) && skipWhy(c, f); if (why && !kept.has(c.src) && (!f.sources.length || f.sources.includes(c.src))) left[why].push(SOURCE[c.src].name); });
        const parts = [];
        if (left.year.length) parts.push([...new Set(left.year)].join(', ') + ' (no year on their items)');
        if (left.language.length) parts.push([...new Set(left.language)].join(', ') + ' (cannot be filtered by this language)');
        if (parts.length) main.append(el('p', 'oer-fhelp oer-left', 'Left out because of your filters: ' + parts.join('; ') + '.'));
        if (!cards.length) main.append(el('p', 'oer-none oer-empty', 'No source matches these filters. Remove a filter or press “Clear all”.'));
        else if (state.helper && cards.some((c) => c.hs)) {
            mh.lastChild.textContent = 'One list from all ' + cards.filter((c) => c.hs).length + ' matching sources, newest first. Titles open on the source’s own website.';
            main.append(combined(cards, words, f, mh));
        } else {
            const ul = el('ul', 'oer-list');
            cards.forEach((c) => ul.append(cardItem(c, words, f)));
            main.append(ul);
        }
        main.append(moreSites(f));
        layout.append(nav, main);
        box.replaceChildren(layout);
    }

    /* Indian / Global switch: one group of sources at a time, so the list stays short. */
    function regionSwitch(f) {
        const bar = el('div', 'oer-region');
        bar.setAttribute('role', 'group');
        bar.setAttribute('aria-label', 'Show Indian or global sources');
        REGIONS.forEach(([r, label]) => {
            const n = new Set(CARDS.filter((c) => c.hs && inRegion(c, { region: r })).map((c) => c.src)).size;
            const b = el('button', 'oer-cat oer-rbtn', label);
            b.type = 'button';
            b.title = n + ' sources';
            b.setAttribute('aria-pressed', String((f.region || 'india') === r));
            b.addEventListener('click', () => {
                if ((f.region || 'india') === r) return;
                state.f.region = r;
                state.f.sources = [];
                try { const u = new URL(location.href); u.searchParams.set('region', r); history.replaceState(history.state, '', u); } catch (e) {}
                draw();
            });
            bar.append(b);
        });
        return bar;
    }
    /* Other free sites for the same region, folded away so they do not add to the list. */
    function moreSites(f) {
        const list = MORE_SITES.filter(([r]) => r === (f.region || 'india'));
        const box = el('details', 'oer-moresites');
        box.append(el('summary', '', 'More free sites to look on (' + list.length + ') – they open on their own website'));
        const ul = el('ul', 'oer-mlist');
        list.forEach(([, name, url, what]) => {
            const li = el('li'), a = el('a', '', name + ' ↗');
            a.href = url.split('{q}').join(enc(state.words));
            a.target = '_blank';
            a.rel = 'noopener';
            li.append(a, el('span', 'oer-cby', ' – ' + what + (url.includes('{q}') ? ' (opens with your search words)' : '')));
            ul.append(li);
        });
        box.append(ul);
        return box;
    }

    function run(words, type, box, onPick, helper) {
        addCustom(window.OER_SETTINGS);
        state = null;
        let region = 'india';
        try { if (new URL(location.href).searchParams.get('region') === 'global') region = 'global'; } catch (e) {}
        state = { words: String(words || '').trim(), f: preset(type), box, type, helper: /^https:\/\//.test(helper || '') ? helper.trim() : '' };
        state.f.region = region;
        draw();
    }
    function select(type) {
        if (!state) return;
        state.f = preset(type);
        state.type = type;
        draw();
    }

    window.OerSearch = { run, select, words: () => (state ? state.words : null), sources: SOURCES };
})();
