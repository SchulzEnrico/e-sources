/**
 * A509 (F-80): baut die Desktop-App für Windows (64 Bit) als Ordner in einer Zip-Datei. Läuft auf dem Mac und unter Linux:
 *   cd desktop && npm ci && node windows_bauen.mjs
 * Lädt Electron für Windows, vergleicht die Prüfsumme, legt e-sources/ hinein, setzt Symbol, Name und Fassung.
 * Ohne Installation: Ordner entpacken, „E-Sources.exe“ starten. Daten liegen unter %APPDATA%\E-Sources und bleiben beim Austausch erhalten.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import * as ResEdit from 'resedit';

const hier = import.meta.dirname;
const lies = (d) => JSON.parse(readFileSync(path.join(hier, d), 'utf8'));
const electron = lies('package.json').devDependencies.electron;
const fassung = lies('e-sources/package.json').version;
const ziel = path.resolve(process.argv[2] ?? path.join(hier, 'build'));
const datei = `electron-v${electron}-win32-x64.zip`;
const quelle = `https://github.com/electron/electron/releases/download/v${electron}/`;
const arbeit = mkdtempSync(path.join(tmpdir(), 'es-win-'));
const zip = process.env.ES_ELECTRON_ZIP ?? path.join(arbeit, datei);
const hole = (name, nach) => execFileSync('curl', ['-fsSL', '-o', nach, quelle + name], { stdio: 'inherit' });

console.log(`1 von 3: Electron ${electron} für Windows …`);
if (!existsSync(zip)) hole(datei, zip);
hole('SHASUMS256.txt', path.join(arbeit, 'summen.txt'));
const soll = readFileSync(path.join(arbeit, 'summen.txt'), 'utf8').split('\n').find((z) => z.endsWith(`*${datei}`))?.split(' ')[0];
if (!soll || createHash('sha256').update(readFileSync(zip)).digest('hex') !== soll) throw new Error('Prüfsumme von Electron stimmt nicht');

console.log('2 von 3: App zusammensetzen …');
const app = path.join(arbeit, 'E-Sources');
execFileSync('unzip', ['-q', zip, '-d', app]);
rmSync(path.join(app, 'resources/default_app.asar'), { force: true });
mkdirSync(path.join(app, 'resources/app'), { recursive: true });
cpSync(path.join(hier, 'e-sources'), path.join(app, 'resources/app'), { recursive: true, filter: (d) => !/\.icns$|\.DS_Store$/.test(d) });
const exe = ResEdit.NtExecutable.from(readFileSync(path.join(app, 'electron.exe')));
const res = ResEdit.NtExecutableResource.from(exe);
const symbol = ResEdit.Data.IconFile.from(readFileSync(path.join(hier, 'e-sources/symbol.ico')));
for (const g of ResEdit.Resource.IconGroupEntry.fromEntries(res.entries)) ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, g.id, g.lang, symbol.icons.map((i) => i.data));
const v = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0];
const [a, b, c] = fassung.split('.').map(Number);
v.setFileVersion(a, b, c, 0);
v.setProductVersion(a, b, c, 0);
for (const sprache of v.getAllLanguagesForStringValues()) v.setStringValues(sprache, { ProductName: 'E-Sources', FileDescription: 'E-Sources', CompanyName: 'Enrico Schulz', LegalCopyright: 'Enrico Schulz', InternalName: 'E-Sources', OriginalFilename: 'E-Sources.exe', FileVersion: fassung, ProductVersion: fassung });
v.outputToResourceEntries(res.entries);
res.outputResource(exe);
writeFileSync(path.join(app, 'E-Sources.exe'), Buffer.from(exe.generate()));
rmSync(path.join(app, 'electron.exe'));

console.log('3 von 3: Einpacken …');
mkdirSync(ziel, { recursive: true });
const fertig = path.join(ziel, `E-Sources-Windows-${fassung}.zip`);
execFileSync('zip', ['-q', '-r', '-X', path.join(arbeit, 'neu.zip'), 'E-Sources'], { cwd: arbeit });
cpSync(path.join(arbeit, 'neu.zip'), `${fertig}.neu`);
renameSync(`${fertig}.neu`, fertig);
rmSync(arbeit, { recursive: true, force: true });
console.log(fertig);
