// Offline check with invented shops. Needs price-scout beside this folder. Run: node tests/check.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), M = path.join(root, 'scripts/market.mjs'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'market-'));
const run = (...a) => { const r = spawnSync(process.execPath, [M, ...a], { encoding: 'utf8' }); return { code: r.status, o: r.stdout + r.stderr }; };
const f = path.join(dir, 'report.md');
let r = run('start', dir, '--prices', path.join(root, 'examples/snapshots'), '--own', path.join(root, 'examples/own.json')); assert.equal(r.code, 0, r.o);
let md = fs.readFileSync(f, 'utf8'); assert.match(md, /-20%/); assert.match(md, /Shop B/); assert.match(md, /Silver ring with pearl/);
r = run('check', dir); assert.equal(r.code, 1); assert.match(r.o, /still to write/);
assert.equal(run('start', dir, '--prices', path.join(root, 'examples/snapshots')).code, 1, 'must not overwrite a report');
md = md.replace(/✍ 3–5.*/, 'შუა ფასი 200 ₾-ია, ჩვენი ბეჭედი 110 ₾ ღირს.').replace(/✍ ნაბიჯი.*/, 'ვნახოთ, რატომ არის ერთი 777 ₾.'); fs.writeFileSync(f, md);
r = run('check', dir); assert.equal(r.code, 1); assert.match(r.o, /777₾ is not in the data/); assert.match(r.o, /1 to fix/);
fs.writeFileSync(f, md.replace('777 ₾', '777 ₾ ([წყარო](https://example.com/x))')); r = run('check', dir); assert.equal(r.code, 0, r.o);
fs.appendFileSync(f, '\n<script>alert(1)</script>\n'); r = run('page', dir); const h = fs.readFileSync(path.join(dir, 'report.html'), 'utf8'); assert.ok(h.includes('<table>') && !h.includes('<script>'));
fs.rmSync(dir, { recursive: true, force: true }); console.log('all checks passed');
