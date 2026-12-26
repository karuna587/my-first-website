/* Admin portal: click a section, edit it, save as draft, publish to GitHub Pages. */
'use strict';
const $ = (id) => document.getElementById(id);
const DEFAULT_REPO = 'karuna587/my-first-website';
const REPO = (() => {
    const owner = /^([\w-]+)\.github\.io$/i.exec(location.hostname);
    const name = location.pathname.split('/').filter((p) => p && !/\.html$/.test(p))[0];
    return owner && name ? owner[1] + '/' + name : DEFAULT_REPO;
})();

/* ---------- What can be edited ---------- */
const text = (key, label, extra) => ({ key, label, type: 'text', ...extra });
const heading = text('heading', 'Heading');
const LINK_HELP = 'Use “Page” to open a page of this website, or paste a full address such as https://...';
const linkRows = (key, label) => ({ key, label, type: 'sheet', help: LINK_HELP, columns: [text('label', 'Name', { wide: 1 }), { key: 'url', label: 'Web address', type: 'link' }] });
const infoSheet = (file) => ({ key: 'items', label: 'List', type: 'sheet', file, help: 'One row for each notice. The order here is the order on the website.', columns: [
    { key: 'date', label: 'Date', type: 'date' }, text('title', 'Title', { wide: 1 }), { key: 'description', label: 'Details', type: 'long' }, { key: 'link', label: 'Link (optional)', type: 'link' }] });
const pageFields = [heading, text('tagline', 'Small heading'), { key: 'text', label: 'Text', type: 'long', help: 'Press Enter to start a new paragraph.' }, { key: 'image', label: 'Photo', type: 'image' },
    { key: 'link', label: '“More” button opens', type: 'link', help: 'Use “Page” to choose a page. To change that page, click its name in the Pages list. Leave this empty to remove the button.' }];
const ICONS = { 'fa-book': 'Book', 'fa-tablet-screen-button': 'Tablet', 'fa-book-open-reader': 'Reader', 'fa-book-bookmark': 'Bound book', 'fa-graduation-cap': 'Graduation cap', 'fa-file-lines': 'Document', 'fa-newspaper': 'Newspaper', 'fa-database': 'Database', 'fa-compact-disc': 'CD / DVD', 'fa-map': 'Map', 'fa-scroll': 'Manuscript', 'fa-users': 'People' };

const SECTIONS = [
    { id: 'topbar', name: 'Top bar', at: ['.top-bar'], fields: [linkRows('links', 'Links on the right side')] },
    { id: 'topbar', name: 'Opening Hours', canHide: true, hideKey: 'hoursHidden', at: ['.top-left'], fields: [text('hoursLabel', 'Label'), text('hours', 'Opening hours')] },
    { id: 'header', name: 'Logo and menu', at: ['.main-header'], fields: [{ key: 'logo', label: 'Logo', type: 'image' }, text('title', 'Title'), text('subtitle', 'Subtitle'),
        { key: 'menu', label: 'Menu', type: 'sheet', groups: true, help: 'The headings inside a page show in the drop-down by themselves. Use “Add under” to put other names there. Each name gets its own page when you save, or paste a full address such as https://...', columns: [text('label', 'Name', { wide: 1 }), { key: 'url', label: 'Web address', type: 'link' }] }] },
    { id: 'hero', name: 'Main photos', at: ['.hero-section'], fields: [{ key: 'images', label: 'Photos', type: 'photos', itemName: 'Description', max: 1920, noLink: true, needOne: true, help: 'With two or more photos, each one stays for 4 seconds and then the next one slides in. Wide photos look best.' }] },
    { id: 'search', name: 'Search box', at: ['.search-card'], fields: [{ key: 'tabs', label: 'Search tabs', type: 'sheet', fixed: true, help: 'Separate the filters with commas.', columns: [text('tab', 'Tab name'), text('placeholder', 'Text inside the box', { wide: 1 }), { key: 'options', label: 'Filters', type: 'long' }] },
        text('oerHelper', 'OER helper address (Cloudflare Worker)', { wide: 1, help: 'Paste the address of your OER helper, for example https://oer-helper.yourname.workers.dev. With it, the OER page shows real results from each source. Leave it empty to show only the source links.' })] },
    { id: 'oer', name: 'OER sources', at: ['.search-card'], fields: [
        { key: 'status', label: 'Are the OER sources working?', type: 'oerStatus', help: 'The helper checks every source by itself each morning; you can also press “Check sources now”. Green means the source is working and sends results. Red means it is not working right now (the reason is shown). It tests each source with the word “library”.' },
        { key: 'sources', label: 'Your own extra OER sources', type: 'sheet', file: 'OER Sources', help: 'One row for each source. In “Search address”, put {q} where the search words go, for example https://repository.example.ac.in/simple-search?query={q}. Addresses with “simple-search” (DSpace repositories) show full results with author and year. Without {q}, the source is shown only as a link to its website.', columns: [
            text('name', 'Source name', { wide: 1 }), text('search', 'Search address (with {q})', { wide: 1 }), text('home', 'Website', { wide: 1 }), text('by', 'Run by (optional)'), text('kind', 'Material type (optional)')] },
        { key: 'subjects', label: 'Subjects in the OER “Subject” filter', type: 'long', help: 'Separate the subjects with commas. The order here is the order on the website.' },
        { key: 'searchStats', label: 'What students searched (last 30 days)', type: 'oerStats', help: 'Only the search words and how many times. No names or other details are kept.' }] },
    { id: 'journals', name: 'ONOS Publishers', at: ['.search-card'], fields: [{ key: 'items', label: 'ONOS publishers', type: 'sheet', file: 'ONOS Publishers', paged: true, checkLinks: true,
        help: 'Press “Check links”. Green means the website is active. Red means it is not active. You can also add journals here. Visitors find them in the ONOS tab of the search box.', columns: [
            text('name', 'Publisher or journal', { wide: 1, also: ['Name', 'Journal Title', 'Journal Name', 'Title', 'Journal', 'Title of the Journal'] }), text('link', 'Web address', { wide: 1, web: 1, also: ['URL', 'Journal URL', 'Link', 'Website', 'Title URL'] }),
            text('publisher', 'Published by (optional)', { also: ['Publisher', 'Publisher Name'] }), text('subject', 'Subject (optional)', { also: ['Subjects', 'Subject Category', 'Category', 'Discipline'] }),
            text('issn', 'ISSN (optional)', { also: ['Online ISSN', 'E-ISSN', 'Print ISSN', 'P-ISSN', 'ISSN Online', 'ISSN Print'] })] }] },
    { id: 'catalog', name: 'Library Catalog books', at: ['#searchResults'], fields: [{ key: 'updated', label: 'Books in the Library Catalog search', type: 'catalog',
        help: 'Upload the book list from SOUL as Excel (.xlsx) or CSV. Headings used: Title, Author, Edition, Publisher, PublisherPlace, ISBN, CallNo, Status (and AccessionNo, Year, CollectionType if you have them). Price, RecID and DateofAcq are never put on the website.' }] },
    { id: 'events', name: 'Upcoming Events', canHide: true, at: ['.info-card-box.for-events'], fields: [heading, infoSheet('Upcoming Events'), text('emptyText', 'Message when there are no events')] },
    { id: 'news', name: 'News & Announcements', canHide: true, at: ['.info-card-box.for-news'], fields: [heading, infoSheet('News and Announcements'), text('emptyText', 'Message when there is no news')] },
    { id: 'arrivals', name: 'New Arrival', at: ['.arrivals-section'], fields: [heading, { key: 'items', label: 'Books', type: 'sheet', file: 'New Arrival', help: 'If you leave the cover empty, the website looks for it online using the ISBN.', columns: [text('title', 'Title', { wide: 1 }), text('author', 'Author', { wide: 1 }), text('callNum', 'Call Num'), text('isbn', 'ISBN'), { key: 'image', label: 'Cover photo', type: 'image' }] }] },
    { id: 'research', name: 'Research Publications', at: ['.research-metrics-bg'], fields: [heading, text('subtitle', 'Subtitle'),
        ...[['scopus', 'Scopus'], ['wos', 'Web of Science']].flatMap(([k, n]) => [['Publications', 'total publications'], ['Citations', 'total citations'], ['HIndex', 'h-index']].map(([s, l]) => text(k + s, n + ': ' + l, { number: 1 })))] },
    { id: 'papers', name: 'Faculty Research Publications', at: ['.duo-half', 0], fields: [heading, { key: 'items', label: 'Publications', type: 'sheet', file: 'Faculty Research Publications', help: 'The title shows when the mouse is over a card. If you add a link, the card opens it.', columns: [text('title', 'Paper title', { wide: 1 }), text('citations', 'Citation'), text('year', 'Year'), { key: 'link', label: 'Link / DOI address', type: 'link' }, { key: 'image', label: 'Photo', type: 'image' }] }] },
    { id: 'unomBooks', name: 'Book Authored by UNOM', at: ['.duo-half', 1], fields: [heading, { key: 'items', label: 'Books', type: 'sheet', file: 'Book Authored by UNOM', help: 'The title shows when the mouse is over a card. If you add a link, the card opens it.', columns: [text('title', 'Book title', { wide: 1 }), text('accNo', 'Acc No.'), text('callNo', 'Call No.'), { key: 'link', label: 'Link (optional)', type: 'link' }, { key: 'image', label: 'Cover photo', type: 'image' }] }] },
    { id: 'publishers', name: 'Subscribed Publisher Resources', at: ['.publisher-section'], fields: [heading, { key: 'items', label: 'Publisher photos', type: 'photos' }] },
    { id: 'ranganathan', name: 'Dr. S.R. Ranganathan', at: ['.srr-feature-section'], fields: pageFields },
    { id: 'about', name: 'About University Library', at: ['.heritage-feature-section'], fields: pageFields },
    { id: 'testimonials', name: 'Testimonials', at: ['.pre-footer-section'], fields: [heading, { key: 'items', label: 'Testimonials', type: 'sheet', file: 'Testimonials', columns: [text('name', 'Name', { wide: 1 }), text('role', 'Designation', { wide: 1 }), { key: 'text', label: 'Testimonial', type: 'long' }] }] },
    { id: 'footer', name: 'Footer and contact', at: ['.site-footer'], fields: [text('title', 'Title'), text('subtitle', 'Subtitle'), linkRows('links', 'Quick Links'), { key: 'address', label: 'Address', type: 'long' }, text('phone', 'Phone'), text('email', 'Email'), text('mapUrl', 'Google map', { map: 1, help: 'In Google Maps choose Share, then Embed a map, and paste the code here.' })] },
];

/* What a page can be built from. */
const BLOCKS = {
    text: { name: 'Text', empty: { heading: '', text: '' }, fields: [text('heading', 'Heading (optional)'), { key: 'text', label: 'Text', type: 'long', help: 'Leave an empty line to start a new paragraph.' }] },
    photo: { name: 'Photo', empty: { heading: '', image: '', caption: '' }, fields: [text('heading', 'Heading (optional)'), { key: 'image', label: 'Photo', type: 'image' }, text('caption', 'Caption (optional)')] },
    gallery: { name: 'Photo gallery', empty: { heading: '', items: [] }, fields: [text('heading', 'Heading (optional)'), { key: 'items', label: 'Photos', type: 'photos', itemName: 'Caption', max: 1200 }] },
    table: { name: 'Table', empty: { heading: '', rows: [['', '', ''], ['', '', '']] }, fields: [text('heading', 'Heading (optional)'), { key: 'rows', label: 'Table', type: 'sheet', free: true, file: 'Table', help: 'Row 1 is the heading row of the table.' }] },
    links: { name: 'Links', empty: { heading: '', items: [] }, fields: [text('heading', 'Heading (optional)'), linkRows('items', 'Links')] },
    files: { name: 'PDF files', empty: { heading: '', items: [] }, fields: [text('heading', 'Heading (optional)'), { key: 'items', label: 'Files', type: 'sheet', columns: [text('label', 'Name', { wide: 1 }), { key: 'file', label: 'PDF', type: 'file' }] }] },
};

/* ---------- State and draft (kept in this browser until published) ---------- */
let content = null;      // what the preview shows
let photos = {};         // path -> data URL of photos uploaded here
let waiting = [];        // photo paths not published yet
let dirty = false;
let base = 0;            // updatedAt of the published version this draft started from
let catalogNow = null;   // a new Library Catalog book list (catalog.json) not published yet
let catalogPending = null; // a book list read in the open editor; kept only when it is saved
/* The preview searches the new book list before it is published. */
window.catalogDraftText = () => catalogNow;

function store(mode, run) {
    return new Promise((resolve, reject) => {
        const open = indexedDB.open('unom-library-admin', 1);
        open.onupgradeneeded = () => open.result.createObjectStore('draft');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
            const tx = open.result.transaction('draft', mode), req = run(tx.objectStore('draft'));
            tx.oncomplete = () => { open.result.close(); resolve(req.result); };
            tx.onabort = tx.onerror = () => reject(tx.error);
        };
    });
}
const saveDraft = () => store('readwrite', (s) => s.put({ content, photos, waiting, dirty, base, catalogNow }, 'current'));
const imageUrl = (path) => photos[path] || path;
const copy = (v) => JSON.parse(JSON.stringify(v));

function make(tag, props, ...children) {
    const node = Object.assign(document.createElement(tag), props || {});
    node.append(...children.filter((c) => c !== null && c !== undefined));
    return node;
}
let toastTimer;
function toast(message) {
    $('toast').textContent = message;
    $('toast').classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.remove('on'), 4500);
}
/* Shows a question; resolves to the value of the button pressed, or null. */
function ask(title, body, buttons) {
    const box = $('ask');
    return new Promise((resolve) => {
        let answer = null;
        box.replaceChildren(make('h2', { textContent: title }), ...[].concat(body).map((b) => typeof b === 'string' ? make('p', { textContent: b }) : b),
            make('div', { className: 'row' }, ...buttons.map(([label, value, main]) => make('button', { type: 'button', textContent: label, className: main ? 'main' : '', onclick: () => { answer = value; box.close(); } }))));
        box.addEventListener('close', () => resolve(answer), { once: true });
        box.showModal();
    });
}
function showStatus() {
    $('status').textContent = dirty ? 'Draft saved here. Not on the website yet.' : 'Website is up to date.';
    $('status').classList.toggle('draft', dirty);
    $('publish').disabled = !dirty;
    $('discard').hidden = !dirty;
}

/* ---------- Preview ---------- */
const preview = $('preview');
let current = null;      // slug of the page in the preview, or null for the home page
let afterLoad = null;
/* A new address each time the portal opens, so the browser never shows an old saved copy of the website. */
const FRESH = '&fresh=' + Date.now();
/* The preview always shows the computer view. On a smaller screen it is made smaller to fit. */
const VIEW_WIDTH = 1300;
function fitPreview() {
    const box = $('previewBox'), scale = box.clientWidth < 700 ? 1 : Math.min(1, box.clientWidth / VIEW_WIDTH);
    preview.style.width = box.clientWidth / scale + 'px';
    preview.style.height = box.clientHeight / scale + 'px';
    preview.style.transform = scale < 1 ? 'scale(' + scale + ')' : 'none';
}
new ResizeObserver(fitPreview).observe($('previewBox'));
function show(slug, then) {
    if (slug === current && preview.contentDocument && preview.contentDocument.getElementById('editChip')) { if (then) then(); return; }
    current = slug;
    afterLoad = then || null;
    preview.src = 'index.html?edit=1' + FRESH + (slug === null ? '' : '&page=' + encodeURIComponent(slug));
    listPages();
}
function listPages() {
    const page = content.pages.find((p) => p.slug === current);
    $('where').textContent = (page ? page.title : 'Home page') + '.';
    $('pages').replaceChildren(...content.pages.map((p) => make('li', {}, make('button', { type: 'button', textContent: p.title, className: p.slug === current ? 'on' : '', onclick: () => show(p.slug, () => openPage(p.slug)) }))));
}
let markPlaces = null;
function refresh() { preview.contentWindow.SiteContent.apply(content, imageUrl); if (markPlaces) markPlaces(); }
function setUpPreview() {
    markPlaces = null;
    const doc = preview.contentDocument;
    if (!preview.contentWindow.SiteContent) { toast('The preview could not load. Please refresh this page.'); return; }
    refresh();
    doc.head.append(make('style', { textContent: '.can-edit,.can-edit *{cursor:pointer!important}.can-edit.hot{outline:3px solid #f59e0b;outline-offset:-3px}iframe{pointer-events:none}#editChip{position:absolute;z-index:9999;background:#f59e0b;color:#1e1503;font:600 14px system-ui,sans-serif;padding:5px 11px;pointer-events:none}' }));
    const chip = make('div', { id: 'editChip', hidden: true });
    doc.body.append(chip);
    let places = [];
    /* Some parts are drawn again after each change, so they are looked up again. */
    markPlaces = () => {
        places = SECTIONS.map((s) => [doc.querySelectorAll(s.at[0])[s.at[1] || 0], s]).filter(([node]) => node);
        const pageBox = doc.getElementById('sitePage');
        if (pageBox) places.push([pageBox, { name: 'this page', page: current }]);
        places.forEach(([node]) => node.classList.add('can-edit'));
    };
    markPlaces();
    const find = (target) => places.find(([node]) => node === target.closest('.can-edit'));
    doc.addEventListener('mouseover', (e) => {
        const hit = find(e.target);
        places.forEach(([node]) => node.classList.toggle('hot', !!hit && node === hit[0]));
        chip.hidden = !hit;
        if (!hit) return;
        const r = hit[0].getBoundingClientRect();
        chip.textContent = 'Click to edit: ' + hit[1].name;
        chip.style.top = Math.max(r.top, 0) + preview.contentWindow.scrollY + 'px';
        chip.style.left = Math.max(r.left, 0) + 'px';
    });
    doc.addEventListener('click', (e) => {
        if (e.target.closest('.db-switch, .topic-tab')) return; // these buttons work in the preview
        e.preventDefault();
        e.stopPropagation();
        const hit = find(e.target);
        if (hit) { if (hit[1].page) openPage(hit[1].page); else openEditor(hit[1]); }
    }, true);
    doc.addEventListener('submit', (e) => e.preventDefault(), true);
    if (afterLoad) { const run = afterLoad; afterLoad = null; run(); }
}

/* ---------- Photos ---------- */
function pickFiles(accept, multiple) {
    return new Promise((resolve) => {
        const input = make('input', { type: 'file', accept, multiple: !!multiple });
        input.onchange = () => resolve(Array.from(input.files));
        input.oncancel = () => resolve([]);
        input.click();
    });
}
const readUrl = (blob) => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
});
/* Makes large photos smaller so the website stays fast, and returns the new path. */
async function addPhoto(file, max) {
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new Error(file.name + ' is not a JPG, PNG, WEBP or GIF photo.');
    let blob = file;
    if (file.type !== 'image/gif') {
        let bitmap;
        try { bitmap = await createImageBitmap(file); } catch (e) { throw new Error(file.name + ' could not be opened as a photo.'); }
        const scale = Math.min(1, (max || 1000) / Math.max(bitmap.width, bitmap.height));
        if (scale < 1 || file.size > 400000) {
            const canvas = make('canvas', { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) });
            canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
            blob = await new Promise((done) => canvas.toBlob(done, 'image/webp', 0.86)) || file;
        }
    } else if (file.size > 5e6) throw new Error(file.name + ' is larger than 5 MB.');
    const name = file.name.replace(/\.\w+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'photo';
    const path = 'uploads/' + name + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) + '.' + blob.type.split('/')[1].replace('jpeg', 'jpg');
    photos[path] = await readUrl(blob);
    return path;
}
async function choosePhoto(max) {
    const [file] = await pickFiles('image/png,image/jpeg,image/webp,image/gif');
    if (!file) return null;
    try { return await addPhoto(file, max); } catch (e) { toast(e.message); return null; }
}

async function choosePdf() {
    const [file] = await pickFiles('application/pdf');
    if (!file) return null;
    if (file.type !== 'application/pdf') { toast('Please choose a PDF file.'); return null; }
    if (file.size > 10e6) { toast('This PDF is larger than 10 MB. Please make it smaller first.'); return null; }
    const path = 'uploads/' + (file.name.replace(/\.\w+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'file') + '-' + Date.now().toString(36) + '.pdf';
    photos[path] = await readUrl(file);
    return path;
}

/* ---------- Choosing or creating a page for a web address ---------- */
let newPages = [];       // created in the open editor; kept only when it is saved
const allPages = () => content.pages.concat(newPages);
function createPage(title) {
    const all = allPages(), page = makePage(all, title);
    newPages.push(page);
    return page;
}
async function choosePage(address, title) {
    const select = make('select', { id: 'pickPage' }, make('option', { value: '', textContent: 'Create a new page' }), make('option', { value: 'index.html', textContent: 'Home page' }),
        ...allPages().map((p) => make('option', { value: PAGE_ADDRESS + p.slug, textContent: p.title })));
    select.value = address;
    if (select.selectedIndex < 0) select.value = '';
    const name = make('input', { id: 'newPageName', value: title || '' }), part = make('div', {}, make('label', { htmlFor: 'newPageName', textContent: 'New page name' }), name);
    select.onchange = () => { part.hidden = !!select.value; };
    select.onchange();
    const ok = await ask('Choose a page', [make('label', { htmlFor: 'pickPage', textContent: 'Open this page' }), select, part], [['Cancel', null], ['Use this page', true, true]]);
    if (!ok) return null;
    if (select.value) return select.value;
    if (!name.value.trim()) { toast('Please type a name for the new page.'); return null; }
    return PAGE_ADDRESS + createPage(name.value).slug;
}
/* Gives every row that has a name but no address its own new page. */
function fillAddresses(rows, key, quiet) {
    let made = 0, unnamed = 0;
    rows.forEach((r) => {
        const now = (r[key] || '').trim(), title = (r.title || r.label || r.name || '').trim();
        if (now && now !== '#') return;
        if (!title) { unnamed++; return; }
        if (/^home$/i.test(title)) { r[key] = 'index.html'; return; }
        const same = allPages().find((p) => p.title.toLowerCase() === title.toLowerCase());
        r[key] = PAGE_ADDRESS + (same || createPage(title)).slug;
        if (!same) made++;
    });
    if (!quiet) toast((made ? made + (made === 1 ? ' page' : ' pages') + ' created. Choose Save to keep.' : 'No page was needed.') + (unnamed ? ' ' + unnamed + ' rows have no name, so they were skipped.' : ''));
}

/* ---------- Excel ---------- */
let excelReady;
function loadExcel() {
    excelReady = excelReady || new Promise((resolve, reject) => {
        const s = make('script', { src: 'exceljs.min.js' });
        s.onload = resolve;
        s.onerror = () => { excelReady = null; reject(new Error('The Excel tool could not load. Check your internet connection.')); };
        document.head.append(s);
    });
    return excelReady;
}
function toIsoDate(value) {
    value = String(value).trim();
    const m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(value);
    return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : value;
}
function cellText(cell, type) {
    let v = cell.value;
    if (v && typeof v === 'object' && 'result' in v) v = v.result;
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    if (v === null || v === undefined) return '';
    if (typeof v === 'object') v = v.richText ? v.richText.map((t) => t.text).join('') : (v.text && v.text.richText ? cell.text : v.text) || '';
    return type === 'date' ? toIsoDate(v) : String(v).trim();
}
async function downloadExcel(field, rows) {
    await loadExcel();
    const book = new ExcelJS.Workbook(), sheet = book.addWorksheet('Sheet1');
    if (field.free) rows.forEach((r) => sheet.addRow(Array.from(r)));
    else sheet.columns = field.columns.map((c) => ({ header: c.label, key: c.key, width: c.type === 'long' ? 60 : c.wide ? 36 : 18 }));
    if (!field.free) rows.forEach((r) => sheet.addRow(r));
    sheet.getRow(1).font = { bold: true };
    sheet.views = [{ state: 'frozen', ySplit: 1 }];
    sheet.eachRow((r) => { r.alignment = { wrapText: true, vertical: 'top' }; });
    if (!field.free) field.columns.forEach((c, i) => { sheet.getColumn(i + 1).numFmt = '@'; });
    const url = URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    make('a', { href: url, download: (field.file || field.label) + '.xlsx' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
}
async function readExcel(file, field) {
    await loadExcel();
    const book = new ExcelJS.Workbook();
    try { await book.xlsx.load(await file.arrayBuffer()); } catch (e) { throw new Error('This file could not be read. Save it as an Excel Workbook (.xlsx) and try again.'); }
    const sheet = book.worksheets[0];
    if (field.free) {
        const table = [];
        sheet.eachRow((row) => { const line = []; for (let i = 1; i <= Math.min(sheet.columnCount, 20); i++) line.push(cellText(row.getCell(i))); if (line.some(Boolean)) table.push(line); });
        if (!table.length) throw new Error('This file is empty.');
        return table;
    }
    const plain = (s) => String(s).toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]/g, '');
    const where = {};
    sheet.getRow(1).eachCell((cell, n) => {
        const name = plain(cellText(cell)), col = name && field.columns.find((c) => [c.label].concat(c.also || []).some((l) => plain(l) === name));
        if (col && !where[col.key]) where[col.key] = n;
    });
    if (!Object.keys(where).length) throw new Error('The first row must have these headings: ' + field.columns.map((c) => c.label).join(', '));
    const rows = [];
    sheet.eachRow((row, n) => {
        if (n === 1) return;
        const item = {};
        field.columns.forEach((c) => { item[c.key] = where[c.key] ? cellText(row.getCell(where[c.key]), c.type) : ''; });
        if (Object.values(item).some(Boolean)) rows.push(item);
    });
    if (!rows.length) throw new Error('No rows were found below the headings in this file.');
    return rows;
}

/* ---------- Editor fields ---------- */
function photoCell(get, set, max) {
    const img = make('img', { alt: '' }), button = make('button', { type: 'button' });
    const clear = make('button', { type: 'button', textContent: 'Remove', onclick: () => { set(''); draw(); } });
    const draw = () => {
        const p = get();
        img.hidden = clear.hidden = !p;
        if (p) img.src = imageUrl(p);
        button.textContent = p ? 'Change' : 'Upload';
    };
    button.onclick = async () => { const p = await choosePhoto(max); if (p) { set(p); draw(); } };
    draw();
    return [img, button, clear];
}

function sheetField(original, data) {
    const field = { ...original };
    const wrap = make('div', { className: 'sheet-wrap' });
    const rows = () => data[field.key];
    /* A free table has columns A, B, C... and each row is a plain list. */
    const setColumns = () => {
        if (!field.free) return;
        const width = Math.max(1, ...rows().map((r) => r.length));
        rows().forEach((r) => { while (r.length < width) r.push(''); });
        field.columns = Array.from({ length: width }, (_, i) => text(i, String.fromCharCode(65 + i)));
    };
    setColumns();
    const blank = () => field.free ? field.columns.map(() => '') : Object.fromEntries(field.columns.map((c) => [c.key, c.type === 'icon' ? 'fa-book' : '']));
    const focusCell = (r, c) => { const n = wrap.querySelector(`[data-r="${r}"][data-c="${c}"]`); if (n) n.focus(); };
    /* Long lists show 100 rows at a time, and can be searched. */
    const PER_PAGE = 100;
    let pageNo = 0, findText = '', problemsOnly = false;
    const listed = () => {
        let list = rows().map((_, i) => i);
        const words = findText.toLowerCase().split(/\s+/).filter(Boolean);
        if (words.length) list = list.filter((i) => { const all = Object.values(rows()[i]).join(' ').toLowerCase(); return words.every((w) => all.includes(w)); });
        if (problemsOnly) list = list.filter((i) => { const r = linkResult(rows()[i].link); return r && r.s !== 'ok'; });
        return list;
    };
    const addRow = () => {
        if (field.paged) { findText = ''; problemsOnly = false; if (finder) finder.value = ''; }
        rows().push(blank());
        pageNo = field.paged ? Math.floor((rows().length - 1) / PER_PAGE) : 0;
        draw();
        focusCell(rows().length - 1, 0);
    };

    function paste(e, r, c) {
        const raw = (e.clipboardData || window.clipboardData).getData('text').replace(/\r/g, '').replace(/\n$/, '');
        if (!raw.includes('\t') && !(raw.includes('\n') && field.columns[c].type !== 'long')) return;
        e.preventDefault();
        const table = [[]];
        for (const m of raw.matchAll(/(?:"((?:[^"]|"")*)"|([^\t\n]*))(\t|\n|$)/g)) {
            table[table.length - 1].push(m[1] !== undefined ? m[1].replace(/""/g, '"') : m[2]);
            if (m[3] === '\n') table.push([]);
            if (m[3] === '') break;
        }
        table.forEach((line, i) => {
            if (!rows()[r + i]) { if (field.fixed) return; rows().push(blank()); }
            line.forEach((v, j) => {
                if (field.free && c + j < 20) rows()[r + i][c + j] = v.trim();
                const col = field.columns[c + j];
                if (!field.free && col && !['image', 'icon', 'file'].includes(col.type)) rows()[r + i][col.key] = col.type === 'date' ? toIsoDate(v) : v.trim();
            });
        });
        draw();
        focusCell(r, c);
    }
    function cell(row, r, col, c) {
        const td = make('td', { className: col.wide ? 'w' : '' });
        if (col.type === 'image') { td.append(make('div', { className: 'pic' }, ...photoCell(() => row[col.key], (v) => { row[col.key] = v; }))); return td; }
        if (col.type === 'file') {
            const name = make('span'), button = make('button', { type: 'button' });
            const draw = () => { name.textContent = row[col.key] ? row[col.key].split('/').pop() : ''; button.textContent = row[col.key] ? 'Change' : 'Upload PDF'; };
            button.onclick = async () => { const p = await choosePdf(); if (p) { row[col.key] = p; draw(); } };
            draw();
            td.append(make('div', { className: 'pic' }, button, name));
            return td;
        }
        let input;
        if (col.type === 'icon') {
            const options = row[col.key] in ICONS ? ICONS : { [row[col.key]]: row[col.key], ...ICONS };
            input = make('select', {}, ...Object.entries(options).map(([v, l]) => make('option', { value: v, textContent: l })));
        } else if (col.type === 'long') input = make('textarea');
        else input = make('input', { type: col.type === 'date' && /^(\d{4}-\d\d-\d\d)?$/.test(row[col.key]) ? 'date' : 'text' });
        input.value = row[col.key] || '';
        input.dataset.r = r;
        input.dataset.c = c;
        input.setAttribute('aria-label', col.label + ', row ' + (r + 1));
        input.oninput = () => { row[col.key] = input.value; if (col.web && field.checkLinks) input.closest('tr').querySelector('.link-state').replaceWith(linkState(row.link)); };
        input.onpaste = (e) => paste(e, r, c);
        if (input.tagName === 'INPUT') input.onkeydown = (e) => {
            if (e.key === 'Enter') { e.preventDefault(); if (r + 1 === rows().length && !field.fixed) addRow(); focusCell(r + 1, c); }
            if (input.type === 'text' && e.key === 'ArrowDown') focusCell(r + 1, c);
            if (input.type === 'text' && e.key === 'ArrowUp') focusCell(r - 1, c);
        };
        if (col.type === 'link') {
            const pick = make('button', { type: 'button', textContent: 'Page', onclick: async () => {
                const address = await choosePage(input.value, row.title || row.label || '');
                if (address) { row[col.key] = input.value = address; }
            } });
            pick.setAttribute('aria-label', 'Choose or create a page for row ' + (r + 1));
            td.append(make('div', { className: 'link-cell' }, input, pick));
        } else td.append(input);
        return td;
    }
    /* Menu rows: a main name moves and is deleted together with the names under it. */
    function addGroupActions(tr, row, r, act) {
        const list = rows(), end = (i) => { let n = i + 1; while (n < list.length && list[n].sub) n++; return n; };
        const start = (i) => { while (i > 0 && list[i].sub) i--; return i; };
        const size = row.sub ? 1 : end(r) - r;
        const before = row.sub ? (r > 0 && list[r - 1].sub ? r - 1 : -1) : r > 0 ? start(r - 1) : -1;
        const after = row.sub ? (r + 1 < list.length && list[r + 1].sub ? r + 1 : -1) : r + size < list.length ? end(r + size) - size : -1;
        const move = (to) => () => list.splice(to, 0, ...list.splice(r, size));
        tr.className = row.sub ? 'under' : 'top';
        tr.append(make('td', { className: 'acts' }, act('↑', 'Move up', before < 0, move(before)), ' ', act('↓', 'Move down', after < 0, move(after)), ' ',
            act('Delete', 'Delete', false, async () => {
                if (size > 1 && !await ask('Delete “' + row.label + '” from the menu?', 'The ' + (size - 1) + (size === 2 ? ' name' : ' names') + ' under it will also be removed from the menu. Their pages are kept.', [['Cancel', null], ['Delete', true, true]])) return;
                list.splice(r, size);
                draw();
            }), ' ',
            act('Add under', 'Add a name under', false, () => { const at = end(start(r)); list.splice(at, 0, { ...blank(), sub: true }); setTimeout(() => focusCell(at, 0)); })));
    }
    function draw() {
        setColumns();
        const top = wrap.scrollTop, left = wrap.scrollLeft;
        const head = make('tr', {}, make('th', { className: 'num' }), ...field.columns.flatMap((c) => c.web && field.checkLinks ? [make('th', { textContent: c.label }), make('th', { textContent: 'Is it active?' })] : [make('th', { textContent: c.label })]), field.fixed ? null : make('th', { textContent: 'Row' }));
        const all = field.paged ? listed() : rows().map((_, i) => i);
        if (field.paged) pageNo = Math.max(0, Math.min(pageNo, Math.ceil(all.length / PER_PAGE) - 1));
        const body = (field.paged ? all.slice(pageNo * PER_PAGE, (pageNo + 1) * PER_PAGE) : all).map((r) => {
            const row = rows()[r];
            const tr = make('tr', {}, make('td', { className: 'num', textContent: r + 1 }), ...field.columns.flatMap((col, c) => col.web && field.checkLinks ? [cell(row, r, col, c), make('td', {}, linkState(row.link))] : [cell(row, r, col, c)]));
            if (!field.fixed) {
                const act = (label, name, disabled, run) => { const b = make('button', { type: 'button', textContent: label, disabled, onclick: () => { run(); draw(); } }); b.setAttribute('aria-label', name + ' row ' + (r + 1)); return b; };
                if (field.groups) { addGroupActions(tr, row, r, act); return tr; }
                tr.append(make('td', { className: 'acts' },
                    act('↑', 'Move up', r === 0, () => rows().splice(r - 1, 0, rows().splice(r, 1)[0])), ' ',
                    act('↓', 'Move down', r === rows().length - 1, () => rows().splice(r + 1, 0, rows().splice(r, 1)[0])), ' ',
                    act('Delete', 'Delete', false, () => rows().splice(r, 1))));
            }
            return tr;
        });
        wrap.replaceChildren(make('table', { className: field.free ? 'sheet free' : 'sheet' }, make('thead', {}, head), make('tbody', {}, ...body)));
        if (!rows().length) wrap.append(make('p', { className: 'empty', textContent: 'No rows yet. Choose “Add row” to begin.' }));
        else if (!all.length) wrap.append(make('p', { className: 'empty', textContent: problemsOnly ? 'Every checked website is active.' : 'Nothing found. Try another word.' }));
        if (field.paged) showPager(all.length);
        if (field.checkLinks) showSummary();
        wrap.scrollTop = top;
        wrap.scrollLeft = left;
    }
    async function importExcel() {
        const [file] = await pickFiles('.xlsx');
        if (!file) return;
        try {
            const fresh = await readExcel(file, field);
            const how = !rows().length ? 'replace' : await ask('Use ' + fresh.length + ' rows from ' + file.name + '?', 'You can replace the rows in this sheet, or add the new rows below them.', [['Cancel', null], ['Add below', 'add'], ['Replace all rows', 'replace', true]]);
            if (!how) return;
            const key = field.columns[0].key, pic = !field.free && field.columns.find((c) => c.type === 'image');
            if (pic) fresh.forEach((f) => { const old = !f[pic.key] && f[key] && rows().find((o) => o[key] === f[key]); if (old) f[pic.key] = old[pic.key]; });
            data[field.key] = how === 'add' ? rows().concat(fresh) : fresh;
            draw();
            toast(fresh.length + ' rows added from Excel. Choose Save to keep them.');
        } catch (e) { toast(e.message); }
    }
    const pager = make('div', { className: 'tools pager' }), summary = make('p', { className: 'help', role: 'status' });
    const finder = field.paged ? make('input', { type: 'search', placeholder: 'Find in this list', oninput: () => { findText = finder.value; pageNo = 0; draw(); } }) : null;
    if (finder) finder.setAttribute('aria-label', 'Find in this list');
    function showPager(count) {
        const pages = Math.ceil(count / PER_PAGE);
        pager.hidden = pages < 2;
        const go = (label, to) => make('button', { type: 'button', textContent: label, disabled: to < 0 || to >= pages, onclick: () => { pageNo = to; draw(); wrap.scrollTop = 0; } });
        pager.replaceChildren(go('Earlier rows', pageNo - 1), make('span', { textContent: 'Rows ' + (pageNo * PER_PAGE + 1) + ' to ' + Math.min(count, (pageNo + 1) * PER_PAGE) + ' of ' + count }), go('More rows', pageNo + 1));
    }
    function showSummary() {
        const count = { ok: 0, bad: 0 };
        rows().forEach((r) => { const x = linkResult(r.link); if (x) count[x.s]++; });
        problems.hidden = !count.bad && !problemsOnly;
        problems.textContent = problemsOnly ? 'Show all' : 'Show only not active';
        if (linkCheckMessage) summary.textContent = linkCheckMessage;
        else if (!linkStatus.checkedAt) summary.textContent = 'The links have not been checked yet. Press “Check links”.';
        else summary.textContent = 'Last checked ' + new Date(linkStatus.checkedAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) + ': ' + count.ok + ' active, ' + count.bad + ' not active.';
    }
    const problems = field.checkLinks ? make('button', { type: 'button', hidden: true, onclick: () => { problemsOnly = !problemsOnly; pageNo = 0; draw(); } }) : null;
    const checker = field.checkLinks ? make('button', { type: 'button', className: 'main', textContent: 'Check links', onclick: async () => {
        checker.disabled = true;
        try { await checkLinks(rows().map((r) => r.link), () => showSummary()); } finally { checker.disabled = false; draw(); }
    } }) : null;
    const link = field.columns.find((c) => c.type === 'link');
    const tools = field.fixed ? null : make('div', { className: 'tools' },
        make('button', { type: 'button', textContent: field.groups ? 'Add menu name' : 'Add row', onclick: addRow }),
        field.free ? make('button', { type: 'button', textContent: 'Add column', onclick: () => { if (field.columns.length < 20) { if (!rows().length) rows().push(['']); rows().forEach((r) => r.push('')); draw(); } } }) : null,
        field.free ? make('button', { type: 'button', textContent: 'Delete last column', onclick: () => { if (field.columns.length > 1) { rows().forEach((r) => r.pop()); draw(); } } }) : null,
        link ? make('button', { type: 'button', textContent: 'Create pages for empty addresses', onclick: () => { fillAddresses(rows(), link.key); draw(); } }) : null,
        field.file ? make('button', { type: 'button', textContent: 'Upload Excel file', onclick: importExcel }) : null,
        field.file ? make('button', { type: 'button', textContent: 'Download as Excel', onclick: () => downloadExcel(field, rows()).catch((e) => toast(e.message)) }) : null, checker, problems, finder);
    draw();
    return field.paged ? [tools, summary, wrap, pager] : [tools, wrap];
}

function photosField(field, data) {
    const grid = make('div', { className: 'logos' });
    const rows = () => data[field.key];
    async function add(files) {
        const failed = [];
        for (const f of files) {
            try { const image = await addPhoto(f, field.max || 500); rows().push({ name: f.name.replace(/\.\w+$/, ''), image, link: '' }); } catch (e) { failed.push(e.message); }
        }
        draw();
        if (failed.length) toast(failed.join(' '));
        else if (files.length) toast(files.length + (files.length === 1 ? ' photo' : ' photos') + ' added at the end. Choose Save to keep.');
    }
    function draw() {
        grid.replaceChildren(...rows().map((p, i) => {
            const name = make('input', { value: p.name, placeholder: field.itemName || 'Publisher name', oninput: () => { p.name = name.value; } });
            const link = make('input', { value: p.link, placeholder: 'Link (optional)', oninput: () => { p.link = link.value; } });
            name.setAttribute('aria-label', (field.itemName || 'Publisher name') + ' ' + (i + 1));
            link.setAttribute('aria-label', 'Link ' + (i + 1));
            const move = (label, text, to) => { const b = make('button', { type: 'button', textContent: label, disabled: to < 0 || to >= rows().length, onclick: () => { rows().splice(to, 0, rows().splice(i, 1)[0]); draw(); } }); b.setAttribute('aria-label', text + ' ' + p.name); return b; };
            return make('div', { className: 'logo' }, make('img', { src: imageUrl(p.image), alt: '', loading: 'lazy' }), name, field.noLink ? null : link,
                make('div', { className: 'tools' }, field.noLink ? null : make('button', { type: 'button', textContent: 'Page', onclick: async () => { const a = await choosePage(p.link, p.name); if (a) { p.link = link.value = a; } } }), move('←', 'Move earlier', i - 1), move('→', 'Move later', i + 1), make('button', { type: 'button', textContent: 'Delete', onclick: () => { rows().splice(i, 1); draw(); } })));
        }));
    }
    const drop = make('div', { className: 'drop' }, make('button', { type: 'button', className: 'main', textContent: 'Upload photos', onclick: async () => add(await pickFiles('image/png,image/jpeg,image/webp,image/gif', true)) }), make('p', { className: 'help', textContent: 'You can choose many photos at once, or drag them here.' }));
    drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
    drop.ondragleave = () => drop.classList.remove('over');
    drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); add(Array.from(e.dataTransfer.files)); };
    draw();
    const fill = make('div', { className: 'tools' }, make('button', { type: 'button', textContent: 'Create pages for empty addresses', onclick: () => { fillAddresses(rows(), 'link'); draw(); } }));
    return [drop, field.itemName ? null : fill, grid];
}

/* The page builder: a list of parts that can be added, moved and deleted. */
function blocksField(field, data) {
    const list = make('div');
    const blocks = data[field.key];
    function draw(focus) {
        list.replaceChildren(...blocks.map((b, i) => {
            const kind = BLOCKS[b.type], act = (label, name, disabled, run) => { const n = make('button', { type: 'button', textContent: label, disabled, onclick: run }); n.setAttribute('aria-label', name + ' part ' + (i + 1)); return n; };
            const move = (to) => () => { blocks.splice(to, 0, blocks.splice(i, 1)[0]); draw(); };
            return make('div', { className: 'block' }, make('div', { className: 'block-head' }, make('strong', { textContent: (i + 1) + '. ' + kind.name }),
                act('↑', 'Move up', i === 0, move(i - 1)), act('↓', 'Move down', i === blocks.length - 1, move(i + 1)), act('Delete', 'Delete', false, () => { blocks.splice(i, 1); draw(); })),
                make('div', { className: 'block-body' }, ...kind.fields.map((f) => fieldView(f, b, i + '-'))));
        }));
        if (!blocks.length) list.append(make('p', { className: 'help', textContent: 'This page is blank. Add a part below.' }));
        if (focus) { const last = list.lastElementChild, input = last.querySelector('input'); last.scrollIntoView({ block: 'nearest' }); if (input) input.focus(); }
    }
    draw();
    return [list, make('div', { className: 'add-block' }, make('div', { className: 'label', textContent: 'Add to this page' }), make('div', { className: 'tools' },
        ...Object.entries(BLOCKS).map(([type, k]) => make('button', { type: 'button', textContent: k.name, onclick: () => { blocks.push({ type, ...copy(k.empty) }); draw(true); } }))))];
}

function fieldView(field, data, prefix) {
    const id = 'f-' + (prefix || '') + field.key;
    const box = make('div', { className: 'field' });
    const simple = field.type === 'text' || field.type === 'long';
    box.append(simple ? make('label', { htmlFor: id, textContent: field.label }) : make('div', { className: 'label', textContent: field.label }));
    if (field.help) box.append(make('p', { className: 'help', textContent: field.help }));
    if (simple) {
        const input = make(field.type === 'long' ? 'textarea' : 'input', { id, value: data[field.key] || '' });
        if (field.number) input.inputMode = 'numeric';
        input.oninput = () => { data[field.key] = input.value; };
        box.append(input);
    } else if (field.type === 'image') box.append(make('div', { className: 'photo' }, ...photoCell(() => data[field.key], (v) => { data[field.key] = v; }, field.max || 1200).slice(0, 2)));
    else if (field.type === 'link') {
        const input = make('input', { value: data[field.key] || '' });
        input.setAttribute('aria-label', field.label);
        input.oninput = () => { data[field.key] = input.value.trim(); };
        box.append(make('div', { className: 'one-link' }, input, make('button', { type: 'button', textContent: 'Page', onclick: async () => {
            const address = await choosePage(input.value, data.heading || '');
            if (address) data[field.key] = input.value = address;
        } })));
    } else box.append(...({ photos: photosField, blocks: blocksField, catalog: catalogField, oerStatus: oerStatusField, oerStats: oerStatsField }[field.type] || sheetField)(field, data).filter(Boolean));
    return box;
}

/* ---------- OER sources: working (green) or not working (red), checked by the OER helper ---------- */
function oerStatusField() {
    const helper = String((content && content.search && content.search.oerHelper) || '').trim().replace(/\/+$/, '');
    const info = make('p', { className: 'catalog-info', textContent: helper ? 'Looking for the last check…' : 'First paste the OER helper address in the “Search box” section and save it.' });
    const table = make('table', { className: 'oer-status' });
    const when = (t) => new Date(t).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
    const show = (r) => {
        const good = r.results.filter((x) => x.ok).length;
        info.textContent = good + ' of ' + r.results.length + ' sources are working · ' + (r.automatic ? 'automatic check ' : 'checked ') + when(r.checkedAt) + '. New sources you add are tested after you publish.';
        table.replaceChildren(make('tr', {}, make('th', { textContent: 'Source' }), make('th', { textContent: 'Working?' }), make('th', { textContent: 'Details' })));
        r.results.forEach((x) => {
            const state = make('td', { className: 'link-state ' + (x.ok ? 'ok' : 'bad') }, make('strong', { textContent: x.ok ? '● Working' : '● Not working' }));
            const detail = x.ok ? (x.total ? x.total.toLocaleString('en-IN') + ' results for “' + r.word + '”' : (x.note || 'Website opens')) : (x.note || 'No answer');
            table.append(make('tr', {}, make('td', { textContent: x.name }), state, make('td', { textContent: detail + ' · ' + (x.ms / 1000).toFixed(1) + ' s' })));
        });
    };
    if (helper) fetch(helper + '/?status=last&t=' + Date.now(), { cache: 'no-store' }).then((x) => x.json()).then((r) => {
        if (r && r.ok && r.results) show(r); else info.textContent = 'Not checked yet. Press “Check sources”.';
    }).catch(() => { info.textContent = 'Not checked yet. Press “Check sources”.'; });
    const button = make('button', { type: 'button', className: 'main', textContent: 'Check sources now', disabled: !helper, onclick: async () => {
        button.disabled = true;
        button.textContent = 'Checking… (about 30 seconds)';
        info.textContent = 'Please wait – testing every source now…';
        table.replaceChildren();
        try {
            /* Two halves at once: the helper may make only 50 requests per call. */
            const parts = await Promise.all(['1', '2'].map((n) => fetch(helper + '/?status=1&part=' + n + '&t=' + Date.now(), { cache: 'no-store' }).then((x) => x.json()).catch(() => null)));
            const good = parts.filter((x) => x && x.ok);
            if (!good.length) throw new Error((parts[0] && parts[0].error) || 'no answer');
            const r = { ...good[0], results: good.flatMap((x) => x.results || []) };
            show(r);
        } catch (e) {
            info.textContent = 'The OER helper could not be reached. Check its address in the “Search box” section. (' + e.message + ')';
        } finally {
            button.disabled = false;
            button.textContent = 'Check sources now';
        }
    } });
    return [make('div', { className: 'tools' }, button), info, table];
}

/* ---------- OER: what people searched in the last 30 days (counts only, no names) ---------- */
function oerStatsField() {
    const helper = String((content && content.search && content.search.oerHelper) || '').trim().replace(/\/+$/, '');
    const info = make('p', { className: 'catalog-info', textContent: helper ? 'Loading…' : 'First paste the OER helper address in the “Search box” section.' });
    const box = make('div', { className: 'oer-stats' });
    const table = (title, rows, col) => {
        const t = make('table', { className: 'oer-status' });
        t.append(make('tr', {}, make('th', { textContent: title }), make('th', { textContent: col })));
        rows.forEach((r) => t.append(make('tr', {}, make('td', { textContent: r.words }), make('td', { textContent: String(col === 'Times' ? r.times : r.noResults) }))));
        return t;
    };
    if (helper) fetch(helper + '/?stats=1&t=' + Date.now(), { cache: 'no-store' }).then((x) => x.json()).then((r) => {
        if (!r || !r.ok) { info.textContent = r && /OER_KV/.test(r.error || '') ? 'Search counts are off. Connect the OER_KV store to the helper in Cloudflare to turn them on.' : 'Could not read the search counts.'; return; }
        info.textContent = r.searches.toLocaleString('en-IN') + ' OER searches in the last ' + r.days + ' days.';
        box.append(make('p', { className: 'label', textContent: 'Most searched' }), table('Search words', r.top, 'Times'));
        if (r.zero.length) box.append(make('p', { className: 'label', textContent: 'Searches that found nothing (material you may want to add)' }), table('Search words', r.zero, 'Times with no results'));
    }).catch(() => { info.textContent = 'Could not read the search counts.'; });
    return [info, box];
}

/* ---------- Library Catalog book list ---------- */
/* Reads a CSV file. Commas, semicolons or tabs can separate the columns. */
function readCsv(text) {
    text = text.replace(/^\uFEFF/, '');
    const first = text.split(/\r?\n/, 1)[0];
    const sep = [',', ';', '\t'].sort((a, b) => first.split(b).length - first.split(a).length)[0];
    const rows = [];
    let row = [], cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (quoted) {
            if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') quoted = false; else cell += ch;
        } else if (ch === '"' && !cell) quoted = true;
        else if (ch === sep) { row.push(cell); cell = ''; }
        else if (ch === '\n' || ch === '\r') {
            if (ch === '\r' && text[i + 1] === '\n') i++;
            row.push(cell); cell = '';
            if (row.some((c) => c.trim())) rows.push(row);
            row = [];
        } else cell += ch;
    }
    row.push(cell);
    if (row.some((c) => c.trim())) rows.push(row);
    return rows;
}
async function readBookList(file) {
    let table;
    if (/\.csv$/i.test(file.name)) table = readCsv(await file.text());
    else {
        await loadExcel();
        const book = new ExcelJS.Workbook();
        try { await book.xlsx.load(await file.arrayBuffer()); } catch (e) { throw new Error('This file could not be read. Save it as an Excel Workbook (.xlsx) or CSV and try again.'); }
        const sheet = book.worksheets[0], width = Math.min(sheet.columnCount, 40);
        table = [];
        sheet.eachRow((row) => { const line = []; for (let i = 1; i <= width; i++) line.push(cellText(row.getCell(i))); table.push(line); });
    }
    if (table.length < 2) throw new Error('This file has no books below the headings.');
    return CatalogBuild.build(table[0], table.slice(1));
}
function catalogField(field, data) {
    const info = make('p', { className: 'catalog-info', textContent: 'Checking the book list on the website...' });
    const describe = (list, where) => {
        const titles = list.rows.length.toLocaleString('en-IN'), copies = list.copies.toLocaleString('en-IN');
        const day = new Date(list.updated).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
        return where + titles + ' titles (' + copies + ' copies), updated ' + day + '.';
    };
    if (catalogNow) info.textContent = describe(JSON.parse(catalogNow), 'In your draft, not published yet: ');
    else fetch('catalog.json?t=' + Date.now(), { cache: 'no-store' }).then((r) => r.ok ? r.json() : null)
        .then((list) => { info.textContent = list ? describe(list, 'On the website now: ') : 'There is no book list on the website yet.'; })
        .catch(() => { info.textContent = 'The book list on the website could not be checked.'; });
    const picker = make('input', { type: 'file', accept: '.xlsx,.csv', hidden: true });
    const button = make('button', { type: 'button', className: 'main', textContent: 'Upload Excel or CSV', onclick: () => picker.click() });
    picker.onchange = async () => {
        const file = picker.files[0];
        picker.value = '';
        if (!file) return;
        button.disabled = true;
        info.textContent = 'Reading ' + file.name + '... A big file can take up to a minute.';
        try {
            const list = await readBookList(file);
            catalogPending = JSON.stringify(list);
            data.updated = list.updated;
            const missing = ['status', 'callNo', 'author'].filter((k) => !list.fields.includes(k) || (k === 'status' && !list.rows.some((r) => r[list.fields.indexOf('status')] !== 'AV')));
            info.textContent = describe(list, 'Ready from ' + file.name + ': ') + ' Choose Save, then “Publish to website”.'
                + (list.fields.includes('callNo') ? '' : ' Note: no CallNo column was found.')
                + (list.fields.includes('author') ? '' : ' Note: no Author column was found.')
                + (missing.includes('status') ? ' Note: every book shows as Available.' : '');
        } catch (e) {
            info.textContent = e.message || 'This file could not be read.';
        } finally { button.disabled = false; }
    };
    return [info, make('div', { className: 'tools' }, button, picker)];
}

/* Returns a message if something typed cannot be used. */
function check(section, data) {
    const badLink = (u) => u && !/^(https?:\/\/|www\.|mailto:|tel:|#|[\w./%?=&#-]+$)/i.test(u.trim());
    for (const f of section.fields) {
        if (f.type === 'link' && badLink(data[f.key])) return 'Please check the web address in “' + f.label + '”.';
        if (f.number) {
            data[f.key] = String(data[f.key]).replace(/[,\s]/g, '');
            if (!/^\d+$/.test(data[f.key])) return f.label + ' must be a number.';
        }
        if (f.map) {
            const m = /src="([^"]+)"/.exec(data[f.key]);
            if (m) data[f.key] = m[1].replace(/&amp;/g, '&');
            if (!/^https:\/\/www\.google\.com\/maps\//.test(data[f.key])) return 'Please paste the Google Maps embed code.';
        }
        if (f.required && !data[f.key].trim()) return f.label + ' cannot be empty.';
        if (f.type === 'blocks') {
            for (const b of data[f.key]) { const problem = check(BLOCKS[b.type], b); if (problem) return BLOCKS[b.type].name + ': ' + problem; }
            continue;
        }
        if (!Array.isArray(data[f.key])) continue;
        if (f.needOne && !data[f.key].length) return 'Please keep at least one photo.';
        if (!f.fixed) data[f.key] = data[f.key].filter((r) => Object.entries(r).some(([k, v]) => k !== 'icon' && k !== 'sub' && String(v).trim()));
        if (f.groups && data[f.key].some((r) => !r.label.trim())) return 'Every menu row needs a name.';
        const web = f.columns && f.columns.find((c) => c.web);
        if (web) for (const [i, r] of data[f.key].entries()) {
            if (!r.name.trim()) return f.label + ', row ' + (i + 1) + ': please type a name.';
            const a = r[web.key].trim();
            r[web.key] = a && !/^[a-z]+:/i.test(a) ? 'https://' + a : a;
            if (a && (!/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(r[web.key]))) return f.label + ', row ' + (i + 1) + ': the web address should look like https://example.com';
        }
        for (const [i, r] of data[f.key].entries()) if (badLink(r.link) || badLink(r.url)) return f.label + ', row ' + (i + 1) + ': the link should start with https://';
        if ((section.id === 'events' || section.id === 'news') && data[f.key].some((r) => !r.title.trim())) return 'Every row needs a title.';
    }
    return '';
}

const pageSection = (page) => ({ id: 'page', name: 'Page: ' + page.title, page: page.slug, fields: [text('title', 'Page name', { required: 1 }), { key: 'blocks', label: 'Page content', type: 'blocks',
    help: isMenuPage(content, page.slug) ? 'Every part with a heading opens as its own page. The headings show under “' + page.title + '” in the menu, in this order. Leave the heading empty to keep a part on the same page as the one above it.' : '' }] });
function openPage(slug) {
    const page = content.pages.find((p) => p.slug === slug);
    if (page) openEditor(pageSection(page));
}
/* Keeps a change in the preview and in this browser's draft. */
async function keepChange(message) {
    content.updatedAt = Date.now();
    dirty = true;
    const used = JSON.stringify(content);
    waiting = Object.keys(photos).filter((p) => used.includes(p) && !published.has(p));
    refresh();
    listPages();
    showStatus();
    try { await saveDraft(); toast(message); } catch (err) { toast('Shown in the preview, but this browser could not store the draft. Publish before closing this page.'); }
}
/* Runs a change on every web address in the content. */
function eachAddress(node, run) {
    if (!node || typeof node !== 'object') return;
    Object.entries(node).forEach(([k, v]) => { if ((k === 'url' || k === 'link') && typeof v === 'string') run(node, k); else eachAddress(v, run); });
}
async function deletePage(slug) {
    const page = content.pages.find((p) => p.slug === slug), address = PAGE_ADDRESS + slug;
    let links = 0;
    eachAddress(content, (n, k) => { if (n[k] === address) links++; });
    if (!await ask('Delete “' + page.title + '”?', 'The page and its content will be removed.' + (links ? ' ' + links + (links === 1 ? ' web address opens' : ' web addresses open') + ' this page and will become empty.' : ''), [['Keep page', null], ['Delete page', true, true]])) return;
    eachAddress(content, (n, k) => { if (n[k] === address) n[k] = ''; });
    content.pages = content.pages.filter((p) => p.slug !== slug);
    $('editor').close();
    await keepChange('Page deleted from the draft.');
    show(null);
}

function openEditor(section) {
    const box = $('editor');
    if (box.open || !content) return;
    newPages = [];
    catalogPending = null;
    const source = () => section.page ? content.pages.find((p) => p.slug === section.page) : content[section.id];
    const data = copy(source()), before = JSON.stringify(data);
    const changed = () => JSON.stringify(data) !== before;
    const close = async () => {
        if (changed() && !await ask('Close without saving?', 'Your changes in this section will be lost.', [['Keep editing', null], ['Close without saving', true, true]])) return;
        box.close();
    };
    const form = make('form', { noValidate: true },
        make('div', { className: 'ed-head' }, make('h2', { id: 'editorTitle', textContent: section.name }), make('button', { type: 'button', textContent: 'Close', onclick: close })),
        make('div', { className: 'ed-body' }, ...section.fields.map((f) => fieldView(f, data))),
        make('div', { className: 'ed-foot' }, section.page ? make('button', { type: 'button', className: 'left', textContent: 'Delete page', onclick: () => deletePage(section.page) }) : null, make('button', { type: 'button', textContent: 'Cancel', onclick: close }), make('button', { className: 'main', textContent: 'Save' })));
    form.onsubmit = async (e) => {
        e.preventDefault();
        /* A new name in the menu, top bar or Quick Links gets its own page by itself. */
        if (SHARED.includes(section.id)) section.fields.filter((f) => f.type === 'sheet').forEach((f) => fillAddresses(data[f.key], 'url', true));
        const problem = check(section, data);
        if (problem) { toast(problem); return; }
        if (changed()) {
            const added = newPages.filter((p) => JSON.stringify(data).includes(PAGE_ADDRESS + p.slug));
            if (section.page) Object.assign(source(), data); else content[section.id] = data;
            if (section.id === 'catalog' && catalogPending) { catalogNow = catalogPending; catalogPending = null; }
            content.pages.push(...added);
            box.close();
            await keepChange('Saved as a draft.' + (added.length ? ' ' + added.length + (added.length === 1 ? ' new page is' : ' new pages are') + ' in the Pages list.' : '') + ' Choose “Publish to website” when you are ready.');
            return;
        }
        box.close();
    };
    box.classList.toggle('wide', section.fields.some((f) => ['sheet', 'photos', 'blocks'].includes(f.type)));
    box.oncancel = (e) => { e.preventDefault(); close(); };
    box.replaceChildren(form);
    box.showModal();
}

/* ---------- Checking links ---------- */
/* A web page may not test other websites, so GitHub does it: the portal saves the list as
   link-request.json, GitHub runs check-links.mjs and answers in link-status.json. */
let linkStatus = { checkedAt: '', results: {} };
let linkCheckMessage = '';
let journalsLive = '';   // the published list, to see if it changed
const linkResult = (url) => Object.hasOwn(linkStatus.results, (url || '').trim()) ? linkStatus.results[url.trim()] : null;
function linkState(url) {
    const r = linkResult(url), name = !(url || '').trim() ? '' : !r ? 'Not checked' : { ok: 'Active', bad: 'Not active' }[r.s];
    const box = make('div', { className: 'link-state ' + (r ? r.s : '') }, make('strong', { textContent: name }));
    if (r && r.note) box.append(make('span', { textContent: r.note }));
    if (/^https?:\/\//i.test((url || '').trim())) box.append(make('a', { href: url.trim(), target: '_blank', rel: 'noopener', textContent: 'Open' }));
    return box;
}
const CHECK_JOB = `name: Check links
on:
  push:
    paths: [link-request.json]
  schedule:
    - cron: '37 20 1 * *'
  workflow_dispatch:
permissions:
  contents: write
concurrency:
  group: check-links
  cancel-in-progress: true
jobs:
  check:
    runs-on: ubuntu-latest
    timeout-minutes: 120
    steps:
      - uses: actions/checkout@v4
      - run: node check-links.mjs
      - run: |
          git config user.name "Link checker"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add link-status.json
          git commit -m "Update link check results"
          for i in 1 2 3; do git pull --rebase && git push && exit 0; sleep 5; done
          exit 1
`;
async function fileText(path) {
    try { return await github('/contents/' + path, { accept: 'application/vnd.github.raw+json', raw: true }); } catch (e) { if (e.status === 404) return null; throw e; }
}
async function checkLinks(list, changed) {
    const urls = [...new Set(list.map((u) => (u || '').trim()).filter((u) => /^https?:\/\//i.test(u)))];
    const say = (t) => { linkCheckMessage = t; changed(); };
    if (!urls.length) { toast('There are no web addresses to check.'); return; }
    if (!accessKey && !await askForKey()) return;
    try {
        say('Connecting to GitHub...');
        if (await fileText('check-links.mjs') === null) throw new Error('Please upload the file check-links.mjs to GitHub first.');
        if (await fileText('.github/workflows/check-links.yml') === null) {
            const branch = (await github('')).default_branch;
            const open = make('a', { href: 'https://github.com/' + REPO + '/new/' + branch + '?filename=' + encodeURIComponent('.github/workflows/check-links.yml') + '&value=' + encodeURIComponent(CHECK_JOB), target: '_blank', rel: 'noopener', textContent: 'Open GitHub' });
            await ask('Turn on the link checker (one time only)', ['GitHub needs one small file before it can check links for you.', make('ol', {}, make('li', {}, open, '. The file is already filled in.'), make('li', { textContent: 'Press the green “Commit changes” button, and again in the small window.' }), make('li', { textContent: 'Come back here and press “Check links” again.' }))], [['Close', null, true]]);
            return;
        }
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        let old = null;
        try { old = (await github('/contents/link-request.json')).sha; } catch (e) { if (e.status !== 404) throw e; }
        const body = (await readUrl(new Blob([JSON.stringify({ id, urls }, null, 1)]))).split(',')[1];
        await github('/contents/link-request.json', { method: 'PUT', body: JSON.stringify({ message: 'Check links', content: body, ...(old ? { sha: old } : {}) }) });
        const start = Date.now(), limit = 8 * 60000 + urls.length * 1500;
        while (Date.now() - start < limit) {
            const seconds = Math.round((Date.now() - start) / 1000);
            say('GitHub is checking ' + urls.length + (urls.length === 1 ? ' link' : ' links') + '. This usually takes a few minutes (' + seconds + ' seconds so far).');
            await new Promise((r) => setTimeout(r, window.LINK_POLL || 6000));
            const answer = await fileText('link-status.json').then((t) => t && JSON.parse(t)).catch(() => null);
            if (answer && answer.id === id) { linkStatus = answer; toast('All links are checked.'); return; }
        }
        toast('GitHub has not finished yet. Please open this list again later.');
    } catch (e) {
        if (e.status === 401 || e.status === 403) { accessKey = ''; sessionStorage.removeItem('unomKey'); }
        toast(e.message || 'The links could not be checked. Please try again.');
    } finally { linkCheckMessage = ''; changed(); }
}

/* ---------- Publishing to GitHub ---------- */
const published = new Set();
let accessKey = sessionStorage.getItem('unomKey') || '';
async function github(path, options) {
    let res;
    try {
        res = await fetch('https://api.github.com/repos/' + REPO + path, { cache: 'no-store', ...options, headers: { Accept: (options && options.accept) || 'application/vnd.github+json', Authorization: 'Bearer ' + accessKey } });
    } catch (e) { throw new Error('Could not reach GitHub. Check your internet connection and try again.'); }
    if (res.ok) return options && options.raw ? res.text() : res.json();
    const error = new Error(res.status === 401 ? 'GitHub did not accept the key. It may be wrong or expired.'
        : res.status === 403 || res.status === 404 ? 'This key cannot change ' + REPO + '. Give it “Contents: Read and write” for that repository.'
        : res.status === 409 || res.status === 422 ? 'The website changed while publishing. Please try again.'
        : 'GitHub reported a problem (' + res.status + '). Please try again.');
    error.status = res.status;
    error.badKey = [401, 403, 404].includes(res.status);
    throw error;
}
async function askForKey(problem) {
    const input = make('input', { type: 'password', autocomplete: 'off', id: 'keyInput' });
    const steps = make('ol', {},
        make('li', {}, 'Open ', make('a', { href: 'https://github.com/settings/personal-access-tokens/new', target: '_blank', rel: 'noopener', textContent: 'GitHub: new fine-grained token' }), ' and log in.'),
        make('li', { textContent: 'Give it a name and an expiry date.' }),
        make('li', { textContent: 'Repository access: “Only select repositories”, then ' + REPO.split('/')[1] + '.' }),
        make('li', { textContent: 'Permissions: add Contents, and set it to “Read and write”.' }),
        make('li', { textContent: 'Generate the token, copy it and paste it here. Keep a copy somewhere private.' }));
    const answer = await ask('Enter your GitHub key', [problem || 'GitHub needs a key to let this portal change your website. You create it once.', steps, make('label', { htmlFor: 'keyInput', textContent: 'GitHub key' }), input,
        make('p', { className: 'help', textContent: 'The key is used only in this browser tab and is forgotten when you log out or close it.' })], [['Cancel', null], ['Continue', true, true]]);
    if (!answer || !input.value.trim()) return false;
    accessKey = input.value.trim();
    sessionStorage.setItem('unomKey', accessKey);
    return true;
}
async function publish() {
    if (!accessKey && !await askForKey()) return;
    const button = $('publish');
    button.disabled = true;
    const say = (t) => { $('status').textContent = t; };
    try {
        say('Publishing...');
        const branch = (await github('')).default_branch;
        const parent = (await github('/git/ref/heads/' + branch)).object.sha;
        const tree = (await github('/git/commits/' + parent)).tree.sha;
        let live = 0;
        try {
            const file = await github('/contents/content.json?ref=' + parent);
            live = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content.replace(/\s/g, '')), (c) => c.charCodeAt(0)))).updatedAt || 0;
        } catch (e) { if (!e.badKey) throw e; }
        if (live !== base && live !== content.updatedAt && !await ask('The website was changed somewhere else', 'Someone published from another computer after you started. If you continue, your version replaces theirs.', [['Cancel', null], ['Replace with mine', true, true]])) return;
        const files = [{ path: 'content.json', mode: '100644', type: 'blob', content: JSON.stringify(content, (k, v) => k === 'journals' ? undefined : v, 2) }];
        const journalsNow = JSON.stringify(content.journals, null, 1);
        if (journalsNow !== journalsLive) files.push({ path: 'journals.json', mode: '100644', type: 'blob', content: journalsNow });
        if (catalogNow) {
            say('Uploading the book list...');
            const blob = await github('/git/blobs', { method: 'POST', body: JSON.stringify({ content: catalogNow, encoding: 'utf-8' }) });
            files.push({ path: 'catalog.json', mode: '100644', type: 'blob', sha: blob.sha });
        }
        for (const [i, path] of waiting.entries()) {
            say('Uploading photo ' + (i + 1) + ' of ' + waiting.length + '...');
            const blob = await github('/git/blobs', { method: 'POST', body: JSON.stringify({ content: photos[path].split(',')[1], encoding: 'base64' }) });
            files.push({ path, mode: '100644', type: 'blob', sha: blob.sha });
        }
        say('Finishing...');
        const newTree = await github('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: tree, tree: files }) });
        const commit = await github('/git/commits', { method: 'POST', body: JSON.stringify({ message: 'Update website content from admin portal', tree: newTree.sha, parents: [parent] }) });
        await github('/git/refs/heads/' + branch, { method: 'PATCH', body: JSON.stringify({ sha: commit.sha }) });
        waiting.forEach((p) => published.add(p));
        catalogNow = null;
        waiting = [];
        dirty = false;
        base = content.updatedAt;
        journalsLive = journalsNow;
        await saveDraft().catch(() => {});
        toast('Published. Visitors will see the changes in about 1 to 2 minutes.');
    } catch (e) {
        if (e.badKey) {
            accessKey = '';
            sessionStorage.removeItem('unomKey');
            if (await askForKey(e.message)) { setTimeout(publish); }
        } else toast(e.message || 'Publishing did not work. Please try again.');
    } finally { showStatus(); }
}

/* ---------- Start ---------- */
$('publish').onclick = publish;
$('logout').onclick = () => { sessionStorage.removeItem('unomAdmin'); sessionStorage.removeItem('unomKey'); location.replace('login.html'); };
$('discard').onclick = async () => {
    if (!await ask('Discard your draft?', 'All changes that are not published will be lost.', [['Keep draft', null], ['Discard draft', true, true]])) return;
    await store('readwrite', (s) => s.delete('current'));
    location.reload();
};
const SHARED = ['topbar', 'header', 'footer'];
/* Show or hide a part of the home page. Its content stays saved while it is hidden. */
const switches = [];
function showSwitch(s) {
    const b = make('button', { type: 'button', className: 'switch' }), key = s.hideKey || 'hidden';
    const draw = () => {
        const on = !(content && content[s.id][key]);
        b.replaceChildren(make('span', { className: 'knob' }), on ? 'Shown' : 'Hidden');
        b.setAttribute('role', 'switch');
        b.setAttribute('aria-checked', String(on));
        b.setAttribute('aria-label', 'Show ' + s.name + ' on the website');
        b.title = on ? 'Click to hide ' + s.name : 'Click to show ' + s.name;
    };
    b.onclick = async () => {
        if (!content) return;
        if (content[s.id][key]) delete content[s.id][key]; else content[s.id][key] = true;
        draw();
        await keepChange(s.name + (content[s.id][key] ? ' is hidden.' : ' is shown.') + ' Choose “Publish to website” when you are ready.');
        if (s.id === 'topbar') { preview.contentWindow.scrollTo(0, 0); return; }
        show(null, () => { const area = preview.contentDocument.querySelector('.search-card'); if (area) area.scrollIntoView({ block: 'center' }); });
    };
    switches.push(draw);
    draw();
    return b;
}
/* Theme of the whole website. Visitors see it after publishing. */
const THEMES = [['classic', 'Original', ['#0f172a', '#f8fafc', '#0b3c5d']], ['blue', 'University Blue', ['#0b3c5d', '#deeaf3', '#d97706']]];
const themeNow = () => (THEMES.some(([id]) => id === content.theme) ? content.theme : 'classic');
function listThemes() {
    $('themes').replaceChildren(...THEMES.map(([id, name, colours]) => {
        const on = !!content && id === themeNow();
        const b = make('button', { type: 'button', className: on ? 'on' : '' }, make('span', { className: 'colours' }, ...colours.map((c) => { const i = make('i'); i.style.background = c; return i; })), make('span', { className: 'name', textContent: name }), on ? make('span', { className: 'used', textContent: 'In use' }) : null);
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-checked', String(on));
        b.onclick = async () => {
            if (!content || id === themeNow()) return;
            content.theme = id;
            listThemes();
            $('themes').querySelector('.on').focus();
            await keepChange(name + ' is in the preview. Choose “Publish to website” to show it to visitors.');
            show(null, () => preview.contentWindow.scrollTo(0, 0));
        };
        return make('li', {}, b);
    }));
}
$('sections').append(...SECTIONS.map((s) => make('li', {}, make('button', { type: 'button', textContent: s.name, onclick: () => {
    if (!content) return;
    show(SHARED.includes(s.id) ? current : null, () => {
        const node = preview.contentDocument.querySelectorAll(s.at[0])[s.at[1] || 0];
        if (node && node.classList.contains('is-off')) preview.contentDocument.getElementById(node.getAttribute('aria-labelledby')).click();
        if (node) node.scrollIntoView({ block: 'center' });
        openEditor(s);
    });
} }), s.canHide ? showSwitch(s) : null)));
$('addPage').disabled = true;
$('addPage').onclick = async () => {
    const name = make('input', { id: 'pageName' });
    const ok = await ask('Add new page', [make('label', { htmlFor: 'pageName', textContent: 'Page name' }), name, make('p', { className: 'help', textContent: 'The page gets the same top bar, logo, menu and footer. Link to it from the menu or any web address with the “Page” button.' })], [['Cancel', null], ['Add page', true, true]]);
    if (!ok) return;
    if (!name.value.trim()) { toast('Please type a page name.'); return; }
    const page = makePage(content.pages, name.value);
    await keepChange('Page added to your draft.');
    show(page.slug, () => openPage(page.slug));
};

(async function start() {
    if (!sessionStorage.getItem('unomAdmin')) return;
    try {
        const res = await fetch('content.json?t=' + Date.now(), { cache: 'no-store' });
        if (!res.ok) throw new Error();
        const live = await res.json();
        const extra = async (name) => { try { const r = await fetch(name + '?t=' + Date.now(), { cache: 'no-store' }); return r.ok ? await r.json() : null; } catch (e) { return null; } };
        const [journals, checked] = await Promise.all([extra('journals.json'), extra('link-status.json')]);
        live.journals = journals && Array.isArray(journals.items) ? { items: journals.items } : { items: [] };
        journalsLive = journals ? JSON.stringify(live.journals, null, 1) : '';
        if (checked && checked.results) linkStatus = checked;
        const draft = await store('readonly', (s) => s.get('current')).catch(() => null);
        let keep = !!draft && (draft.dirty || draft.base > live.updatedAt);
        if (keep && draft.dirty && live.updatedAt > draft.base) {
            keep = !!await ask('You have an older draft', 'The website was published from another computer after you made this draft.', [['Use the website version', null], ['Keep my draft', true, true]]);
        }
        if (keep) {
            ({ content, photos, waiting, dirty, base } = draft);
            catalogNow = draft.catalogNow || null;
            Object.keys(photos).forEach((p) => { if (!waiting.includes(p)) published.add(p); });
        } else { content = live; base = live.updatedAt; }
        if (!content.journals) content.journals = live.journals;
        upgradeContent(content);
        switches.forEach((draw) => draw());
        listThemes();
        preview.addEventListener('load', setUpPreview);
        current = undefined;
        show(null);
        $('addPage').disabled = false;
        showStatus();
    } catch (e) {
        $('status').textContent = 'The content could not load. Check that content.json is uploaded, then refresh this page.';
    }
})();
