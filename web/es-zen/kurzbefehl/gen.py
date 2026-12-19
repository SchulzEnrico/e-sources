"""A388: baut den Kurzbefehl „ES-zen Werte“ aus der Vorlage (vorlage.plist, am iPhone gebaut und entpackt).
Aufruf: python3 gen.py vorlage.plist "ES-zen Werte unsigniert.shortcut" – danach am Mac:
shortcuts sign --mode anyone --input "ES-zen Werte unsigniert.shortcut" --output "ES-zen Werte.shortcut"
Typen ohne je eine Messung in Apple Health lassen den Kurzbefehl abbrechen („Keine Messungen gefunden“) – nur aufnehmen, was gemessen wird.
Namen der Typen sind die englischen von Apple (z. B. „Systolic Blood Pressure“)."""
import plistlib, uuid, copy, sys
src = plistlib.load(open(sys.argv[1], 'rb'))
U = lambda: str(uuid.uuid4()).upper()
OBJ = '\ufffc'
def u16(s): return len(s.encode('utf-16-le')) // 2
# (Typ in Health, Wort am Zeilenanfang, Anzahl, Einheit mitschicken)
TYPES = [
  ('Heart Rate', 'Herzfrequenz', 10, False),
  ('Resting Heart Rate', 'Ruheherzfrequenz', 3, False),
  ('Oxygen Saturation', 'Blutsauerstoff', 5, False),
]
find0 = src['WFWorkflowActions'][0]
start_date = copy.deepcopy(find0['WFWorkflowActionParameters']['WFContentItemFilter']['Value']['WFActionParameterFilterTemplates'][1])
iso = {'Type': 'WFDateFormatVariableAggrandizement', 'WFDateFormatStyle': 'ISO 8601', 'WFISO8601IncludeTime': True}
def var(props=None, extra=None):
    v = {'Type': 'Variable', 'VariableName': 'Repeat Item'}
    ag = []
    if props: ag.append({'PropertyName': props, 'Type': 'WFPropertyVariableAggrandizement'})
    if extra: ag.append(extra)
    if ag: v['Aggrandizements'] = ag
    return v
acts = []
for typ, word, n, unit in TYPES:
    fid, gid, tid = U(), U(), U()
    f = copy.deepcopy(find0); p = f['WFWorkflowActionParameters']; p['UUID'] = fid
    tpl = p['WFContentItemFilter']['Value']['WFActionParameterFilterTemplates']
    tpl[0]['Values']['Enumeration']['Value'] = typ; del tpl[1:]
    p['WFContentItemLimitNumber'] = float(n)
    acts.append(f)
    acts.append({'WFWorkflowActionIdentifier': 'is.workflow.actions.repeat.each', 'WFWorkflowActionParameters': {
        'GroupingIdentifier': gid, 'WFControlFlowMode': 0,
        'WFInput': {'Value': {'OutputName': 'Health-Messungen', 'OutputUUID': fid, 'Type': 'ActionOutput'}, 'WFSerializationType': 'WFTextTokenAttachment'}}})
    s = word + '; '; att = {}
    att['{%d, 1}' % u16(s)] = var(); s += OBJ
    if unit:
        s += ' '; att['{%d, 1}' % u16(s)] = var('Unit'); s += OBJ
    s += '; '; att['{%d, 1}' % u16(s)] = var('Start Date', iso); s += OBJ
    acts.append({'WFWorkflowActionIdentifier': 'is.workflow.actions.gettext', 'WFWorkflowActionParameters': {'UUID': tid,
        'WFTextActionText': {'Value': {'attachmentsByRange': att, 'string': s}, 'WFSerializationType': 'WFTextTokenString'}}})
    acts.append({'WFWorkflowActionIdentifier': 'is.workflow.actions.appendvariable', 'WFWorkflowActionParameters': {'WFVariableName': 'Werte',
        'WFInput': {'Value': {'OutputName': 'Text', 'OutputUUID': tid, 'Type': 'ActionOutput'}, 'WFSerializationType': 'WFTextTokenAttachment'}}})
    acts.append({'WFWorkflowActionIdentifier': 'is.workflow.actions.repeat.each', 'WFWorkflowActionParameters': {'GroupingIdentifier': gid, 'UUID': U(), 'WFControlFlowMode': 2}})
cid = U()
acts.append({'WFWorkflowActionIdentifier': 'is.workflow.actions.text.combine', 'WFWorkflowActionParameters': {'UUID': cid,
    'text': {'Value': {'Type': 'Variable', 'VariableName': 'Werte'}, 'WFSerializationType': 'WFTextTokenAttachment'}}})
acts.append({'WFWorkflowActionIdentifier': 'is.workflow.actions.setclipboard', 'WFWorkflowActionParameters': {'UUID': U(),
    'WFInput': {'Value': {'OutputName': 'Kombinierter Text', 'OutputUUID': cid, 'Type': 'ActionOutput'}, 'WFSerializationType': 'WFTextTokenAttachment'}}})
tok = lambda t: {'Value': {'attachmentsByRange': {}, 'string': t}, 'WFSerializationType': 'WFTextTokenString'}
acts.append({'WFWorkflowActionIdentifier': 'is.workflow.actions.notification', 'WFWorkflowActionParameters': {'UUID': U(),
    'WFNotificationActionTitle': tok('ES-zen'), 'WFNotificationActionSound': False,
    'WFNotificationActionBody': tok('Werte bereit – zurück zu ES-zen und „Einfügen“ tippen.')}})
out = dict(src); out['WFWorkflowActions'] = acts
out['WFWorkflowTypes'] = ['WFWorkflowTypeShowInSearch']
plistlib.dump(out, open(sys.argv[2], 'wb'), fmt=plistlib.FMT_BINARY)
print(len(acts), 'Aktionen')
for a in acts:
    if a['WFWorkflowActionIdentifier'].endswith('gettext'): print(repr(a['WFWorkflowActionParameters']['WFTextActionText']['Value']['string']), list(a['WFWorkflowActionParameters']['WFTextActionText']['Value']['attachmentsByRange']))
