// Capability probe for a Claude Code cloud scheduled task.
// It reads public pages only. It never submits a form, never uploads a file and never signs in.
// Usage: node probe.mjs start | net [tag] | browser | tick | note "<text>" | all
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';

const OUT = 'results/probe.json';
const LOCAL = process.env.PROBE_LOCAL === '1';
fs.mkdirSync('results', { recursive: true });
const load = () => { try { return JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch { return { runs: [] }; } };
const save = (d) => fs.writeFileSync(OUT, JSON.stringify(d, null, 2) + '\n');
const now = () => new Date().toISOString();
const sh = (c) => {
  try { return execSync(c, { encoding: 'utf8', timeout: 30000, stdio: ['ignore', 'pipe', 'pipe'] }).trim(); }
  catch (e) { return `ERR ${String(e.stderr || e.message).trim().slice(0, 300)}`; }
};
const current = (d) => d.runs[d.runs.length - 1];
const withRun = (fn) => { const d = load(); if (!d.runs.length) d.runs.push({ startedAt: now(), note: 'no start step' }); fn(current(d)); save(d); };

const MARKERS = [path.join(os.homedir(), '.probe-marker'), '/tmp/probe-marker', path.resolve('.probe-local-marker')];

function start() {
  const d = load();
  const run = {
    startedAt: now(),
    local: LOCAL,
    node: process.version,
    platform: `${os.platform()} ${os.release()}`,
    cpus: os.cpus().length,
    memGb: Math.round(os.totalmem() / 1e9),
    cwd: process.cwd(),
    home: os.homedir(),
    chromePath: process.env.CHROME_PATH || null,
    chromeVersion: process.env.CHROME_PATH ? sh(`"${process.env.CHROME_PATH}" --version`) : null,
    proxyEnv: Object.fromEntries(['HTTPS_PROXY', 'HTTP_PROXY', 'https_proxy', 'http_proxy', 'NO_PROXY', 'NODE_EXTRA_CA_CERTS', 'NODE_USE_ENV_PROXY']
      .filter((k) => process.env[k]).map((k) => [k, k.toLowerCase().includes('proxy') && k !== 'NO_PROXY' ? process.env[k].replace(/\/\/[^@/]*@/, '//***@') : process.env[k]])),
    // State test: markers left by an earlier run, outside and inside the repo.
    markersFound: Object.fromEntries(MARKERS.map((m) => [m, fs.existsSync(m) ? fs.readFileSync(m, 'utf8').trim() : null])),
    gitBranch: sh('git rev-parse --abbrev-ref HEAD'),
    remoteBranches: sh('git ls-remote --heads origin').split('\n').map((l) => l.split('refs/heads/')[1]).filter(Boolean),
    ticks: [],
    notes: [],
  };
  for (const m of MARKERS) { try { fs.writeFileSync(m, `${run.startedAt}\n`); } catch (e) { run.notes.push(`marker ${m}: ${e.message}`); } }
  d.runs.push(run);
  save(d);
  console.log(JSON.stringify(run, null, 2));
}

const URLS = [
  ['greenhouse_api', 'https://boards-api.greenhouse.io/v1/boards/anthropic/jobs'],
  ['greenhouse_page', 'https://job-boards.greenhouse.io/anthropic'],
  ['lever_api', 'https://api.lever.co/v0/postings/palantir?mode=json&limit=1'],
  ['ashby_api', 'https://api.ashbyhq.com/posting-api/job-board/openai'],
  ['hn_algolia', 'https://hn.algolia.com/api/v1/search?query=hiring&tags=story&hitsPerPage=1'],
  ['tenjin_home', 'https://tenjin.sh/'],
  ['tenjin_install_script', 'https://tenjin.sh/install.sh'],
  ['npm_registry', 'https://registry.npmjs.org/playwright-core'],
  ['github', 'https://api.github.com/'],
  ['luma', 'https://luma.com/'],
];
const WSS = ['wss://ws.postman-echo.com/raw', 'wss://echo.websocket.org'];

async function fetchOne(url) {
  const t = Date.now();
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'cloud-task-probe/1.0' } });
    return { status: r.status, ms: Date.now() - t };
  } catch (e) { return { error: String(e.cause?.code || e.cause?.message || e.message).slice(0, 160), ms: Date.now() - t }; }
}
function wssOne(url) {
  return new Promise((resolve) => {
    const t = Date.now();
    if (typeof WebSocket === 'undefined') return resolve({ error: 'no global WebSocket in this Node' });
    let done = false;
    const end = (v) => { if (!done) { done = true; resolve({ ...v, ms: Date.now() - t }); } };
    try {
      const ws = new WebSocket(url);
      const timer = setTimeout(() => { try { ws.close(); } catch {} end({ error: 'timeout 15s' }); }, 15000);
      ws.addEventListener('open', () => ws.send('probe-ping'));
      ws.addEventListener('message', (m) => { clearTimeout(timer); ws.close(); end({ echoed: String(m.data).slice(0, 40) }); });
      ws.addEventListener('error', (e) => { clearTimeout(timer); end({ error: String(e.message || e.error?.message || 'error').slice(0, 160) }); });
    } catch (e) { end({ error: String(e.message).slice(0, 160) }); }
  });
}

async function net(tag = 'node_fetch') {
  const res = { tag, at: now(), fetch: {}, curl: {}, wss: {} };
  for (const [k, u] of URLS) {
    res.fetch[k] = await fetchOne(u);
    res.curl[k] = sh(`curl -sS -o /dev/null -m 15 -w "%{http_code}" "${u}"`);
  }
  for (const u of WSS) res.wss[u] = await wssOne(u);
  if (!LOCAL) res.publicIp = sh('curl -sS -m 10 https://api.ipify.org');
  withRun((run) => { (run.net ||= []).push(res); });
  console.log(JSON.stringify(res, null, 2));
}

const CAPTCHA = /hcaptcha|recaptcha|challenges\.cloudflare|turnstile|arkoselabs|funcaptcha|captcha/i;
const WALL = /just a moment|access denied|attention required|verify you are human|are you a robot|unusual traffic|request blocked/i;

async function firstJobs() {
  const out = {};
  try {
    const g = await (await fetch('https://boards-api.greenhouse.io/v1/boards/anthropic/jobs', { signal: AbortSignal.timeout(15000) })).json();
    if (g.jobs?.[0]) out.greenhouse = g.jobs[0].absolute_url;
  } catch (e) { out.greenhouse_error = e.message; }
  for (const co of ['palantir', 'spotify', 'plaid']) {
    try {
      const l = await (await fetch(`https://api.lever.co/v0/postings/${co}?mode=json&limit=1`, { signal: AbortSignal.timeout(15000) })).json();
      if (Array.isArray(l) && l[0]?.hostedUrl) { out.lever = `${l[0].hostedUrl}/apply`; break; }
    } catch (e) { out.lever_error = e.message; }
  }
  for (const co of ['openai', 'ramp', 'notion']) {
    try {
      const a = await (await fetch(`https://api.ashbyhq.com/posting-api/job-board/${co}`, { signal: AbortSignal.timeout(15000) })).json();
      if (a.jobs?.[0]?.jobUrl) { out.ashby = `${a.jobs[0].jobUrl}/application`; break; }
    } catch (e) { out.ashby_error = e.message; }
  }
  return out;
}

async function browser() {
  const res = { at: now(), pages: {} };
  let chromium;
  try { ({ chromium } = await import('playwright-core')); } catch (e) {
    res.error = `playwright-core not installed: ${e.message.slice(0, 160)}`;
    withRun((run) => { run.browser = res; });
    console.log(JSON.stringify(res, null, 2));
    return;
  }
  const exe = process.env.CHROME_PATH || (os.platform() === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/google-chrome');
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy || null;
  const targets = await firstJobs();
  res.targets = Object.fromEntries(Object.entries(targets).map(([k, v]) => [k, String(v).slice(0, 200)]));
  for (const mode of proxy ? ['direct', 'proxy'] : ['direct']) {
    let b;
    const t0 = Date.now();
    try {
      b = await chromium.launch({ executablePath: exe, headless: true, ...(mode === 'proxy' ? { proxy: { server: proxy } } : {}) });
    } catch (e) { res.pages[`launch_${mode}`] = { error: e.message.slice(0, 300) }; continue; }
    res[`launchMs_${mode}`] = Date.now() - t0;
    const ctx = await b.newContext({ ignoreHTTPSErrors: mode === 'proxy' });
    for (const host of ['greenhouse', 'lever', 'ashby']) {
      const url = targets[host];
      if (!url) continue;
      const page = await ctx.newPage();
      const r = { url: url.slice(0, 200) };
      const t = Date.now();
      try {
        const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
        await page.waitForTimeout(6000);
        r.status = resp?.status() ?? null;
        r.title = (await page.title()).slice(0, 120);
        const text = (await page.evaluate(() => document.body?.innerText || '')).slice(0, 4000);
        r.botWall = WALL.test(r.title) || WALL.test(text.slice(0, 600));
        r.captchaFrames = page.frames().map((f) => f.url()).filter((u) => CAPTCHA.test(u)).map((u) => u.slice(0, 90));
        r.captchaScripts = (await page.evaluate(() => [...document.scripts].map((s) => s.src).filter(Boolean))).filter((u) => CAPTCHA.test(u)).map((u) => u.slice(0, 90));
        r.inputs = await page.evaluate(() => document.querySelectorAll('input, textarea, select').length);
        r.fileInputs = await page.evaluate(() => document.querySelectorAll('input[type=file]').length);
        r.submitButtons = await page.evaluate(() => [...document.querySelectorAll('button, input[type=submit]')].filter((x) => /submit|apply/i.test(x.innerText || x.value || '')).length);
        if (!LOCAL) await page.screenshot({ path: `results/${host}-${mode}.png` });
      } catch (e) { r.error = e.message.slice(0, 240); }
      r.ms = Date.now() - t;
      res.pages[`${host}_${mode}`] = r;
      await page.close();
    }
    await b.close();
  }
  withRun((run) => { run.browser = res; });
  console.log(JSON.stringify(res, null, 2));
}

function tick() {
  withRun((run) => {
    const at = now();
    run.ticks.push({ n: run.ticks.length + 1, at, minutesSinceStart: Math.round((Date.parse(at) - Date.parse(run.startedAt)) / 600) / 100 });
    console.log(JSON.stringify(run.ticks[run.ticks.length - 1]));
  });
}
function note(text) { withRun((run) => { run.notes.push({ at: now(), text: String(text || '').slice(0, 500) }); }); console.log('noted'); }

// Short lines (under about 350 characters each), because the run log cuts long tool output.
function summary(what, which) {
  const r = current(load());
  const cut = (s) => String(s).slice(0, 340);
  if (what === 'env') {
    const m = Object.entries(r.markersFound || {}).map(([k, v]) => `${path.basename(k)}=${v ? `found(${v})` : 'none'}`).join(' ');
    return console.log(cut(`node ${r.node} cpus ${r.cpus} mem ${r.memGb}GB chrome ${r.chromeVersion} proxy ${Object.keys(r.proxyEnv || {}).join(',')} markers ${m}`));
  }
  const n = (r.net || [])[Number(which || 0)];
  if (what === 'fetch') return console.log(n ? cut(`${n.tag}: ` + Object.entries(n.fetch).map(([k, v]) => `${k}=${v.status ?? v.error}`).join(' ')) : 'no net entry');
  if (what === 'curl') return console.log(n ? cut('curl: ' + Object.entries(n.curl).map(([k, v]) => `${k}=${v}`).join(' ')) : 'no net entry');
  if (what === 'wss') return console.log(n ? cut('wss: ' + Object.entries(n.wss).map(([k, v]) => `${k.replace('wss://', '')}=${v.echoed ? 'ok' : v.error}`).join(' ') + ` ip=${n.publicIp || '-'}`) : 'no net entry');
  if (what === 'browser') {
    const b = r.browser || {};
    if (b.error) return console.log(cut(`browser error: ${b.error}`));
    const rows = Object.entries(b.pages || {}).filter(([k]) => k.endsWith(`_${which || 'direct'}`));
    return console.log(cut(`${which || 'direct'} launchMs=${b[`launchMs_${which || 'direct'}`] ?? '-'} ` + rows.map(([k, v]) => `${k.split('_')[0]} st=${v.status ?? '-'} wall=${v.botWall ? 'Y' : 'n'} cap=${(v.captchaFrames || []).length}/${(v.captchaScripts || []).length} in=${v.inputs ?? '-'} ms=${v.ms}${v.error ? ` err=${v.error.slice(0, 70)}` : ''}`).join(' | ')));
  }
  if (what === 'ticks') return console.log(cut('ticks: ' + (r.ticks || []).map((t) => `${t.n}@${t.minutesSinceStart}m`).join(' ')));
  console.log('summary env|fetch <i>|curl <i>|wss <i>|browser direct|proxy|ticks');
}

const [mode, arg, arg2] = process.argv.slice(2);
if (mode === 'summary') { summary(arg, arg2); process.exit(0); }
if (mode === 'start') start();
else if (mode === 'net') await net(arg);
else if (mode === 'browser') await browser();
else if (mode === 'tick') tick();
else if (mode === 'note') note(arg);
else if (mode === 'all') { start(); await net(); if (load().runs.at(-1).proxyEnv?.HTTPS_PROXY || process.env.https_proxy) { process.env.NODE_USE_ENV_PROXY = '1'; console.log(sh('NODE_USE_ENV_PROXY=1 node probe.mjs net node_fetch_env_proxy')); } await browser(); }
else { console.error('usage: node probe.mjs start|net [tag]|browser|tick|note "<text>"|all'); process.exit(2); }
