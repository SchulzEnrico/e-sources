import { describe, expect, it } from 'vitest';
import * as Pl from './pruefliste';
import { APP_VERSION } from './feedback';
import * as I9 from './iwork09';
import { iworkText } from './iwaRead';
import { textFrom } from './docText';
import { readZip, writeZip, zipEntryOf } from './zipRead';

async function src(name: string): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/' + name, 'utf8'));
}

/** V318 (Übergabe V317 „Offen e“): Kontrast Task Desk mit offener Karte/Kartenfenster, hell und dunkel. */
describe('V318 Kontrast Task Desk dunkel', () => {
  it('„+“ und „×“ im Kopf des aktiven Pads tragen dunkel die Hauptschrift', async () => {
    const css = await src('App.css');
    expect(css).toContain(":root[data-theme='dark'] .pad.is-top > .pad__head :is(.tabs__add, .tab__close):not(:disabled) { color: var(--text); }");
  });
  it('Fällig-Schilder (bald, überfällig, erledigt) tragen dunkel die hellste Schrift – auch der Zusatz', async () => {
    const css = await src('App.css');
    expect(css).toContain(":root[data-theme='dark'] :is(.sign--due-soon, .sign--due-over, .sign--due-done),");
    expect(css).toContain(":root[data-theme='dark'] :is(.sign--due-soon, .sign--due-over, .sign--due-done) .sign__due { color: var(--strong); }");
  });
});

describe('V318 Prüfliste und Version', () => {
  it('neue Punkte 188–189 am Ende', () => {
    expect(Pl.PRUEFLISTE.slice(187, 189).map((p) => p.nr)).toEqual([188, 189]);
    expect(Pl.PRUEFLISTE.length).toBeGreaterThanOrEqual(189);
    expect(Pl.PRUEFLISTE[187].titel).toBe('Task Desk dunkel gut lesbar');
  });
  it('APP_VERSION ab V318', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(318));
});

/** V318 (Übergabe V317 „Offen d“): Volltext aus iWork ’09 (XML statt IWA). */
const PAGES09 = `<?xml version="1.0"?><sl:document xmlns:sl="x" xmlns:sf="y" xmlns:sfa="z">
<sf:stylesheet><sf:p>Vorlagentext</sf:p></sf:stylesheet>
<sf:text-storage><sf:text-body><sf:p sf:style="p1">Angebot f&#252;r die <sf:span>Lackieranlage</sf:span></sf:p>
<sf:p sf:style="p2">Termin:<sf:tab/>KW 12<sf:br/>Ort: Hamburg &amp; Kiel</sf:p><sf:p/><sf:p>Angebot f&#252;r die Lackieranlage</sf:p></sf:text-body></sf:text-storage></sl:document>`;
const NUMBERS09 = `<ls:document><sf:tabular-model><sf:datasource>
<sf:t sf:ct="5"><sf:ct sfa:s="Kriterium"/></sf:t><sf:n sf:v="12.5" sf:s="x"/><sf:f><sf:fo sf:fs="=A1"/><sf:r><sf:rn sf:v="1250"/></sf:r></sf:f>
<sf:t><sf:ct sfa:s="L&#246;sung 1"/></sf:t></sf:datasource></sf:tabular-model></ls:document>`;
const KEY09 = `<key:presentation><key:theme><key:master-slides><key:master-slide><sf:p>Doppelklicken zum Bearbeiten</sf:p></key:master-slide></key:master-slides></key:theme>
<key:slide-list><key:slide><sf:p>Folie eins</sf:p></key:slide><key:slide><sf:p>Folie zwei</sf:p></key:slide></key:slide-list></key:presentation>`;

async function gz(t: string): Promise<Uint8Array> {
  const st = new Blob([t]).stream().pipeThrough(new CompressionStream('gzip') as any);
  return new Uint8Array(await new Response(st as any).arrayBuffer());
}

describe('V318 Volltext aus iWork ’09', () => {
  it('Pages: Absätze in Reihenfolge, Tab/Umbruch als Trenner, Zeichen entschlüsselt, Vorlagen und Wiederholungen weg', () => {
    expect(I9.iwork09Texts(PAGES09)).toEqual(['Angebot für die Lackieranlage', 'Termin:\tKW 12\nOrt: Hamburg & Kiel']);
  });
  it('Numbers: Text-Zellen und Zahlen (auch Formel-Ergebnisse) mit deutschem Komma', () => {
    expect(I9.iwork09Texts(NUMBERS09)).toEqual(['Kriterium', '12,5', '1250', 'Lösung 1']);
  });
  it('Keynote: Folien ja, Musterfolien/Thema nein', () => {
    expect(I9.iwork09Texts(KEY09)).toEqual(['Folie eins', 'Folie zwei']);
  });
  it('Inhaltsdatei wird gefunden – auch im Unterordner, kürzester Pfad zuerst', () => {
    expect(I9.iwork09Entry(['QuickLook/Thumbnail.jpg', 'index.xml.gz'])).toBe('index.xml.gz');
    expect(I9.iwork09Entry(['Vortrag.key/index.apxl.gz', 'Vortrag.key/Contents/x'])).toBe('Vortrag.key/index.apxl.gz');
    expect(I9.iwork09Entry(['Index/Document.iwa', 'preview.jpg'])).toBeUndefined();
    expect(I9.xmlUnescape('&lt;a&gt; &#xE4; &bogus;')).toBe('<a> ä &bogus;');
  });
  it('ganze Datei: gzip an den Bytes erkannt, Suche bekommt den Text (`textFrom`); leeres XML → kein Volltext', async () => {
    const zip = writeZip([await zipEntryOf('index.xml.gz', await gz(PAGES09), false), await zipEntryOf('QuickLook/Preview.pdf', 'x', false)]);
    expect(await textFrom('iwork', zip)).toBe('Angebot für die Lackieranlage\nTermin:\tKW 12\nOrt: Hamburg & Kiel');
    const key = writeZip([await zipEntryOf('index.apxl', KEY09)]);
    expect(await iworkText(readZip(key))).toBe('Folie eins\nFolie zwei');
    expect(await iworkText(readZip(writeZip([await zipEntryOf('index.xml', '<x/>', false)])))).toBeUndefined();
  });
});
