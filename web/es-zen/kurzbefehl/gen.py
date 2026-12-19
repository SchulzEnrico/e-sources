"""A388/A394: baut den Kurzbefehl „ES-zen Werte“ aus der Vorlage (vorlage.plist, am iPhone gebaut und entpackt – funktionierte am 19.12. 08:51).
Aufruf: python3 gen.py vorlage.plist "ES-zen Werte unsigniert.shortcut" – danach am Mac signieren: Doppelklick auf „signieren.command“
(führt aus: shortcuts sign --mode anyone …) – die signierte Datei liegt dann in ../public/ES-zen-Werte.shortcut (online unter …/es-zen/ES-zen-Werte.shortcut).

A394 (Enrico 19.12. 12:44–13:15: Zwischenablage blieb leer): Ohne Variablen gebaut, genau wie die Vorlage – je Typ Suchen › Wiederholen › Text,
am Ende ein Text, der die drei „Wiederholungsergebnisse“ untereinander setzt, und der kommt in die Zwischenablage. Keine Mitteilung (ES-zen öffnet
„Werte aus Health“ beim Zurückkommen von selbst).
Typen ohne je eine Messung in Apple Health lassen den Kurzbefehl abbrechen („Keine Messungen gefunden“) – nur aufnehmen, was gemessen wird.
Der Zeitfilter „in den letzten 7 Tagen“ muss bleiben: ohne ihn kamen am 19.12. nur Leerzeilen (Health liefert bei „Neueste zuerst“ ohne Zeitraum nichts).
Namen der Typen sind die internen englischen von Apple (so speichert sie auch das iPhone, siehe vorlage.plist)."""
import plistlib, uuid, copy, sys
src = plistlib.load(open(sys.argv[1], 'rb'))
U = lambda: str(uuid.uuid4()).upper()
OBJ = '\ufffc'
def u16(s): return len(s.encode('utf-16-le')) // 2
# (Typ in Health, Wort am Zeilenanfang, Anzahl)
TYPES = [
  ('Heart Rate', 'Herzfrequenz', 10),
  ('Resting Heart Rate', 'Ruheherzfrequenz', 3),
  ('Oxygen Saturation', 'Blutsauerstoff', 5),
]
A = src['WFWorkflowActions']
find0, rep0, text0, end0 = A[0], A[1], A[2], A[3]
acts = []; ends = []
for typ, word, n in TYPES:
    fid, gid, tid, eid = U(), U(), U(), U()
    f = copy.deepcopy(find0); p = f['WFWorkflowActionParameters']; p['UUID'] = fid
    tpl = p['WFContentItemFilter']['Value']['WFActionParameterFilterTemplates']
    tpl[0]['Values']['Enumeration']['Value'] = typ; del tpl[2:]  # A394: Filter „Startdatum in den letzten 7 Tagen“ aus der Vorlage bleibt – ohne ihn liefert Health dem Kurzbefehl nichts (Enrico 19.12. 13:47)
    p['WFContentItemLimitNumber'] = float(n)
    acts.append(f)
    r = copy.deepcopy(rep0); rp = r['WFWorkflowActionParameters']; rp['GroupingIdentifier'] = gid; rp['WFInput']['Value']['OutputUUID'] = fid
    acts.append(r)
    t = copy.deepcopy(text0); tp = t['WFWorkflowActionParameters']; tp['UUID'] = tid
    v = tp['WFTextActionText']['Value']; old = v['string']; head = old.split(';')[0]
    s = word + old[len(head):]; shift = u16(word) - u16(head)
    v['attachmentsByRange'] = {'{%d, 1}' % (int(k.strip('{}').split(',')[0]) + shift): x for k, x in v['attachmentsByRange'].items()}
    v['string'] = s
    acts.append(t)
    e = copy.deepcopy(end0); ep = e['WFWorkflowActionParameters']; ep['GroupingIdentifier'] = gid; ep['UUID'] = eid
    acts.append(e); ends.append(eid)
# Alles untereinander: ein Text mit den drei Wiederholungsergebnissen (Listen werden zeilenweise eingesetzt)
s = ''; att = {}
for i, eid in enumerate(ends):
    if i: s += '\n'
    att['{%d, 1}' % u16(s)] = {'OutputName': 'Wiederholungsergebnisse', 'OutputUUID': eid, 'Type': 'ActionOutput'}; s += OBJ
all_id = U()
acts.append({'WFWorkflowActionIdentifier': 'is.workflow.actions.gettext', 'WFWorkflowActionParameters': {'UUID': all_id,
    'WFTextActionText': {'Value': {'attachmentsByRange': att, 'string': s}, 'WFSerializationType': 'WFTextTokenString'}}})
clip = copy.deepcopy(A[5]); cp = clip['WFWorkflowActionParameters']; cp['UUID'] = U()
cp['WFInput']['Value'] = {'OutputName': 'Text', 'OutputUUID': all_id, 'Type': 'ActionOutput'}
acts.append(clip)
out = dict(src); out['WFWorkflowActions'] = acts
plistlib.dump(out, open(sys.argv[2], 'wb'), fmt=plistlib.FMT_BINARY)
print(len(acts), 'Aktionen')
for a in acts:
    if a['WFWorkflowActionIdentifier'].endswith('gettext'): v = a['WFWorkflowActionParameters']['WFTextActionText']['Value']; print(repr(v['string']), sorted(v['attachmentsByRange']))
