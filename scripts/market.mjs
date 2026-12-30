#!/usr/bin/env node
// market-report: numbers from price-scout -> a draft report -> a check that every number is real -> one page to open or send.
// Needs Node 22+ and the price-scout skill. No npm packages.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const fail = (m) => { console.error('ERROR: ' + m); process.exit(1); };
const args = { _: [] };
for (let i = 2, a = process.argv; i < a.length; i++) {
  if (!a[i].startsWith('--')) args._.push(a[i]);
  else if (a[i + 1] === undefined || a[i + 1].startsWith('--')) args[a[i].slice(2)] = true;
  else args[a[i].slice(2)] = a[++i];
}
const scout = () => [args.scout, process.env.PRICE_SCOUT, path.join(here, '../../price-scout/scripts/scout.mjs'), path.join(os.homedir(), '.claude/skills/price-scout/scripts/scout.mjs')].filter((x) => typeof x === 'string').find((f) => fs.existsSync(f)) ?? fail('the price-scout skill is needed: git clone it next to this one, or give --scout PATH/scout.mjs');
const ask = (...a) => { const r = spawnSync(process.execPath, [scout(), ...a], { encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status) fail(r.stderr.trim()); return r.stdout; };
const TODO = '✍';

const why = (s) => (/robots/.test(s.why) ? 'საიტი ავტომატურ წაკითხვას კრძალავს' : /refuses/.test(s.why) ? 'საიტი ავტომატურ წაკითხვას უარყოფს' : s.status === 'EMPTY' ? 'გვერდზე ფასები ვერ ვიპოვეთ' : 'საიტი არ გაიხსნა');
function start(dir) {
  const f = path.join(dir, 'report.md'); if (fs.existsSync(f) && !args.force) fail(`${f} exists already (--force writes it anew)`);
  const prices = args.prices ?? fail('start DIR --prices FOLDER --own own.json'), snaps = fs.readdirSync(prices).filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort(); if (!snaps.length) fail('no snapshots in ' + prices);
  const snap = JSON.parse(fs.readFileSync(path.join(prices, snaps.at(-1)), 'utf8')), own = args.own ? ['--own', args.own] : [], c = JSON.parse(ask('compare', prices, ...own, '--json'));
  const diff = snaps.length > 1 ? JSON.parse(ask('diff', prices, '--json')) : null;
  fs.mkdirSync(dir, { recursive: true });
  const numbers = new Set(); const eat = (v) => { if (typeof v === 'number') numbers.add(v); else if (v && typeof v === 'object') Object.values(v).forEach(eat); };
  eat(c); eat(diff); eat(snap.shops); snap.rows.forEach((r) => { eat(r.price); eat(r.old); eat(r.to); });
  fs.writeFileSync(path.join(dir, 'data.json'), JSON.stringify({ date: snap.date, numbers: [...numbers], total: snap.rows.length, compare: c, diff }, null, 1));
  const missing = snap.shops.filter((s) => !s.n);
  fs.writeFileSync(f, [`# ბაზრის ანგარიში, ${snap.date}\n`, `## მთავარი\n`, `${TODO} 3–5 წინადადება: რა დავინახეთ და რა ვქნათ. ყველა ციფრი ქვემოთ მოცემული ცხრილებიდან.\n`,
    `## რა ვქნათ\n`, `1. ${TODO} ნაბიჯი, რატომ (ციფრი), რამდენად დარწმუნებული ვართ\n`,
    `## რა შეიცვალა\n`, diff ? ask('diff', prices, '--show', '10').trim() + '\n' : 'ეს პირველი გაზომვაა. ცვლილებები შემდეგი გაზომვიდან გამოჩნდება.\n',
    ask('compare', prices, ...own).trim() + '\n',
    `## საიდან\n`, `წავიკითხეთ ${snap.rows.length} ნივთი, ${snap.date}: ${snap.shops.filter((s) => s.n).map((s) => `${s.name} (${s.n}${s.status === 'PARTIAL' ? ', ნაწილი' : ''})`).join(', ')}.`,
    missing.length ? `\nვერ წავიკითხეთ: ${missing.map((s) => `${s.name} (${why(s)})`).join('; ')}.` : '',
    `\nფასი არ ამბობს, რამდენი იყიდება. საიტის ფასი და მაღაზიის ფასი შეიძლება განსხვავდებოდეს.\n`].join('\n'));
  console.log(`wrote ${f} and data.json. Fill in every ${TODO}, then: check ${dir}`);
}

function check(dir) {
  const md = fs.readFileSync(path.join(dir, 'report.md'), 'utf8'), data = JSON.parse(fs.readFileSync(path.join(dir, 'data.json'), 'utf8')), bad = [];
  const known = [...data.numbers, data.total], has = (n, loose) => known.some((k) => Math.abs(Math.abs(k) - n) < (loose ? 0.51 : 0.006));
  md.split('\n').forEach((l, i) => {
    if (l.includes(TODO)) bad.push(`line ${i + 1}: still to write: ${l.trim().slice(0, 80)}`);
    if (/^\s*\|/.test(l) || /\]\(https?:/.test(l)) return; // tables come from the data; a line with a link has its own source
    for (const m of l.matchAll(/(\d[\d ]*(?:[.,]\d+)?)(?:\s*[–-]\s*(\d[\d ]*(?:[.,]\d+)?))?\s*(₾|GEL|ლარ|%|€|\$)/g)) for (const t of [m[1], m[2]].filter(Boolean)) {
      const n = Number(t.replace(/ /g, '').replace(',', '.')); if (!has(n, Number.isInteger(n))) bad.push(`line ${i + 1}: ${t.trim()}${m[3]} is not in the data and has no link`);
    }
  });
  const top = md.match(/## მთავარი\n+([\s\S]*?)\n## /)?.[1] ?? ''; if (!top.trim()) bad.push('there is no "მთავარი" part'); else if (top.split(/\s+/).length > 130) bad.push(`"მთავარი" is ${top.split(/\s+/).length} words; the owner reads this part first, keep it under 130`);
  console.log(bad.length ? bad.join('\n') + `\n${bad.length} to fix` : 'prices and percentages were found in the data or have a link; nothing left to write. Counts and meaning are not checked: read those yourself'); process.exitCode = bad.length ? 1 : 0;
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = (s) => esc(s).replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
function page(dir) {
  const md = fs.readFileSync(path.join(dir, 'report.md'), 'utf8'), out = []; let list = '', tab = null;
  const close = () => { if (list) out.push(`</${list}>`); list = ''; if (tab) out.push('</tbody></table></div>'); tab = null; };
  for (const l of md.split('\n')) {
    let m;
    if (/^\s*\|/.test(l)) { if (/^\s*\|[\s:|-]+$/.test(l)) continue; const c = l.trim().slice(1, -1).split('|').map((x) => inline(x.trim())); if (!tab) { close(); tab = 1; out.push(`<div class="t"><table><thead><tr>${c.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>`); } else out.push(`<tr>${c.map((x) => `<td>${x}</td>`).join('')}</tr>`); continue; }
    if ((m = l.match(/^(#{1,3}) (.*)/))) { close(); out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`); }
    else if ((m = l.match(/^\s*(-|\d+\.) (.*)/))) { const k = m[1] === '-' ? 'ul' : 'ol'; if (list !== k) { close(); list = k; out.push(`<${k}>`); } out.push(`<li>${inline(m[2])}</li>`); }
    else if (l.trim()) { close(); out.push(`<p>${inline(l)}</p>`); }
  }
  close();
  const f = path.join(dir, 'report.html');
  fs.writeFileSync(f, `<!doctype html><html lang="ka"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(md.match(/^# (.*)/m)?.[1] ?? 'report')}</title><style>
body{font:16px/1.6 "Noto Sans Georgian","Segoe UI",Sylfaen,system-ui,sans-serif;max-width:860px;margin:0 auto;padding:32px 18px;color:#222;background:#fff}h1{font-size:26px;line-height:1.25}h2{font-size:19px;margin:34px 0 8px;padding-top:14px;border-top:1px solid #ddd}
.t{overflow-x:auto}table{border-collapse:collapse;font-size:14px;width:100%}th,td{padding:7px 9px;border-bottom:1px solid #e4e4e4;text-align:right;vertical-align:top}th:first-child,td:first-child{text-align:left}th{font-weight:600;background:#f6f6f6}a{color:#0b57a4}li{margin:5px 0}@media print{body{padding:0}h2{break-after:avoid}tr{break-inside:avoid}}</style>\n${out.join('\n')}\n</html>\n`);
  console.log('wrote ' + f);
}
const [cmd, dir] = args._;
if (cmd === 'start' && dir) start(dir); else if (cmd === 'check' && dir) check(dir); else if (cmd === 'page' && dir) page(dir);
else console.log(`market-report
  start DIR --prices SNAPSHOT_FOLDER [--own own.json]   draft report.md with the tables filled in, and data.json
  check DIR                                             every number must be in the data or have a link
  page DIR                                              report.html, one file`);
