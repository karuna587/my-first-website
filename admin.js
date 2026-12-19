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
const linkRows = (key, label) => ({ key, label, type: 'sheet', columns: [text('label', 'Name', { wide: 1 }), text('url', 'Web address', { wide: 1 })] });
const infoSheet = (file) => ({ key: 'items', label: 'List', type: 'sheet', file, help: 'One row for each notice. The order here is the order on the website.', columns: [
    { key: 'date', label: 'Date', type: 'date' }, text('title', 'Title', { wide: 1 }), { key: 'description', label: 'Details', type: 'long' }, text('link', 'Link (optional)', { wide: 1 })] });
const pageFields = [heading, text('tagline', 'Small heading'), { key: 'text', label: 'Text', type: 'long', help: 'Press Enter to start a new paragraph.' }, { key: 'image', label: 'Photo', type: 'image' }];
const ICONS = { 'fa-book': 'Book', 'fa-tablet-screen-button': 'Tablet', 'fa-book-open-reader': 'Reader', 'fa-book-bookmark': 'Bound book', 'fa-graduation-cap': 'Graduation cap', 'fa-file-lines': 'Document', 'fa-newspaper': 'Newspaper', 'fa-database': 'Database', 'fa-compact-disc': 'CD / DVD', 'fa-map': 'Map', 'fa-scroll': 'Manuscript', 'fa-users': 'People' };

const SECTIONS = [
    { id: 'topbar', name: 'Top bar', at: ['.top-bar'], fields: [text('hoursLabel', 'Label'), text('hours', 'Opening hours'), linkRows('links', 'Links on the right side')] },
    { id: 'header', name: 'Logo and menu', at: ['.main-header'], fields: [{ key: 'logo', label: 'Logo', type: 'image' }, text('title', 'Title'), text('subtitle', 'Subtitle'), linkRows('menu', 'Menu')] },
    { id: 'hero', name: 'Main photo', at: ['.hero-section'], fields: [{ key: 'image', label: 'Photo', type: 'image', max: 1920 }] },
    { id: 'search', name: 'Search box', at: ['.search-card'], fields: [{ key: 'tabs', label: 'Search tabs', type: 'sheet', fixed: true, help: 'Separate the filters with commas.', columns: [text('tab', 'Tab name'), text('placeholder', 'Text inside the box', { wide: 1 }), { key: 'options', label: 'Filters', type: 'long' }] }] },
    { id: 'events', name: 'Upcoming Events', at: ['.info-card-box', 0], fields: [heading, infoSheet('Upcoming Events'), text('emptyText', 'Message when there are no events')] },
    { id: 'news', name: 'News & Announcements', at: ['.info-card-box', 1], fields: [heading, infoSheet('News and Announcements'), text('emptyText', 'Message when there is no news')] },
    { id: 'arrivals', name: 'New Arrival', at: ['.arrivals-section'], fields: [heading, { key: 'items', label: 'Books', type: 'sheet', file: 'New Arrival', help: 'If you leave the cover empty, the website looks for it online using the ISBN.', columns: [text('title', 'Title', { wide: 1 }), text('author', 'Author', { wide: 1 }), text('callNum', 'Call Num'), text('isbn', 'ISBN'), { key: 'image', label: 'Cover photo', type: 'image' }] }] },
    { id: 'research', name: 'Research Publications', at: ['.research-metrics-bg'], fields: [heading, text('subtitle', 'Subtitle'),
        ...[['scopus', 'Scopus'], ['wos', 'Web of Science']].flatMap(([k, n]) => [['Publications', 'total publications'], ['Citations', 'total citations'], ['HIndex', 'h-index']].map(([s, l]) => text(k + s, n + ': ' + l, { number: 1 })))] },
    { id: 'papers', name: 'Faculty Research Publications', at: ['.duo-half', 0], fields: [heading, { key: 'items', label: 'Publications', type: 'sheet', file: 'Faculty Research Publications', help: 'The title shows when the mouse is over a card. If you add a link, the card opens it.', columns: [text('title', 'Paper title', { wide: 1 }), text('citations', 'Citation'), text('year', 'Year'), text('link', 'Link / DOI address', { wide: 1 }), { key: 'image', label: 'Photo', type: 'image' }] }] },
    { id: 'unomBooks', name: 'Book Authored by UNOM', at: ['.duo-half', 1], fields: [heading, { key: 'items', label: 'Books', type: 'sheet', file: 'Book Authored by UNOM', help: 'The title shows when the mouse is over a card. If you add a link, the card opens it.', columns: [text('title', 'Book title', { wide: 1 }), text('accNo', 'Acc No.'), text('callNo', 'Call No.'), text('link', 'Link (optional)', { wide: 1 }), { key: 'image', label: 'Cover photo', type: 'image' }] }] },
    { id: 'resources', name: 'Library Resources', at: ['.library-resources-bg'], fields: [heading, { key: 'items', label: 'Resources', type: 'sheet', columns: [{ key: 'icon', label: 'Icon', type: 'icon' }, text('count', 'Number'), text('label', 'Name', { wide: 1 })] }] },
    { id: 'publishers', name: 'Subscribed Publisher Resources', at: ['.publisher-section'], fields: [heading, { key: 'items', label: 'Publisher photos', type: 'photos' }] },
    { id: 'ranganathan', name: 'Dr. S.R. Ranganathan', at: ['.srr-feature-section'], fields: pageFields },
    { id: 'about', name: 'About University Library', at: ['.heritage-feature-section'], fields: pageFields },
    { id: 'testimonials', name: 'Testimonials', at: ['.pre-footer-section'], fields: [heading, { key: 'items', label: 'Testimonials', type: 'sheet', file: 'Testimonials', columns: [text('name', 'Name', { wide: 1 }), text('role', 'Designation', { wide: 1 }), { key: 'text', label: 'Testimonial', type: 'long' }] }] },
    { id: 'footer', name: 'Footer and contact', at: ['.site-footer'], fields: [text('title', 'Title'), text('subtitle', 'Subtitle'), linkRows('links', 'Quick Links'), { key: 'address', label: 'Address', type: 'long' }, text('phone', 'Phone'), text('email', 'Email'), text('mapUrl', 'Google map', { map: 1, help: 'In Google Maps choose Share, then Embed a map, and paste the code here.' })] },
];

/* ---------- State and draft (kept in this browser until published) ---------- */
let content = null;      // what the preview shows
let photos = {};         // path -> data URL of photos uploaded here
let waiting = [];        // photo paths not published yet
let dirty = false;
let base = 0;            // updatedAt of the published version this draft started from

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
const saveDraft = () => store('readwrite', (s) => s.put({ content, photos, waiting, dirty, base }, 'current'));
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
function refresh() { preview.contentWindow.SiteContent.apply(content, imageUrl); }
function setUpPreview() {
    const doc = preview.contentDocument;
    if (!preview.contentWindow.SiteContent) { toast('The preview could not load. Please refresh this page.'); return; }
    refresh();
    doc.head.append(make('style', { textContent: '.can-edit,.can-edit *{cursor:pointer!important}.can-edit.hot{outline:3px solid #f59e0b;outline-offset:-3px}iframe{pointer-events:none}#editChip{position:absolute;z-index:9999;background:#f59e0b;color:#1e1503;font:600 14px system-ui,sans-serif;padding:5px 11px;pointer-events:none}' }));
    const chip = make('div', { id: 'editChip', hidden: true });
    doc.body.append(chip);
    const places = SECTIONS.map((s) => [doc.querySelectorAll(s.at[0])[s.at[1] || 0], s]);
    places.forEach(([node]) => node.classList.add('can-edit'));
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
        e.preventDefault();
        e.stopPropagation();
        const hit = find(e.target);
        if (hit) openEditor(hit[1]);
    }, true);
    doc.addEventListener('submit', (e) => e.preventDefault(), true);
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
    sheet.columns = field.columns.map((c) => ({ header: c.label, key: c.key, width: c.type === 'long' ? 60 : c.wide ? 36 : 18 }));
    rows.forEach((r) => sheet.addRow(r));
    sheet.getRow(1).font = { bold: true };
    sheet.views = [{ state: 'frozen', ySplit: 1 }];
    sheet.eachRow((r) => { r.alignment = { wrapText: true, vertical: 'top' }; });
    field.columns.forEach((c, i) => { sheet.getColumn(i + 1).numFmt = '@'; });
    const url = URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    make('a', { href: url, download: (field.file || field.label) + '.xlsx' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
}
async function readExcel(file, field) {
    await loadExcel();
    const book = new ExcelJS.Workbook();
    try { await book.xlsx.load(await file.arrayBuffer()); } catch (e) { throw new Error('This file could not be read. Save it as an Excel Workbook (.xlsx) and try again.'); }
    const sheet = book.worksheets[0];
    const plain = (s) => String(s).toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]/g, '');
    const where = {};
    sheet.getRow(1).eachCell((cell, n) => {
        const name = plain(cellText(cell)), col = name && field.columns.find((c) => plain(c.label) === name);
        if (col) where[col.key] = n;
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

function sheetField(field, data) {
    const wrap = make('div', { className: 'sheet-wrap' });
    const rows = () => data[field.key];
    const blank = () => Object.fromEntries(field.columns.map((c) => [c.key, c.type === 'icon' ? 'fa-book' : '']));
    const focusCell = (r, c) => { const n = wrap.querySelector(`[data-r="${r}"][data-c="${c}"]`); if (n) n.focus(); };
    const addRow = () => { rows().push(blank()); draw(); focusCell(rows().length - 1, 0); };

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
                const col = field.columns[c + j];
                if (col && col.type !== 'image' && col.type !== 'icon') rows()[r + i][col.key] = col.type === 'date' ? toIsoDate(v) : v.trim();
            });
        });
        draw();
        focusCell(r, c);
    }
    function cell(row, r, col, c) {
        const td = make('td', { className: col.wide ? 'w' : '' });
        if (col.type === 'image') { td.append(make('div', { className: 'pic' }, ...photoCell(() => row[col.key], (v) => { row[col.key] = v; }))); return td; }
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
        input.oninput = () => { row[col.key] = input.value; };
        input.onpaste = (e) => paste(e, r, c);
        if (input.tagName === 'INPUT') input.onkeydown = (e) => {
            if (e.key === 'Enter') { e.preventDefault(); if (r + 1 === rows().length && !field.fixed) addRow(); focusCell(r + 1, c); }
            if (input.type === 'text' && e.key === 'ArrowDown') focusCell(r + 1, c);
            if (input.type === 'text' && e.key === 'ArrowUp') focusCell(r - 1, c);
        };
        td.append(input);
        return td;
    }
    function draw() {
        const top = wrap.scrollTop, left = wrap.scrollLeft;
        const head = make('tr', {}, make('th', { className: 'num' }), ...field.columns.map((c) => make('th', { textContent: c.label })), field.fixed ? null : make('th', { textContent: 'Row' }));
        const body = rows().map((row, r) => {
            const tr = make('tr', {}, make('td', { className: 'num', textContent: r + 1 }), ...field.columns.map((col, c) => cell(row, r, col, c)));
            if (!field.fixed) {
                const act = (label, name, disabled, run) => { const b = make('button', { type: 'button', textContent: label, disabled, onclick: () => { run(); draw(); } }); b.setAttribute('aria-label', name + ' row ' + (r + 1)); return b; };
                tr.append(make('td', { className: 'acts' },
                    act('↑', 'Move up', r === 0, () => rows().splice(r - 1, 0, rows().splice(r, 1)[0])), ' ',
                    act('↓', 'Move down', r === rows().length - 1, () => rows().splice(r + 1, 0, rows().splice(r, 1)[0])), ' ',
                    act('Delete', 'Delete', false, () => rows().splice(r, 1))));
            }
            return tr;
        });
        wrap.replaceChildren(make('table', { className: 'sheet' }, make('thead', {}, head), make('tbody', {}, ...body)));
        if (!rows().length) wrap.append(make('p', { className: 'empty', textContent: 'No rows yet. Choose “Add row” to begin.' }));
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
            const key = field.columns[0].key, pic = field.columns.find((c) => c.type === 'image');
            if (pic) fresh.forEach((f) => { const old = !f[pic.key] && f[key] && rows().find((o) => o[key] === f[key]); if (old) f[pic.key] = old[pic.key]; });
            data[field.key] = how === 'add' ? rows().concat(fresh) : fresh;
            draw();
            toast(fresh.length + ' rows added from Excel. Choose Save to keep them.');
        } catch (e) { toast(e.message); }
    }
    const tools = field.fixed ? null : make('div', { className: 'tools' },
        make('button', { type: 'button', textContent: 'Add row', onclick: addRow }),
        field.file ? make('button', { type: 'button', textContent: 'Upload Excel file', onclick: importExcel }) : null,
        field.file ? make('button', { type: 'button', textContent: 'Download as Excel', onclick: () => downloadExcel(field, rows()).catch((e) => toast(e.message)) }) : null);
    draw();
    return [tools, wrap];
}

function photosField(field, data) {
    const grid = make('div', { className: 'logos' });
    const rows = () => data[field.key];
    async function add(files) {
        const failed = [];
        for (const f of files) {
            try { const image = await addPhoto(f, 500); rows().push({ name: f.name.replace(/\.\w+$/, ''), image, link: '' }); } catch (e) { failed.push(e.message); }
        }
        draw();
        if (failed.length) toast(failed.join(' '));
        else if (files.length) toast(files.length + (files.length === 1 ? ' photo' : ' photos') + ' added at the end. Choose Save to keep.');
    }
    function draw() {
        grid.replaceChildren(...rows().map((p, i) => {
            const name = make('input', { value: p.name, placeholder: 'Publisher name', oninput: () => { p.name = name.value; } });
            const link = make('input', { value: p.link, placeholder: 'Link (optional)', oninput: () => { p.link = link.value; } });
            name.setAttribute('aria-label', 'Publisher name ' + (i + 1));
            link.setAttribute('aria-label', 'Publisher link ' + (i + 1));
            const move = (label, text, to) => { const b = make('button', { type: 'button', textContent: label, disabled: to < 0 || to >= rows().length, onclick: () => { rows().splice(to, 0, rows().splice(i, 1)[0]); draw(); } }); b.setAttribute('aria-label', text + ' ' + p.name); return b; };
            return make('div', { className: 'logo' }, make('img', { src: imageUrl(p.image), alt: '', loading: 'lazy' }), name, link,
                make('div', { className: 'tools' }, move('←', 'Move earlier', i - 1), move('→', 'Move later', i + 1), make('button', { type: 'button', textContent: 'Delete', onclick: () => { rows().splice(i, 1); draw(); } })));
        }));
    }
    const drop = make('div', { className: 'drop' }, make('button', { type: 'button', className: 'main', textContent: 'Upload photos', onclick: async () => add(await pickFiles('image/png,image/jpeg,image/webp,image/gif', true)) }), make('p', { className: 'help', textContent: 'You can choose many photos at once, or drag them here.' }));
    drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
    drop.ondragleave = () => drop.classList.remove('over');
    drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); add(Array.from(e.dataTransfer.files)); };
    draw();
    return [drop, grid];
}

function fieldView(field, data) {
    const id = 'f-' + field.key;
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
    else box.append(...(field.type === 'photos' ? photosField : sheetField)(field, data).filter(Boolean));
    return box;
}

/* Returns a message if something typed cannot be used. */
function check(section, data) {
    const badLink = (u) => u && !/^(https?:\/\/|www\.|mailto:|tel:|#|[\w./%-]+$)/i.test(u.trim());
    for (const f of section.fields) {
        if (f.number) {
            data[f.key] = String(data[f.key]).replace(/[,\s]/g, '');
            if (!/^\d+$/.test(data[f.key])) return f.label + ' must be a number.';
        }
        if (f.map) {
            const m = /src="([^"]+)"/.exec(data[f.key]);
            if (m) data[f.key] = m[1].replace(/&amp;/g, '&');
            if (!/^https:\/\/www\.google\.com\/maps\//.test(data[f.key])) return 'Please paste the Google Maps embed code.';
        }
        if (!Array.isArray(data[f.key])) continue;
        if (!f.fixed) data[f.key] = data[f.key].filter((r) => Object.entries(r).some(([k, v]) => k !== 'icon' && String(v).trim()));
        for (const [i, r] of data[f.key].entries()) if (badLink(r.link) || badLink(r.url)) return f.label + ', row ' + (i + 1) + ': the link should start with https://';
        if ((section.id === 'events' || section.id === 'news') && data[f.key].some((r) => !r.title.trim())) return 'Every row needs a title.';
    }
    return '';
}

function openEditor(section) {
    const box = $('editor');
    if (box.open || !content) return;
    const data = copy(content[section.id]), before = JSON.stringify(data);
    const changed = () => JSON.stringify(data) !== before;
    const close = async () => {
        if (changed() && !await ask('Close without saving?', 'Your changes in this section will be lost.', [['Keep editing', null], ['Close without saving', true, true]])) return;
        box.close();
    };
    const form = make('form', { noValidate: true },
        make('div', { className: 'ed-head' }, make('h2', { id: 'editorTitle', textContent: section.name }), make('button', { type: 'button', textContent: 'Close', onclick: close })),
        make('div', { className: 'ed-body' }, ...section.fields.map((f) => fieldView(f, data))),
        make('div', { className: 'ed-foot' }, make('button', { type: 'button', textContent: 'Cancel', onclick: close }), make('button', { className: 'main', textContent: 'Save' })));
    form.onsubmit = async (e) => {
        e.preventDefault();
        const problem = check(section, data);
        if (problem) { toast(problem); return; }
        if (changed()) {
            content[section.id] = data;
            content.updatedAt = Date.now();
            dirty = true;
            const used = JSON.stringify(content);
            waiting = Object.keys(photos).filter((p) => used.includes(p) && !published.has(p));
            refresh();
            showStatus();
            try { await saveDraft(); toast('Saved as a draft. Choose “Publish to website” when you are ready.'); } catch (err) { toast('Shown in the preview, but this browser could not store the draft. Publish before closing this page.'); }
        }
        box.close();
    };
    box.classList.toggle('wide', section.fields.some((f) => f.type === 'sheet' || f.type === 'photos'));
    box.oncancel = (e) => { e.preventDefault(); close(); };
    box.replaceChildren(form);
    box.showModal();
}

/* ---------- Publishing to GitHub ---------- */
const published = new Set();
let accessKey = sessionStorage.getItem('unomKey') || '';
async function github(path, options) {
    let res;
    try {
        res = await fetch('https://api.github.com/repos/' + REPO + path, { cache: 'no-store', ...options, headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + accessKey } });
    } catch (e) { throw new Error('Could not reach GitHub. Check your internet connection and try again.'); }
    if (res.ok) return res.json();
    const error = new Error(res.status === 401 ? 'GitHub did not accept the key. It may be wrong or expired.'
        : res.status === 403 || res.status === 404 ? 'This key cannot change ' + REPO + '. Give it “Contents: Read and write” for that repository.'
        : res.status === 409 || res.status === 422 ? 'The website changed while publishing. Please try again.'
        : 'GitHub reported a problem (' + res.status + '). Please try again.');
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
        const files = [{ path: 'content.json', mode: '100644', type: 'blob', content: JSON.stringify(content, null, 2) }];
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
        waiting = [];
        dirty = false;
        base = content.updatedAt;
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
$('sections').append(...SECTIONS.map((s) => make('li', {}, make('button', { type: 'button', textContent: s.name, onclick: () => {
    const node = preview.contentDocument.querySelectorAll(s.at[0])[s.at[1] || 0];
    if (node) node.scrollIntoView({ block: 'center' });
    openEditor(s);
} }))));

(async function start() {
    if (!sessionStorage.getItem('unomAdmin')) return;
    try {
        const res = await fetch('content.json?t=' + Date.now(), { cache: 'no-store' });
        if (!res.ok) throw new Error();
        const live = await res.json();
        const draft = await store('readonly', (s) => s.get('current')).catch(() => null);
        let keep = !!draft && (draft.dirty || draft.base > live.updatedAt);
        if (keep && draft.dirty && live.updatedAt > draft.base) {
            keep = !!await ask('You have an older draft', 'The website was published from another computer after you made this draft.', [['Use the website version', null], ['Keep my draft', true, true]]);
        }
        if (keep) {
            ({ content, photos, waiting, dirty, base } = draft);
            Object.keys(photos).forEach((p) => { if (!waiting.includes(p)) published.add(p); });
        } else { content = live; base = live.updatedAt; }
        preview.addEventListener('load', setUpPreview, { once: true });
        preview.src = 'index.html?edit=1';
        showStatus();
    } catch (e) {
        $('status').textContent = 'The content could not load. Check that content.json is uploaded, then refresh this page.';
    }
})();
