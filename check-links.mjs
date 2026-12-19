/* Checks every web address in the ONOS Journals list. GitHub runs this file when
   "Check links" is pressed in the Admin Portal, and once every month by itself.
   It writes the answers to link-status.json. */
import { readFile, writeFile } from 'node:fs/promises';

const WAIT = Number(process.env.LINK_WAIT) || 25000, AT_ONCE = 24, SAME_SITE = 2;
const readJson = async (file) => { try { return JSON.parse(await readFile(file, 'utf8')); } catch { return null; } };
const isWeb = (u) => /^https?:\/\//i.test(u);

const request = process.env.GITHUB_EVENT_NAME === 'push' ? await readJson('link-request.json') : null;
const list = request ? request.urls : ((await readJson('journals.json'))?.items || []).map((j) => j.link);
const urls = [...new Set((list || []).map((u) => String(u || '').trim()).filter(isWeb))];

const HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
    Accept: 'text/html,application/xhtml+xml,*/*;q=0.8', 'Accept-Language': 'en-IN,en;q=0.9',
};
async function firstPart(res, limit = 200000) {
    const parts = []; let size = 0;
    try { for await (const chunk of res.body || []) { parts.push(chunk); size += chunk.length; if (size > limit) break; } } catch { /* what has arrived is enough */ }
    return Buffer.concat(parts).toString('utf8');
}
const good = (note = '') => ({ s: 'ok', note }), bad = (note) => ({ s: 'bad', note });

async function look(url) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), WAIT);
    try {
        const res = await fetch(url, { headers: HEADERS, redirect: 'follow', signal: stop.signal }), code = res.status;
        const page = /html|^$/.test(res.headers.get('content-type') || '') ? await firstPart(res) : '';
        const title = (/<title[^>]*>([\s\S]*?)<\/title>/i.exec(page)?.[1] || '').replace(/\s+/g, ' ').trim();
        const top = title + ' ' + (/<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(page)?.[1] || '').replace(/<[^>]+>/g, ' ');
        const guarded = res.headers.get('cf-mitigated') || /just a moment|attention required|are you a robot|access denied|security check|captcha/i.test(top);
        if (code === 404 || code === 410) return bad('Page not found (' + code + ')');
        if (guarded || [401, 403, 405, 406, 418, 429, 451].includes(code)) return good('The website answers, but it does not let robots look inside. Press Open to see the page.');
        if (/maintenance|temporarily unavailable|be right back|service unavailable/i.test(top)) return bad('Maintenance page');
        if (code >= 500) return bad('Server problem (' + code + ')');
        if (code >= 400) return bad('Error ' + code);
        if (/domain (name )?(is |may be )?for sale|buy this domain|parked (free|domain)|sedoparking/i.test(page)) return bad('The domain is for sale');
        if (/\b404\b|(page|journal) (was |is |could )?not (be )?found|page (does not|doesn.t) exist/i.test(top)) return bad('Page not found');
        const from = new URL(url).hostname.replace(/^www\./, ''), to = new URL(res.url).hostname.replace(/^www\./, '');
        return good(from === to ? '' : 'Now opens ' + to);
    } catch (e) {
        const why = String(e.cause?.code || e.cause?.message || e.name || e);
        if (/redirect/i.test(why)) return good('The website answers, but it does not let robots look inside. Press Open to see the page.');
        if (/ENOTFOUND|EAI_AGAIN/.test(why)) return bad('The domain was not found');
        if (/CERT|SSL|TLS|ALTNAME/i.test(why)) return bad('Security certificate problem');
        if (/Abort|TIMEDOUT|TIMEOUT/i.test(why)) return bad('No answer from the server');
        return bad('Could not connect');
    } finally { clearTimeout(timer); }
}
/* A problem is checked a second time, so a short break is not reported. */
async function check(url) {
    const first = await look(url);
    if (first.s !== 'bad' || /404|410/.test(first.note)) return first;
    await new Promise((r) => setTimeout(r, Math.min(5000, WAIT)));
    return look(url);
}

const results = {}, waiting = urls.map((url) => { let site = ''; try { site = new URL(url).hostname; } catch { /* reported below */ } return { url, site }; }), busy = {};
async function worker() {
    while (waiting.length) {
        const i = waiting.findIndex((w) => (busy[w.site] || 0) < SAME_SITE);
        if (i < 0) { await new Promise((r) => setTimeout(r, 100)); continue; }
        const { url, site } = waiting.splice(i, 1)[0];
        busy[site] = (busy[site] || 0) + 1;
        results[url] = site ? await check(url) : bad('The address is not written correctly');
        busy[site]--;
    }
}
await Promise.all(Array.from({ length: AT_ONCE }, worker));
await writeFile('link-status.json', JSON.stringify({ id: request?.id || '', checkedAt: new Date().toISOString(), results }, null, 1) + '\n');
console.log(urls.length + ' addresses checked.');
process.exit(0);
