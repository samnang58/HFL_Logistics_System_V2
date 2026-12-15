import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import {spawn, execFileSync} from 'node:child_process';

const repo = process.cwd();
const browser = process.env.HFL_BROWSER_BIN;

assert.ok(browser && fs.existsSync(browser));
assert.ok(fs.existsSync(path.join(repo, 'src/components/ChinaSyncMonitor.jsx')));

const work = fs.mkdtempSync(
  path.join(os.tmpdir(), 'hfl-browser-smoke-')
);

const profile = path.join(work, 'browser-profile');

let server;
let child;
let socket;

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

async function waitFor(check, timeout = 15000) {
  const start = Date.now();

  while (Date.now() - start < timeout) {
    const value = await check();

    if (value) return value;

    await pause(200);
  }

  throw new Error('Browser verification deadline exceeded.');
}

function copyFrontend() {
  const files = [
    ...execFileSync('git', [
      'ls-files', '-z', '--',
      'src/', 'public/', 'tests/',
      'package.json', 'package-lock.json',
      'index.html', 'vite.config.*',
      'postcss.config.*', 'tailwind.config.*',
      'tsconfig*.json', 'jsconfig*.json',
    ], {encoding: 'utf8'}).split('\0').filter(Boolean),

    'src/components/ChinaSyncMonitor.jsx',
    'src/services/chinaSyncPolling.mjs',
    'src/services/chinaSyncSession.mjs',
  ];

  let copied = 0;

  for (const file of new Set(files)) {
    if (
      /(?:^|\/)\.env(?:\.|$)/i.test(file) ||
      /(?:^|\/)(?:uploads|backups|dumps)\//i.test(file) ||
      /^public\/assets\/aba-khqr\./i.test(file) ||
      /\.(?:sql(?:\.gz)?|sqlite3?|dump|pem|key|p12|pfx)$/i.test(file) ||
      /(?:\.bak(?:[.-]|$)|\.backup(?:[.-]|$)|\.old(?:[.-]|$)|\.orig$|\.save$)/i.test(file)
    ) continue;

    const source = path.join(repo, file);

    if (!fs.lstatSync(source).isFile()) continue;

    const target = path.join(work, file);

    fs.mkdirSync(path.dirname(target), {recursive: true});
    fs.copyFileSync(source, target);

    copied++;
  }

  console.log('Isolated frontend files copied: ' + copied);

  execFileSync('cp', [
    '-R',
    path.join(repo, 'node_modules'),
    work,
  ]);

  console.log('Existing dependencies copied.');
  console.log('Real environment and runtime data: EXCLUDED');
}

const harness = String.raw`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';
import ChinaApiSync from './pages/ChinaApiSync.jsx';
import HFLPackageManagement from './pages/HFLPackageManagement.jsx';

const report = document.getElementById('report');
const root = createRoot(document.getElementById('root'));

const ID = '00000000-0000-4000-8000-000000000001';

const unexpectedWrites = [];
const unhandledErrors = [];
const unknownReads = new Set();

let posts = 0;
let polls = 0;
let reads = new Map();
let responses = [];
let mountKey = 0;
let heldResponse = null;

window.addEventListener('error', () => {
  unhandledErrors.push('Browser runtime error');
});

window.addEventListener('unhandledrejection', () => {
  unhandledErrors.push('Unhandled promise rejection');
});

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function log(message) {
  report.textContent += message + '\n';
}

function reply(data, status = 200) {
  return new Response(
    JSON.stringify({
      success: status < 400,
      data,
      message: status < 400 ? 'Synthetic response' : 'Synthetic rejection',
    }),
    {
      status,
      headers: {'Content-Type': 'application/json'},
    }
  );
}

function queued() {
  return {
    id: ID,
    status: 'queued',
    result: null,
    failure_code: null,
    progress: {
      stage: 'queued',
      fetched_rows: null,
      fetched_pages: null,
    },
  };
}

function running(stage) {
  return {
    ...queued(),
    status: 'running',
    progress: {
      stage,
      fetched_rows: stage === 'importing' ? 3 : null,
      fetched_pages: stage === 'importing' ? 1 : null,
    },
  };
}

function terminal(status) {
  const counters = {
    completed: {received: 3, created: 2, updated: 1, failed: 0},
    partial: {received: 3, created: 1, updated: 1, failed: 1},
    failed: {received: 3, created: 0, updated: 0, failed: 3},
  };

  return {
    ...queued(),
    status,
    result: counters[status],
    failure_code: status === 'failed' ? 'all_rows_failed' : null,
    progress: {
      stage: status,
      fetched_rows: 3,
      fetched_pages: 1,
    },
  };
}

// All application fetch calls are intercepted.
// Never call the native fetch function.
window.fetch = async (input, options = {}) => {
  const raw = typeof input === 'string' ? input : input.url;
  const url = new URL(raw, window.location.origin);
  const method = String(options.method || input?.method || 'GET').toUpperCase();

  assert(
    url.origin === window.location.origin,
    'Unexpected external API origin'
  );

  assert(
    url.pathname.startsWith('/api/v1/'),
    'Unexpected API path'
  );

  const endpoint = url.pathname.slice('/api/v1'.length);

  if (method === 'POST' && endpoint === '/packages/sync-china') {
    posts++;
    return reply(queued(), 202);
  }

  if (method !== 'GET') {
    unexpectedWrites.push(method);
    return reply(null, 403);
  }

  if (endpoint === '/china-sync/runs/' + ID) {
    polls++;

    assert(
      responses.length > 0,
      'Unexpected extra status polling request'
    );

    const next = responses.shift();

    if (next === 429) return reply(null, 429);
    if (next === 'hold') {
      return new Promise(resolve => {
        heldResponse = resolve;
      });
    }

    return reply(next);
  }

  reads.set(endpoint, (reads.get(endpoint) || 0) + 1);

  const pagination = {
    data: [],
    total: 0,
    current_page: 1,
    last_page: 1,
    per_page: 100,
  };

  switch (endpoint) {
    case '/china-sync/status':
      return reply({
        configured: true,
        mode: 'real',
        last_sync: null,
      });

    case '/china-sync/mock/status':
      return reply({
        enabled: false,
        packages_available: 0,
        containers_available: 0,
      });

    case '/china-sync/logs':
    case '/packages/sync-logs':
    case '/packages':
      return reply(pagination);

    case '/packages/summary':
      return reply({
        total_packages: 0,
        total_cbm: 0,
        total_weight: 0,
      });

    default:
      // Unrelated reads are never forwarded to a real server.
      unknownReads.add(endpoint);
      return reply(null, 404);
  }
};

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

async function until(check, message, timeout = 12000) {
  const started = performance.now();

  while (performance.now() - started < timeout) {
    assert(!unhandledErrors.length, unhandledErrors.join('; '));

    const value = check();

    if (value) return value;

    await delay(30);
  }

  throw new Error(message);
}

function findButton(label) {
  return [...document.querySelectorAll('button')]
    .find(element => element.textContent.trim() === label);
}

function panel() {
  return [...document.querySelectorAll('section')].find(element =>
    [...element.querySelectorAll('h3')].some(heading =>
      heading.textContent.trim() === 'China synchronization status'
    )
  );
}

function stageIs(label) {
  return panel()?.querySelector('[role="status"]')
    ?.textContent.trim() === label;
}

function hasCounter(label, value) {
  return [...(panel()?.querySelectorAll('strong') || [])]
    .some(element =>
      element.textContent.trim() === String(value) &&
      element.parentElement.firstElementChild.textContent.trim() === label
    );
}

async function stage(label) {
  await until(
    () => stageIs(label),
    'Missing stage: ' + label
  );
}

function countRead(endpoint) {
  return reads.get(endpoint) || 0;
}

async function mount(Page, buttonLabel, refreshEndpoint) {
  posts = 0;
  polls = 0;
  reads = new Map();
  responses = [];
  heldResponse = null;

  mountKey++;

  root.render(
    <MemoryRouter key={mountKey} initialEntries={['/']}>
      <Page/>
    </MemoryRouter>
  );

  await until(
    () => {
      const button = findButton(buttonLabel);
      return button && !button.disabled && panel();
    },
    'Page or submit button did not become ready: ' + buttonLabel
  );

  await until(
    () => countRead(refreshEndpoint) > 0,
    'Initial page data was not requested.'
  );

  await delay(100);
}

function verifyTerminalCounters(created, updated, failed) {
  assert(hasCounter('Received', 3), 'Received counter missing');
  assert(hasCounter('Created', created), 'Created counter mismatch');
  assert(hasCounter('Updated', updated), 'Updated counter mismatch');
  assert(hasCounter('Failed', failed), 'Failed counter mismatch');
}

async function successfulChinaPage() {
  const refresh = '/china-sync/logs';

  await mount(ChinaApiSync, 'Sync Real China API', refresh);

  const initialReads = countRead(refresh);

  responses = [
    queued(),
    running('fetching'),
    running('importing'),
    terminal('completed'),
  ];

  const button = findButton('Sync Real China API');

  // Rapid repeated clicks must not submit twice.
  button.click();
  button.click();

  await stage('Queued — waiting for worker');

  assert(posts === 1, 'Duplicate POST detected');
  assert(!panel().querySelector('strong'), 'Premature counters');
  assert(countRead(refresh) === initialReads, 'Premature refresh');

  await stage('Fetching China API data');
  await stage('Importing retrieved data');

  assert(
    panel().textContent.includes('Fetched rows are not yet committed results.'),
    'Uncommitted progress warning missing'
  );

  assert(!panel().querySelector('strong'), 'Early committed counters');
  assert(countRead(refresh) === initialReads, 'Early history refresh');

  await stage('Synchronization completed');

  verifyTerminalCounters(2, 1, 0);

  await until(
    () => countRead(refresh) > initialReads,
    'Terminal history refresh missing'
  );

  assert(posts === 1 && polls === 4, 'Unexpected request counts');

  log('PASS 1: China page queued/fetching/importing/completed and terminal refresh');
}

async function partialPackagePage() {
  const refresh = '/packages';

  await mount(HFLPackageManagement, 'Sync China', refresh);

  const initialReads = countRead(refresh);

  responses = [
    queued(),
    running('importing'),
    terminal('partial'),
  ];

  findButton('Sync China').click();

  await stage('Queued — waiting for worker');
  await stage('Importing retrieved data');

  assert(!panel().querySelector('strong'), 'Premature package counters');
  assert(countRead(refresh) === initialReads, 'Premature package refresh');

  await stage('Synchronization partially completed');

  verifyTerminalCounters(1, 1, 1);

  await until(
    () => countRead(refresh) > initialReads,
    'Package refresh missing after terminal response'
  );

  assert(posts === 1 && polls === 3, 'Unexpected partial-run requests');

  log('PASS 2: Package page partial result and terminal refresh');
}

async function rateLimitAndResume() {
  await mount(ChinaApiSync, 'Sync Real China API', '/china-sync/logs');

  responses = [429];

  findButton('Sync Real China API').click();

  await until(
    () => panel()?.textContent.includes('Status request limit reached.'),
    'Rate limit warning missing'
  );

  assert(posts === 1 && polls === 1, 'Automatic retry detected');

  assert(
    [...panel().querySelectorAll('input')].some(input => input.value === ID),
    'Run ID was not retained'
  );

  assert(
    findButton('Sync Real China API')?.disabled,
    'New submission was not blocked'
  );

  responses = [terminal('completed')];

  findButton('Resume monitoring').click();

  await stage('Synchronization completed');

  verifyTerminalCounters(2, 1, 0);

  assert(posts === 1 && polls === 2, 'Resume submitted another job');

  log('PASS 3: HTTP 429 preserves Run ID and resume uses GET only');
}

async function failedPackagePage() {
  await mount(HFLPackageManagement, 'Sync China', '/packages');

  responses = [terminal('failed')];

  findButton('Sync China').click();

  await stage('Synchronization failed');

  verifyTerminalCounters(0, 0, 3);

  assert(
    panel().textContent.includes('All received rows failed.'),
    'Failure explanation missing'
  );

  assert(!stageIs('Synchronization completed'), 'False success');

  assert(posts === 1 && polls === 1, 'Unexpected failed-run requests');

  log('PASS 4: Failed import remains distinct from successful import');
}

async function stopMonitoring() {
  await mount(ChinaApiSync, 'Sync Real China API', '/china-sync/logs');

  responses = ['hold'];

  findButton('Sync Real China API').click();

  await until(
    () => heldResponse && findButton('Stop monitoring'),
    'Pending GET or stop button missing'
  );

  findButton('Stop monitoring').click();

  heldResponse(reply(terminal('completed')));

  await until(
    () => panel()?.textContent.includes('background job was not cancelled'),
    'Monitoring stop explanation missing'
  );

  assert(!stageIs('Synchronization completed'), 'Late result was displayed');

  assert(
    findButton('Sync Real China API')?.disabled,
    'Existing run was not protected'
  );

  assert(posts === 1 && polls === 1, 'Unexpected stop-monitoring requests');

  log('PASS 5: Stopping monitoring suppresses late terminal response');
}

(async () => {
  try {
    await successfulChinaPage();
    await partialPackagePage();
    await rateLimitAndResume();
    await failedPackagePage();
    await stopMonitoring();

    assert(!unexpectedWrites.length, 'Unexpected write request');
    assert(!unhandledErrors.length, 'Browser runtime errors');

    log('Unrelated blocked GET endpoints: ' + unknownReads.size);
    log('Unexpected write requests: 0');
    log('Unhandled browser errors: 0');
    log('BROWSER PASS: 5 scenarios');

    report.dataset.status = 'passed';
  } catch (error) {
    log('BROWSER FAILURE: ' + error.message);
    report.dataset.status = 'failed';
  }
})();
`;

function prepareHarness() {
  fs.writeFileSync(
    path.join(work, 'index.html'),
    '<!doctype html><html lang="en"><head>' +
    '<meta charset="utf-8"><title>HFL synthetic browser smoke</title>' +
    '</head><body><pre id="report" data-status="running"></pre>' +
    '<div id="root"></div>' +
    '<script type="module" src="/src/hfl-browser-harness.jsx"></script>' +
    '</body></html>'
  );

  fs.writeFileSync(
    path.join(work, 'src/hfl-browser-harness.jsx'),
    harness
  );

  // Isolate language presentation from the app's normal
  // persisted language/session preferences.
  // Only the temporary copy is replaced.
  fs.writeFileSync(
    path.join(work, 'src/i18n/LanguageContext.jsx'),
    `
      const translate = value => value;
      const noop = () => {};
      export const useLanguage = () => ({
        t: translate,
        language: 'en',
        lang: 'en',
        setLanguage: noop,
        setLang: noop,
      });
      export const LanguageProvider = ({children}) => children;
      export default LanguageProvider;
    `
  );

  console.log('Browser harness: ACTUAL PAGE COMPONENTS');
  console.log('Test-only English language context: ENABLED');
  console.log('Real login and app shell: NOT USED');
}

function build() {
  for (const name of [
    '.env', '.env.local', '.env.production', '.env.production.local',
  ]) {
    assert.ok(!fs.existsSync(path.join(work, name)));
  }

  execFileSync(
    process.execPath,
    ['node_modules/vite/bin/vite.js', 'build'],
    {
      cwd: work,
      stdio: 'inherit',
      env: {
        PATH: process.env.PATH,
        HOME: work,
        VITE_API_URL: '/api/v1',
        NODE_ENV: 'production',
      },
    }
  );

  assert.ok(fs.existsSync(path.join(work, 'dist/index.html')));

  console.log('Temporary browser harness build: PASS');
}

async function serve() {
  const dist = path.join(work, 'dist');

  const types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.woff2': 'font/woff2',
  };

  server = http.createServer((request, response) => {
    response.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; script-src 'self'; " +
      "style-src 'self' 'unsafe-inline'; " +
      "img-src 'self' data: blob:; font-src 'self' data:; " +
      "connect-src 'none'; object-src 'none'; " +
      "base-uri 'none'; form-action 'none'; frame-src 'none'"
    );

    response.setHeader('Cache-Control', 'no-store');

    const url = new URL(request.url, 'http://127.0.0.1');
    const pathname = url.pathname === '/' ? '/index.html' : url.pathname;

    // Static assets only. No API forwarding or database access.
    if (
      request.method !== 'GET' ||
      pathname.startsWith('/api/') ||
      pathname.startsWith('/uploads/')
    ) {
      response.writeHead(403);
      response.end();
      return;
    }

    const file = path.resolve(dist, '.' + pathname);

    if (
      !file.startsWith(dist + path.sep) ||
      !fs.existsSync(file) ||
      !fs.statSync(file).isFile()
    ) {
      response.writeHead(404);
      response.end();
      return;
    }

    response.setHeader(
      'Content-Type',
      types[path.extname(file)] || 'application/octet-stream'
    );

    response.end(fs.readFileSync(file));
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  const url = 'http://127.0.0.1:' + server.address().port + '/';

  console.log('Temporary loopback server: STARTED');
  console.log('API proxy: NONE');
  console.log('Browser Content-Security-Policy connect-src: NONE');

  return url;
}

async function verifyBrowser(url) {
  child = spawn(browser, [
    '--headless',
    '--user-data-dir=' + profile,
    '--remote-debugging-address=127.0.0.1',
    '--remote-debugging-port=0',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-sync',
    '--disable-extensions',
    '--proxy-server=http://127.0.0.1:9',
    '--proxy-bypass-list=127.0.0.1',
    url,
  ], {stdio: 'ignore'});

  let launchError = null;

  child.once('error', error => {
    launchError = error;
  });

  const portFile = path.join(profile, 'DevToolsActivePort');

  await waitFor(() => {
    if (launchError || child.exitCode !== null) {
      throw new Error('Headless browser launch failed.');
    }

    return fs.existsSync(portFile);
  });

  const port = Number(
    fs.readFileSync(portFile, 'utf8').split('\n')[0]
  );

  assert.ok(Number.isInteger(port) && port > 0);

  const target = await waitFor(async () => {
    try {
      const result = await fetch(
        'http://127.0.0.1:' + port + '/json/list'
      );

      const targets = await result.json();

      return targets.find(item =>
        item.type === 'page' && item.url === url
      );
    } catch {
      return null;
    }
  });

  socket = new WebSocket(target.webSocketDebuggerUrl);

  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, {once: true});
    socket.addEventListener('error', reject, {once: true});
  });

  let sequence = 0;

  function evaluate(expression) {
    return new Promise((resolve, reject) => {
      const id = ++sequence;

      const timeout = setTimeout(() => {
        socket.removeEventListener('message', onMessage);
        reject(new Error('Browser evaluation timed out.'));
      }, 10000);

      function onMessage(event) {
        const message = JSON.parse(event.data);

        if (message.id !== id) return;

        clearTimeout(timeout);
        socket.removeEventListener('message', onMessage);

        if (message.error || message.result?.exceptionDetails) {
          reject(new Error('Browser evaluation failed.'));
          return;
        }

        resolve(message.result?.result?.value);
      }

      socket.addEventListener('message', onMessage);

      socket.send(JSON.stringify({
        id,
        method: 'Runtime.evaluate',
        params: {
          expression,
          returnByValue: true,
        },
      }));
    });
  }

  let lastReport = '';

  const final = await waitFor(async () => {
    const result = await evaluate(
      `(() => {
        const report = document.getElementById('report');

        return {
          status: report?.dataset.status,
          text: report?.textContent || '',
        };
      })()`
    );

    if (result?.text !== lastReport) {
      const next = result.text.slice(lastReport.length);

      if (next) process.stdout.write(next);

      lastReport = result.text;
    }

    if (['passed', 'failed'].includes(result?.status)) {
      return result;
    }

    return null;
  }, 120000);

  assert.equal(final.status, 'passed');
  assert.ok(final.text.includes('BROWSER PASS: 5 scenarios'));
}

try {
  copyFrontend();
  prepareHarness();
  build();

  const url = await serve();

  await verifyBrowser(url);

  console.log('Actual browser regression: 5/5 PASS');
} finally {
  if (socket) socket.close();

  if (child && child.exitCode === null) {
    child.kill('SIGTERM');

    for (let i = 0; i < 20 && child.exitCode === null; i++) {
      await pause(100);
    }

    if (child.exitCode === null) {
      child.kill('SIGKILL');
    }
  }

  if (server) {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }

  fs.rmSync(work, {recursive: true, force: true});

  console.log('Temporary browser profile and test source: CLEANED');
}
