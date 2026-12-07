const ts = require(process.cwd() + '/node_modules/typescript');
const fs = require('fs'), path = require('path');
const out = process.env.HOME + '/vt2/out';
fs.mkdirSync(out, { recursive: true });
const dir = 'src/workspace';
let n = 0;
for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith('.ts') || f.endsWith('.d.ts')) continue;
  // V330: import.meta (seit V329 in gist.ts) macht Node den Ausgang zum ES-Modul – hier wie Vitest MODE 'test'
  const src = fs.readFileSync(path.join(dir, f), 'utf8').replace(/import\.meta\.env/g, "({ MODE: 'test', DEV: false, BASE_URL: '/' })");
  const r = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true }, fileName: f });
  fs.writeFileSync(path.join(out, f.replace(/\.ts$/, '.js')), r.outputText); n++;
}
console.log(n + ' Dateien');
