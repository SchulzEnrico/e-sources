// Aufruf: node mk.js <ziel.html> [pj-es|pj-cg] [flat]
const out = process.env.HOME + '/vt2/out/';
const W = require(out + 'workspace.js'), Lv = require(out + 'liveProject.js'), Rp = require(out + 'gpmReport.js');
const Sp = require(out + 'sampleProject.js'), Pics = require(out + 'samplePics.js');
const pid = process.argv[3] || 'pj-es';
const now = Date.parse('2026-12-01T18:00:00Z');
let ws = Lv.refreshLiveProject(W.defaultWorkspace(), now);
if (pid === 'pj-cg') ws = Sp.addSampleProject(ws, now);
const pics = new Map(Object.entries(Pics.SAMPLE_PICS));
const html = Rp.reportHtml(ws, pid, { day: '2026-12-01', version: 'V248', base: 'http://localhost:2910/', pics, paged: process.argv[4] === 'flat' ? undefined : '/node_modules/pagedjs/dist/paged.polyfill.js' });
require('fs').writeFileSync(process.argv[2], html.replace('</head>', '<script src="/_check/measure.js"></script></head>'));
console.log('ok', pid, html.length);
