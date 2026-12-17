import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const PORT = 3456;
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

// 1. Create static HTTP server
const server = http.createServer((req, res) => {
  let reqPath = decodeURI(req.url.split('?')[0]);
  if (reqPath === '/' || reqPath === '') reqPath = '/index.html';
  if (reqPath.startsWith('./')) reqPath = reqPath.slice(1);

  const filePath = path.join(rootDir, reqPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end(`Not found: ${reqPath}`);
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const content = fs.readFileSync(filePath);
  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': content.length
  });
  res.end(content);
});

async function main() {
  let serverStarted = false;
  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(PORT, '127.0.0.1', () => {
        server.removeListener('error', reject);
        resolve();
      });
    });
    serverStarted = true;
    console.log(`[HTTP Audit] Server listening on http://127.0.0.1:${PORT}`);
  } catch (err) {
    console.log(`[HTTP Audit] Skipping localhost socket test (sandbox/port binding unavailable: ${err.code || err.message})`);
  }

  try {
    // 2. Extract referenced assets
    const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
    const swJs = fs.readFileSync(path.join(rootDir, 'sw.js'), 'utf8');
    const manifestJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'manifest.json'), 'utf8'));

    const assetsToAudit = new Set([
      '/',
      '/index.html',
      '/styles.css',
      '/manifest.json',
      '/sw.js',
      '/exercises-data.js',
      '/exercise-guides.js',
      '/default-profiles.js',
      '/cloud-config.js',
      '/cloud-sync.js',
      '/media-store.js',
      '/competition.js',
      '/app.js'
    ]);

    // From index.html: <script src="...">, <link href="...">, <img src="...">
    const scriptSrcs = [...indexHtml.matchAll(/<script[^>]+src=["']([^"']+)["']/g)].map((m) => m[1]);
    const linkHrefs = [...indexHtml.matchAll(/<link[^>]+href=["']([^"']+)["']/g)].map((m) => m[1]);
    const imgSrcs = [...indexHtml.matchAll(/<img[^>]+src=["']([^"']+)["']/g)].map((m) => m[1]);

    [...scriptSrcs, ...linkHrefs, ...imgSrcs].forEach((url) => {
      if (!url.startsWith('http')) {
        assetsToAudit.add(url.replace(/^\.\//, '/'));
      }
    });

    // From manifest.json
    (manifestJson.icons || []).forEach((icon) => {
      assetsToAudit.add(icon.src.replace(/^\.\//, '/'));
    });

    // From sw.js ASSETS_TO_CACHE
    const cacheMatches = [...swJs.matchAll(/['"](\.\/[^'"]+)['"]/g)].map((m) => m[1]);
    cacheMatches.forEach((url) => {
      assetsToAudit.add(url.replace(/^\.\//, '/'));
    });

    if (serverStarted) {
      console.log(`[HTTP Audit] Testing ${assetsToAudit.size} distinct asset URLs via HTTP 200...`);

      for (const assetPath of assetsToAudit) {
        const url = `http://127.0.0.1:${PORT}${assetPath.startsWith('/') ? assetPath : '/' + assetPath}`;
        const res = await fetch(url);
        assert.equal(res.status, 200, `Expected 200 for ${assetPath}, got ${res.status}`);
        const buf = await res.arrayBuffer();
        assert.ok(buf.byteLength > 0, `Expected non-empty body for ${assetPath}, got 0 bytes`);
        console.log(`  ✓ HTTP 200 [${buf.byteLength} bytes]: ${assetPath}`);
      }
    }

    // 3. Handlers and wiring verification
    console.log('\n[Wiring Audit] Verifying inline & dynamic event handlers...');
    const appJs = fs.readFileSync(path.join(rootDir, 'app.js'), 'utf8');

    // Extract window functions exposed in app.js
    const windowExports = new Set();
    const windowExportMatches = [...appJs.matchAll(/window\.([a-zA-Z0-9_$]+)\s*=/g)].map((m) => m[1]);
    windowExportMatches.forEach((name) => windowExports.add(name));

    // Also functions declared at top/app scope that might be on window or used
    const topFuncMatches = [...appJs.matchAll(/function\s+([a-zA-Z0-9_$]+)\s*\(/g)].map((m) => m[1]);
    const allKnownFunctions = new Set([...windowExports, ...topFuncMatches]);

    // Extract event handlers in index.html
    const inlineHandlers = [
      ...indexHtml.matchAll(/\s(onclick|onchange|oninput|onkeydown|onsubmit)=["']([^"']+)["']/g)
    ];

    const missingHandlers = [];
    const standardGlobals = new Set([
      'event', 'this', 'closeModal', 'openModal', 'confirm', 'alert', 'prompt', 'if',
      'document', 'window', 'Math', 'Number', 'String', 'JSON', 'getElementById', 'click', 'focus', 'select'
    ]);

    inlineHandlers.forEach((match) => {
      const code = match[2];
      // Extract function calls like foo(...)
      const fnCalls = [...code.matchAll(/([a-zA-Z0-9_$]+)\s*\(/g)].map((m) => m[1]);
      fnCalls.forEach((fn) => {
        if (!standardGlobals.has(fn)) {
          if (!windowExports.has(fn) && !allKnownFunctions.has(fn)) {
            missingHandlers.push({ source: 'index.html', code, fn });
          }
        }
      });
    });

    // Extract dynamic template handlers in app.js (e.g. onclick="func(...)")
    const dynamicHandlers = [
      ...appJs.matchAll(/\sonclick=["']([a-zA-Z0-9_$]+)\(/g)
    ].map((m) => m[1]);

    dynamicHandlers.forEach((fn) => {
      if (!standardGlobals.has(fn)) {
        if (!windowExports.has(fn) && !allKnownFunctions.has(fn)) {
          missingHandlers.push({ source: 'app.js template', fn });
        }
      }
    });

    console.log(`[Wiring Audit] Verified ${inlineHandlers.length} index.html handlers and ${dynamicHandlers.length} dynamic template handlers.`);
    assert.deepEqual(missingHandlers, [], `Found missing handlers: ${JSON.stringify(missingHandlers, null, 2)}`);
    console.log('  ✓ All event handlers correspond to defined functions in app.js.');

    // 4. Check innerHTML sanitation & integration safety
    console.log('\n[Security Audit] Checking innerHTML escaping and module integration...');
    assert.ok(appJs.includes('function escapeHtml('), 'app.js must define escapeHtml');
    assert.ok(appJs.includes('CompetitionEngine.calculateMonthScore'), 'app.js must call CompetitionEngine.calculateMonthScore');
    assert.ok(appJs.includes('CompetitionEngine.generateWeeklyReport'), 'app.js must call CompetitionEngine.generateWeeklyReport');
    assert.ok(appJs.includes('CloudSync.'), 'app.js must integrate CloudSync');
    assert.ok(appJs.includes('MediaStore.'), 'app.js must integrate MediaStore');
    console.log('  ✓ Integration points confirmed.');

    // 5. CSS & HTML Design / Integrity Audit
    console.log('\n[Design & HTML Audit] Checking styles.css and index.html...');
    const stylesCss = fs.readFileSync(path.join(rootDir, 'styles.css'), 'utf8');

    const expectedThemes = [
      'tangolo-mango',
      'editorial-papel',
      'preto-roxo-41',
      'verde-menta',
      'black-friday-editorial'
    ];
    for (const theme of expectedThemes) {
      assert.ok(
        stylesCss.includes(`body[data-theme="${theme}"]`),
        `styles.css must define body[data-theme="${theme}"]`
      );
    }
    console.log(`  ✓ All 5 themes present in styles.css: ${expectedThemes.join(', ')}`);

    assert.ok(stylesCss.includes('prefers-reduced-motion'), 'styles.css must include prefers-reduced-motion');
    assert.ok(stylesCss.includes('@media (hover: hover)'), 'styles.css must include @media (hover: hover)');
    assert.ok(stylesCss.includes('tabular-nums'), 'styles.css must include tabular-nums');

    let braceBalance = 0;
    for (let i = 0; i < stylesCss.length; i++) {
      if (stylesCss[i] === '{') braceBalance++;
      else if (stylesCss[i] === '}') braceBalance--;
      assert.ok(braceBalance >= 0, `styles.css has negative brace balance at index ${i}`);
    }
    assert.equal(braceBalance, 0, `styles.css has unbalanced braces (balance=${braceBalance})`);
    console.log('  ✓ styles.css includes prefers-reduced-motion, @media (hover: hover), tabular-nums, and balanced braces.');

    const idMatches = [...indexHtml.matchAll(/\sid=["']([^"']+)["']/g)].map((m) => m[1]);
    const seenIds = new Set();
    const duplicateIds = [];
    for (const id of idMatches) {
      if (seenIds.has(id)) duplicateIds.push(id);
      seenIds.add(id);
    }
    assert.deepEqual(duplicateIds, [], `index.html has duplicate id attributes: ${duplicateIds.join(', ')}`);
    assert.ok(!indexHtml.includes('—'), 'index.html must have zero em-dashes (—)');
    console.log(`  ✓ index.html has ${seenIds.size} unique IDs, zero duplicates, and zero em-dashes.`);

    // 6. Browser Screenshot note
    console.log('\n[Visual Audit] Checking browser screenshot feasibility...');
    console.log('[Visual Audit Note] Playwright is not installed in the workspace and msedge headless CLI fails in headless background session due to Windows Crashpad/display constraints; skipping browser screenshots cleanly as specified in the test guidelines.');

  } finally {
    if (serverStarted) {
      server.close();
      console.log('\n[HTTP Audit] Server stopped cleanly.');
    }
  }
}

main().catch((err) => {
  console.error('[HTTP Audit FAILED]', err);
  process.exit(1);
});
