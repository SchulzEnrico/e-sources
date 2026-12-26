import { describe, expect, it } from 'vitest';
import * as DE from './terms';
import { EN } from './terms.en';
import { LOCALE, deviceLang, missingTexts, overlay, strayTexts, uiLang } from './lang';
import { INTERNATIONAL, QUOTES, REGIONAL, hoursText } from './welcome';

type Bag = Record<string, unknown>;

describe('Sprache (NF-04, Doc V231)', () => {
  it('erste Wahl nach der Sprache des Geräts, sonst Deutsch (EN3)', () => {
    expect(deviceLang(['en-GB', 'de-DE'])).toBe('en');
    expect(deviceLang(['en'])).toBe('en');
    expect(deviceLang(['de-DE', 'en-US'])).toBe('de');
    expect(deviceLang(['fr-FR'])).toBe('de');
    expect(deviceLang([])).toBe('de');
    expect(deviceLang(undefined)).toBe('de');
  });
  it('Englisch heißt en-GB: 24 h, Tag vor Monat (EN6)', () => {
    expect(LOCALE.en).toBe('en-GB');
    expect(LOCALE.de).toBe('de-DE');
  });
  it('legt Felder über, lässt fehlende deutsch und ersetzt Listen als Ganzes (EN8)', () => {
    const base: Bag = { A: { x: 'eins', y: 'zwei', sub: { z: 'drei' }, list: ['a', 'b'], f: (n: number) => `${n} Stück` }, B: { q: 'bleibt' } };
    const n = overlay(base, { A: { x: 'one', sub: { z: 'three' }, list: ['c'], f: (k: number) => `${k} pcs` }, C: { gibt: 'es nicht' } });
    const a = base.A as Bag;
    expect(n).toBe(4);
    expect(a.x).toBe('one');
    expect(a.y).toBe('zwei');
    expect((a.sub as Bag).z).toBe('three');
    expect(a.list).toEqual(['c']);
    expect((a.f as (n: number) => string)(2)).toBe('2 pcs');
    expect((base.B as Bag).q).toBe('bleibt');
    expect('C' in base).toBe(false);
  });
  it('findet fehlende Übersetzungen als Pfade', () => {
    const base: Bag = { A: { x: 'eins', y: 'zwei', sub: { z: 'drei' }, n: 3 } };
    expect(missingTexts(base, { A: { x: 'one' } })).toEqual(['A.y', 'A.sub.z']);
    expect(missingTexts(base, { A: { x: 'one', y: 'two', sub: { z: 'three' } } })).toEqual([]);
  });
  it('jedes englische Feld hat ein deutsches Gegenstück (keine Tippfehler)', () => {
    expect(strayTexts(DE as unknown as Bag, EN as unknown as Bag)).toEqual([]);
  });
  it('englische Funktionen nehmen dieselben Werte wie die deutschen', () => {
    const de = DE as unknown as Record<string, Bag>;
    const en = EN as unknown as Record<string, Bag>;
    for (const [g, fields] of Object.entries(en)) {
      for (const [k, v] of Object.entries(fields ?? {})) {
        if (typeof v === 'function') expect([g, k, (v as Fn).length]).toEqual([g, k, (de[g][k] as Fn).length]);
      }
    }
  });
  it('jede englische Gruppe ist ein Objekt – Exporte auf oberster Ebene lassen sich nicht überlegen (V233: weiße Seite)', () => {
    for (const [g, v] of Object.entries(EN as unknown as Bag)) expect([g, typeof v === 'object' && v !== null]).toEqual([g, true]);
  });
  it('fertig übersetzte Gruppen haben keine Lücken', () => {
    const done = ['LANG_TEXT', 'DESIGN_TEXT', 'DIALOG_TEXT', 'WIDTH_TEXT', 'TINT_TEXT', 'DESK_LOOK_TEXT', 'GROUP_TEXT', 'TOPBAR_TEXT', 'MENU_TEXT', 'SETTINGS_TEXT', 'WHEEL_TEXT', 'DISPLAY_TEXT', 'SCREEN_TEXT', 'LOOK_TEXT', 'FOCUS_SHOW_TEXT', 'DESK_PROJECT_TEXT', 'GREET_TEXT', 'PICKER_TEXT', 'SYNC_TEXT', 'PLAN_TEXT', 'NT_TEXT', 'INBOX_TEXT', 'NEW_TEXT', 'CLOCK_TEXT', 'SAMPLE_REFRESH_TEXT', 'PAD_TEXT', 'NOTE_TEXT', 'DOCK_TEXT', 'PAD_STAGE_TEXT', 'EXPLAIN_TEXT', 'LIB_TEXT', 'SOURCE_FORM_TEXT', 'ORIGIN_TEXT', 'BULK_TEXT', 'LINK_CHECK_TEXT', 'SOURCE_OPEN_TEXT', 'SOURCE_SUGGEST_TEXT', 'CATEGORY_TEXT', 'CATEGORY_ICON_LABEL', 'IMPORT_BM_TEXT', 'SORT_HELP_TEXT', 'SORT_OWN_TEXT', 'PAUSE_TEXT', 'PORTAL_SHOW_TEXT', 'RELOAD_TEXT', 'LINK_TO_TEXT', 'OVERFLOW_TEXT', 'ZOOM_TEXT', 'STAGE_TEXT', 'ARRANGE_TEXT', 'PORTAL_HEAD_TEXT', 'LAUNCHER_TEXT', 'STACK_BAR_TEXT', 'FOOT_TEXT', 'SHEET_TEXT', 'DRAFT_TEXT', 'DUE_TEXT', 'TAG_TEXT', 'STAR_TEXT', 'NOTES_LAYOUT_TEXT', 'TASK_LAYOUT_TEXT', 'DESK_LAYOUT_TEXT', 'CASE_TEXT', 'AUDIO_TEXT', 'NOTE_DOCS_TEXT', 'COCKPIT_TEXT', 'VOICE_TEXT', 'INK_TEXT', 'RADAR_TEXT', 'DESK_NAME_TEXT', 'SEARCH_ROW_TEXT', 'SEARCH_TEXT', 'PROJECT_SEARCH_TEXT', 'DESK_GONE_TEXT', 'WEB_TEXT', 'WEB_PAGE_TEXT', 'DOC_TEXT', 'KIT_TEXT', 'TERMS', 'GLOSS_TIP', 'RULER_TEXT', 'F6_TEXT', 'TRANSFER_TEXT', 'SLOT_FILE_TEXT', 'FILE_KIND_TEXT', 'NOTES_TREE_TEXT', 'DESK_MODE_TEXT', 'VIEW_TEXT', 'PHONE_PAD_TEXT', 'SOLO_PICK_TEXT', 'MORE_TEXT', 'SAMPLE_TEXT', 'LAYOUT_UNDO_TEXT', 'TRELLO_EXTRAS_TEXT', 'PROJECTS_TEXT', 'PSP_TEXT', 'GANTT_TEXT', 'NET_TEXT', 'RES_TEXT', 'PERSONS_TEXT', 'WORKPAD_TEXT', 'EMPTY_PICK_TEXT', 'FORMS_TEXT', 'STEER_TEXT', 'SCRUM_TEXT', 'DECISION_TEXT', 'PROJECT_FIELD_TEXT', 'PROJECT_KANBAN_TEXT', 'COVER_SHEET_TEXT', 'CONTENTS_TEXT', 'SOURCE_MAP_TEXT', 'MEDIA_TEXT', 'PERSON_TEXT', 'FOCUS_TEXT', 'TIME_TEXT', 'EXCHANGE_TEXT', 'RESYNC_TEXT', 'PROJECT_FEEDBACK_TEXT', 'OUTLINE_TEXT', 'LAYOUT_TEXT', 'PAPER_TEXT', 'DOC_SHEET_TEXT', 'TERM_EXAMPLE', 'KANBAN_TEXT', 'CHECK_TEXT', 'COVER_TEXT', 'VOTE_TEXT', 'COL_LOOK_TEXT', 'MIRROR_TEXT', 'FILTER_TEXT', 'KVIEW_TEXT', 'TL_TEXT', 'STATS_TEXT', 'KANBAN_MORE_TEXT', 'MATRIX_TEXT', 'BOARD_TPL_TEXT', 'BTN_TEXT', 'REMIND_TEXT', 'WATCH_TEXT', 'FIELD_TEXT', 'COMMENT_TEXT', 'NOTES_COCKPIT_TEXT', 'TASKS_TEXT', 'TASK_STAGE_TEXT', 'RULES_TEXT', 'RULE_SET_TEXT', 'FEEDBACK_TEXT', 'FEEDBACK_COCKPIT_TEXT', 'FEEDBACK_CARD_TEXT', 'FOCUS_TIMER_TEXT', 'TIMERS_TEXT', 'WELCOME_TEXT', 'SEND_TEXT', 'JACKPOT_TEXT', 'DEV_TEXT', 'INSPECT_TEXT', 'TRANSFER_PICK_TEXT', 'WHEEL_ORDER_TEXT', 'SOURCE_LINK_TEXT', 'MOBILE_TEXT', 'ARBZG_TEXT', 'STAMP_LABEL', 'SHEET_NAME_TEXT', 'ENTRY_KIND_TEXT', 'PIC_TEXT', 'ABBREV_TEXT', 'FEEDBACK_LABEL_TEXT', 'APP_TEXT', 'FIXED_TEXT', 'FORM_WORDS', 'HELP_TEXT', 'GLOSS_TEXT', 'QUESTION_TEXT', 'HELP_WORDS', 'TOUR_TEXT', 'TOUR_WORDS', 'PLACE_TEXT', 'BROWSER_TEXT', 'GLOSS_KEY', 'PROJECT_SPLIT_TEXT', 'AFTER_WORK_TEXT'];
    const de = DE as unknown as Bag;
    const en = EN as unknown as Bag;
    for (const g of done) expect([g, missingTexts(de[g] as Bag, en[g] as Bag)]).toEqual([g, []]);
  });
  it('ohne Browserfenster (Tests, Node meldet en-US) gilt Deutsch – die Wortliste bleibt deutsch', () => {
    expect(uiLang()).toBe('de');
    expect(DE.SETTINGS_TEXT.label).toBe('Einstellungen');
    expect(DE.WHEEL_TEXT.pos('Notizen', 2, 2)).toBe('Notizen, 2 von 2');
  });
  it('Kopfleiste und Zahnrad (Schritt 2): englische Texte mit gleichen Werten', () => {
    const en = EN as unknown as { TOPBAR_TEXT: typeof DE.TOPBAR_TEXT; MENU_TEXT: typeof DE.MENU_TEXT };
    expect(en.TOPBAR_TEXT.portals(1)).toBe('1 portal');
    expect(en.TOPBAR_TEXT.launcherLabel(3)).toBe('Launcher, 3 sources');
    expect(en.MENU_TEXT.lineWords.portrait).toEqual(['one column', 'two columns']);
  });
  it('Rest Schritt 2 (V233): Fokusanzeige, Begrüßung, Rad „New“ – gleiche Werte, deutscher Wortlaut unverändert', () => {
    const en = EN as unknown as { FOCUS_SHOW_TEXT: typeof DE.FOCUS_SHOW_TEXT; GREET_TEXT: typeof DE.GREET_TEXT; INBOX_TEXT: typeof DE.INBOX_TEXT; TERMS: typeof DE.TERMS };
    expect(en.FOCUS_SHOW_TEXT.status('green', '3.5', 1, 5, 0)).toBe('Focus meter: green, 3.5 points (1 portal, 5 more tabs)');
    expect(DE.FOCUS_SHOW_TEXT.status('grün', '3,5', 1, 5, 0)).toBe('Fokusanzeige: grün, 3,5 Punkte (1 Portal, 5 weitere Tabs)');
    expect(Object.keys(en.FOCUS_SHOW_TEXT.color)).toEqual(Object.keys(DE.FOCUS_SHOW_TEXT.color));
    expect(en.INBOX_TEXT.tab(2)).toBe('Inbox (2)');
    expect(DE.GREET_TEXT.hello.morning).toBe('Guten Morgen');
    // Code teilt diese Begriffe an „ = “ bzw. „ =“ – die Form muss auf Englisch gleich bleiben
    expect(en.TERMS.newDesk.split(' = ')[1]).toBeTruthy();
    expect(en.TERMS.pad.split(' =')[0]).toBe('Pad');
  });
});
type Fn = (...a: unknown[]) => unknown;

// V240 (NF-04 4b): Formular-Beschriftungen – Oberfläche übersetzt, Bericht bleibt deutsch
import { FORM_EN, trForm } from './formWords.en';
import * as Fk from './formKit';

describe('Formular-Beschriftungen englisch (NF-04 4b, V240)', () => {
  it('jede Beschriftung, Hilfe und Auswahl der eingebauten Felder steht im Wörterbuch', () => {
    const miss: string[] = [];
    for (const list of Object.values(Fk.FIELDS))
      for (const f of list) {
        for (const t of [f.label, f.help, ...(f.options ?? []).map((o) => o.label)])
          if (t && trForm(t) === t && FORM_EN[t] === undefined) miss.push(t);
      }
    for (const t of [Fk.GPM_D, Fk.REPORT_2020, Fk.ICB4, ...Fk.METHODS])
      // V270 (R10): auch Unterkapitel (Leitfaden), Beschriftungen und Hauptkapitel
      for (const x of [t.name, ...t.forms.map((f) => f.name), ...t.forms.flatMap((f) => f.guide ?? []), ...t.forms.flatMap((f) => [f.sub, f.caption].filter((y): y is string => !!y)), ...Object.values(t.chapters ?? {})]) if (FORM_EN[x] === undefined) miss.push(x);
    expect(miss).toEqual([]);
  });
  it('Kapitel-Namen und Belbin-Hilfen werden zusammengesetzt übersetzt, Unbekanntes bleibt', () => {
    expect(trForm('2.1 Projektsteckbrief')).toBe('2.1 Project charter');
    expect(trForm('handlungsorientiert: sorgfältig, findet Fehler, vollendet – Punkte aus dem Belbin-Test')).toBe('action-oriented: painstaking, finds errors, completes – points from the Belbin test');
    expect(trForm('Mein eigenes Feld')).toBe('Mein eigenes Feld');
  });
  it('auf Deutsch ändert die Oberfläche nichts; der Bericht liest die Vorlage', () => {
    expect(DE.FORM_WORDS.tr('Projektsteckbrief')).toBe('Projektsteckbrief');
    const f = Fk.GPM_D.forms.find((x) => x.id === 'charter')!;
    expect(Fk.columnsOf(undefined, f, false, true).map((c) => c.label)).toEqual(Fk.columnsOf(undefined, f).map((c) => c.label));
  });
});

// V241 (NF-04 Schritt 5): Hilfe – Wörterbuch je Eintrag (helpWords.en.ts), deutsch unverändert
import { HELP, HELP_RAW } from './help';
import { HELP_EN, trKeys } from './helpWords.en';

describe('Hilfe englisch (NF-04 Schritt 5, V241)', () => {
  // Texte aus terms.ts (dort schon englisch): „Name = Erklärung“ → Erklärung mit großem Anfang und Punkt (wie def/up in help.ts)
  const fromTerms = new Set<string>();
  const walk = (v: unknown) => {
    if (typeof v === 'string') {
      const x = v.replace(/^[^=]*=\s*/, '');
      const d = /[.!?]$/.test(x) ? x : `${x}.`;
      fromTerms.add(v);
      fromTerms.add(d.charAt(0).toUpperCase() + d.slice(1));
    } else if (v && typeof v === 'object' && !Array.isArray(v)) for (const w of Object.values(v)) walk(w);
  };
  for (const g of Object.values(DE)) walk(g);
  const literal = (e: { text: string }) => !fromTerms.has(e.text);
  it('jeder Eintrag steht im Wörterbuch – mit Text, Zusatz, Suchwörtern und Fragen, wo es sie gibt', () => {
    const miss: string[] = [];
    for (const e of HELP_RAW) {
      const en = HELP_EN[e.id];
      if (!en) {
        miss.push(e.id);
        continue;
      }
      if (literal(e) && !en.text) miss.push(`${e.id}.text`);
      if (e.more && !en.more) miss.push(`${e.id}.more`);
      if (e.words && !en.words) miss.push(`${e.id}.words`);
      if (e.questions && !en.questions) miss.push(`${e.id}.questions`);
    }
    expect(miss).toEqual([]);
    expect(Object.keys(HELP_EN).filter((k) => !HELP_RAW.some((e) => e.id === k))).toEqual([]);
  });
  it('englische Einträge ohne Umlaute (außer deutschen Excel-Formelnamen)', () => {
    const bad = Object.entries(HELP_EN)
      .filter(([id]) => id !== 'docs')
      .filter(([, e]) => /[äöüÄÖÜß]/.test([e.name ?? '', e.text ?? '', e.more ?? '', e.keys ?? '', ...(e.words ?? []), ...(e.questions ?? [])].join(' ')))
      .map(([id]) => id);
    expect(bad).toEqual([]);
  });
  it('Tastenkürzel ohne eigenen Eintrag werden übersetzt', () => {
    expect(trKeys('Strg/⌘+K oder /')).toBe('Ctrl/⌘+K or /');
    expect(trKeys('Alt/⌥+Umschalt+I')).toBe('Alt/⌥+Shift+I');
    expect(trKeys('▲/▼ · Mausrad')).toBe('▲/▼ · mouse wheel');
  });
  it('auf Deutsch bleibt jeder Eintrag, wie er war; Zusatz hängt am Begriffstext', () => {
    expect(DE.HELP_WORDS.tr(HELP_RAW[0])).toBe(HELP_RAW[0]);
    const l = HELP.find((e) => e.id === 'launcher')!;
    expect(l.text.endsWith('in der Suche mit „neuer Tab“ gekennzeichnet.')).toBe(true);
    expect(HELP.some((e) => 'more' in e)).toBe(false);
  });
});

import { GLOSS_KEY_EN } from './helpWords.en';
import { glossary, termKey } from './glossary';

describe('Glossar englisch (NF-04 Schritt 5, V241)', () => {
  it('jeder englische Schlüssel führt auf einen deutschen Begriff oder Hilfe-Eintrag', () => {
    const de = new Set([...glossary().map((e) => termKey(e.term)), ...HELP_RAW.map((e) => termKey(e.name))]);
    expect(Object.entries(GLOSS_KEY_EN).filter(([, v]) => !de.has(v)).map(([k]) => k)).toEqual([]);
  });
  it('auf Deutsch bleibt der Schlüssel, wie er war', () => {
    expect(termKey('Gliederung')).toBe('gliederung');
    expect(DE.GLOSS_KEY.canon('outline')).toBe('outline');
  });
});

import { TOURS, TOURS_DE } from './tour';
import { TOUR_EN } from './tourWords.en';

describe('Touren englisch (NF-04 Schritt 5, V241)', () => {
  it('jeder Eintrag im Wörterbuch gehört zu einem Schritt', () => {
    const ids = new Set(Object.entries(TOURS_DE).flatMap(([k, st]) => st.map((s) => `${k}.${s.id}`)));
    expect(Object.keys(TOUR_EN).filter((k) => !ids.has(k))).toEqual([]);
  });
  it('jeder deutsche Schritt-Titel hat eine Übersetzung (außer Namen, die gleich bleiben)', () => {
    const same = new Set(['Desk', 'Portal', 'Stack', 'View', 'Design', 'Feedback', 'Main Stage', 'Main Stage …', 'New', 'Radar', 'Layouts', 'Launcher', 'Pad', 'Sheets', 'Dock', 'Notes & Docs Desk · Task Desk · Project Desk · Source Desk']);
    const miss: string[] = [];
    for (const [k, st] of Object.entries(TOURS_DE))
      for (const s of st) if (!same.has(s.title) && !/^[0-9]/.test(s.title) && !TOUR_EN[`${k}.${s.id}`]?.title && k !== 'send') miss.push(`${k}.${s.id}`);
    expect(miss).toEqual([]);
  });
  it('englische Schritte ohne Umlaute; auf Deutsch bleiben die Touren, wie sie waren', () => {
    const bad = Object.entries(TOUR_EN).filter(([, e]) => /[äöüÄÖÜß]/.test([e.title ?? '', e.text ?? '', e.action ?? '', ...(e.list ?? [])].join(' '))).map(([k]) => k);
    expect(bad).toEqual([]);
    expect(TOURS.start.map((s) => s.title)).toEqual(TOURS_DE.start.map((s) => s.title));
  });
});

describe('Rest von NF-04 (V242)', () => {
  const E = EN as unknown as Record<string, Bag>;
  const D = DE as unknown as Record<string, Bag>;
  it('neue Gruppen lückenlos und ohne Umlaute im Englischen', () => {
    for (const g of ['COLOR_NAME_TEXT', 'BOARD_START_TEXT', 'SORT_KNOWN_TEXT', 'REST_TEXT']) {
      expect(missingTexts(D[g], E[g])).toEqual([]);
      expect(strayTexts(D[g], E[g])).toEqual([]);
    }
    const flat = JSON.stringify([E.COLOR_NAME_TEXT, E.BOARD_START_TEXT, E.SORT_KNOWN_TEXT]);
    expect(/[äöüÄÖÜß]/.test(flat)).toBe(false);
  });
  it('Farben, Board-Spalten und Vorschlags-Namen: gleiche Anzahl, Kennungen bleiben deutsch', () => {
    const c = E.COLOR_NAME_TEXT;
    expect((c.profile as string[]).length).toBe((D.COLOR_NAME_TEXT.profile as string[]).length);
    expect(Object.keys(c.tag as Bag)).toEqual(Object.keys(D.COLOR_NAME_TEXT.tag as Bag));
    expect((E.BOARD_START_TEXT.start as string[]).length).toBe(3);
    expect(Object.keys(E.SORT_KNOWN_TEXT)).toEqual(Object.keys(D.SORT_KNOWN_TEXT));
  });
  it('englische Fehlertexte, Ansagen und Kontrast mit Punkt statt Komma', () => {
    const R = E.REST_TEXT as Record<string, (...a: unknown[]) => string>;
    expect(R.contrastWeak(3.24, 'in dark mode')).toBe('Weak contrast (3.2 : 1) – text in this colour is hard to read in dark mode.');
    expect((DE.REST_TEXT.contrastWeak as (r: number, w: string) => string)(3.24, 'im dunklen Modus')).toBe('Schwacher Kontrast (3,2 : 1) – Schrift in dieser Farbe ist im dunklen Modus schwer lesbar.');
    expect(DE.REST_TEXT.contrastWhere.other('Windows 2000')).toBe('im Windows-2000-Design');
    expect(R.portalSaid(2, 4, 'Mail', ', 3 tabs, visible Inbox')).toBe('Portal 2 of 4: “Mail”, 3 tabs, visible Inbox');
  });
});

describe('Begrüßungs-Katalog englisch (V243)', () => {
  const E = EN as unknown as Record<string, Bag>;
  const D = DE as unknown as Record<string, Bag>;
  const W = DE.WELCOME_DESC_TEXT;
  it('Gruppe lückenlos, ohne Umlaute im Englischen, Schlüssel = Ids im Katalog', () => {
    expect(missingTexts(D.WELCOME_DESC_TEXT, E.WELCOME_DESC_TEXT)).toEqual([]);
    expect(strayTexts(D.WELCOME_DESC_TEXT, E.WELCOME_DESC_TEXT)).toEqual([]);
    expect(Object.keys(W.where)).toEqual([...REGIONAL, ...INTERNATIONAL].map((g) => g.id));
    expect(Object.keys(W.from)).toEqual(QUOTES.map((q) => q.id));
    expect(Object.keys(W.fits)).toEqual(QUOTES.map((q) => q.id));
    const flat = JSON.stringify([E.WELCOME_DESC_TEXT.where, E.WELCOME_DESC_TEXT.from, E.WELCOME_DESC_TEXT.fits]);
    expect(/[äöüÄÖÜß]/.test(flat.replace(/Württemberg/g, ''))).toBe(false);
  });
  it('Katalog liest die Beschreibungen aus terms.ts; Grüße und Sprüche bleiben Inhalt', () => {
    expect(REGIONAL[0].where).toBe('Hamburg, Bremen, Schleswig-Holstein, nördl. Niedersachsen');
    expect(QUOTES.find((q) => q.id === 'vietnam')?.fits).toBe('bis 11 Uhr');
    expect(REGIONAL[0].text).toBe('Moin, {Name}!');
    expect(hoursText([11, 14])).toBe('11–14 Uhr');
    expect(hoursText()).toBe('');
    const h = (E.WELCOME_DESC_TEXT as Record<string, (a: number, b: number) => string>).hours;
    expect(h(11, 14)).toBe('11:00–14:00');
  });
});
