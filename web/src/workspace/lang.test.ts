import { describe, expect, it } from 'vitest';
import * as DE from './terms';
import { EN } from './terms.en';
import { LOCALE, deviceLang, missingTexts, overlay, strayTexts, uiLang } from './lang';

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
    const done = ['LANG_TEXT', 'DESIGN_TEXT', 'DIALOG_TEXT', 'WIDTH_TEXT', 'TINT_TEXT', 'DESK_LOOK_TEXT', 'GROUP_TEXT', 'TOPBAR_TEXT', 'MENU_TEXT', 'SETTINGS_TEXT', 'WHEEL_TEXT', 'DISPLAY_TEXT', 'SCREEN_TEXT', 'LOOK_TEXT', 'FOCUS_SHOW_TEXT', 'DESK_PROJECT_TEXT', 'GREET_TEXT', 'PICKER_TEXT', 'SYNC_TEXT', 'PLAN_TEXT', 'NT_TEXT', 'INBOX_TEXT', 'NEW_TEXT', 'CLOCK_TEXT', 'SAMPLE_REFRESH_TEXT', 'PAD_TEXT', 'NOTE_TEXT', 'DOCK_TEXT', 'PAD_STAGE_TEXT', 'EXPLAIN_TEXT', 'LIB_TEXT', 'SOURCE_FORM_TEXT', 'ORIGIN_TEXT', 'BULK_TEXT', 'LINK_CHECK_TEXT', 'SOURCE_OPEN_TEXT', 'SOURCE_SUGGEST_TEXT', 'CATEGORY_TEXT', 'CATEGORY_ICON_LABEL', 'IMPORT_BM_TEXT', 'SORT_HELP_TEXT', 'SORT_OWN_TEXT', 'PAUSE_TEXT', 'PORTAL_SHOW_TEXT', 'RELOAD_TEXT', 'OVERFLOW_TEXT', 'ZOOM_TEXT', 'STAGE_TEXT', 'ARRANGE_TEXT', 'PORTAL_HEAD_TEXT', 'LAUNCHER_TEXT', 'STACK_BAR_TEXT', 'FOOT_TEXT', 'SHEET_TEXT', 'DRAFT_TEXT', 'DUE_TEXT', 'TAG_TEXT', 'STAR_TEXT', 'NOTES_LAYOUT_TEXT', 'TASK_LAYOUT_TEXT', 'DESK_LAYOUT_TEXT', 'CASE_TEXT', 'AUDIO_TEXT', 'NOTE_DOCS_TEXT', 'COCKPIT_TEXT', 'VOICE_TEXT', 'INK_TEXT', 'RADAR_TEXT', 'DESK_NAME_TEXT', 'SEARCH_ROW_TEXT', 'SEARCH_TEXT', 'PROJECT_SEARCH_TEXT', 'DESK_GONE_TEXT', 'WEB_TEXT', 'DOC_TEXT', 'KIT_TEXT', 'TERMS', 'GLOSS_TIP', 'RULER_TEXT', 'F6_TEXT', 'TRANSFER_TEXT', 'SLOT_FILE_TEXT', 'NOTES_TREE_TEXT', 'DESK_MODE_TEXT', 'VIEW_TEXT', 'PHONE_PAD_TEXT', 'SOLO_PICK_TEXT', 'MORE_TEXT', 'SAMPLE_TEXT', 'LAYOUT_UNDO_TEXT', 'TRELLO_EXTRAS_TEXT', 'PROJECTS_TEXT', 'PSP_TEXT', 'GANTT_TEXT', 'NET_TEXT', 'RES_TEXT', 'PERSONS_TEXT', 'WORKPAD_TEXT', 'EMPTY_PICK_TEXT', 'FORMS_TEXT', 'STEER_TEXT', 'SCRUM_TEXT', 'DECISION_TEXT', 'PROJECT_FIELD_TEXT', 'PROJECT_KANBAN_TEXT', 'COVER_SHEET_TEXT', 'CONTENTS_TEXT', 'SOURCE_MAP_TEXT', 'MEDIA_TEXT', 'PERSON_TEXT', 'FOCUS_TEXT', 'TIME_TEXT', 'EXCHANGE_TEXT', 'RESYNC_TEXT', 'PROJECT_FEEDBACK_TEXT', 'OUTLINE_TEXT', 'LAYOUT_TEXT', 'PAPER_TEXT', 'DOC_SHEET_TEXT', 'TERM_EXAMPLE', 'KANBAN_TEXT', 'CHECK_TEXT', 'COVER_TEXT', 'VOTE_TEXT', 'COL_LOOK_TEXT', 'MIRROR_TEXT', 'FILTER_TEXT', 'KVIEW_TEXT', 'TL_TEXT', 'STATS_TEXT', 'KANBAN_MORE_TEXT', 'MATRIX_TEXT', 'BOARD_TPL_TEXT', 'BTN_TEXT', 'REMIND_TEXT', 'WATCH_TEXT', 'FIELD_TEXT', 'COMMENT_TEXT', 'NOTES_COCKPIT_TEXT', 'TASKS_TEXT', 'TASK_STAGE_TEXT', 'RULES_TEXT', 'RULE_SET_TEXT', 'FEEDBACK_TEXT', 'FEEDBACK_COCKPIT_TEXT', 'FEEDBACK_CARD_TEXT', 'FOCUS_TIMER_TEXT', 'TIMERS_TEXT', 'WELCOME_TEXT', 'SEND_TEXT', 'JACKPOT_TEXT', 'DEV_TEXT', 'INSPECT_TEXT', 'TRANSFER_PICK_TEXT', 'WHEEL_ORDER_TEXT', 'SOURCE_LINK_TEXT', 'MOBILE_TEXT', 'ARBZG_TEXT', 'STAMP_LABEL', 'SHEET_NAME_TEXT', 'ENTRY_KIND_TEXT', 'PIC_TEXT', 'ABBREV_TEXT', 'FEEDBACK_LABEL_TEXT', 'APP_TEXT', 'FIXED_TEXT', 'FORM_WORDS'];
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
    expect(en.FOCUS_SHOW_TEXT.status('green', '3.5', 1, 5)).toBe('Focus meter: green, 3.5 points (1 portal, 5 more tabs)');
    expect(DE.FOCUS_SHOW_TEXT.status('grün', '3,5', 1, 5)).toBe('Fokusanzeige: grün, 3,5 Punkte (1 Portal, 5 weitere Tabs)');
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
      for (const x of [t.name, ...t.forms.map((f) => f.name), ...t.forms.flatMap((f) => f.guide ?? [])]) if (FORM_EN[x] === undefined) miss.push(x);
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
