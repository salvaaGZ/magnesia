#!/usr/bin/env python3
"""Crea el atajo «Salud a Magnesia» para el iPhone.

Lee la app Salud, monta un texto con una línea por dato y lo copia en el portapapeles
(solo en el iPhone, sin pasar a otros dispositivos). No usa internet.

  magnesia-salud 1
  kg<TAB>2026-12-30<TAB>82,4<TAB>kg
  sleep<TAB>2026-12-29 23:41:10<TAB>2026-12-30 00:12:40<TAB>Esencial
  fin

Los nombres de los tipos son los internos de Apple (van en inglés aunque el iPhone esté en español).
"""
import os, plistlib, subprocess, sys, uuid

NAME = 'Salud a Magnesia'
DAILY = [('kg', 'Weight', 90), ('fat', 'Body Fat Percentage', 90), ('kcal', 'Active Calories', 30), ('steps', 'Steps', 30), ('hr', 'Resting Heart Rate', 30)]
SLEEP_DAYS = 7
uid = lambda: str(uuid.uuid4()).upper()
act = lambda i, p: {'WFWorkflowActionIdentifier': 'is.workflow.actions.' + i, 'WFWorkflowActionParameters': p}
pid = lambda a: a['WFWorkflowActionParameters']['UUID']
ref = lambda u, n: {'Value': {'OutputUUID': u, 'Type': 'ActionOutput', 'OutputName': n}, 'WFSerializationType': 'WFTextTokenAttachment'}
ITEM = {'Value': {'Type': 'Variable', 'VariableName': 'Repeat Item'}, 'WFSerializationType': 'WFTextTokenAttachment'}


def text(parts):
    s, at = '', {}
    for p in parts:
        if isinstance(p, str): s += p
        else: at['{%d, 1}' % len(s)] = {'OutputUUID': p[0], 'Type': 'ActionOutput', 'OutputName': p[1]}; s += '\ufffc'
    return {'Value': {'string': s, **({'attachmentsByRange': at} if at else {})}, 'WFSerializationType': 'WFTextTokenString'}


def find(label, days, daily):
    row = lambda op, prop, vals: {'Bounded': True, 'Operator': op, 'Property': prop, 'Removable': False, 'Values': vals}
    p = {'UUID': uid(), 'WFContentItemFilter': {'Value': {
        'WFActionParameterFilterPrefix': 1, 'WFContentPredicateBoundedDate': False,
        'WFActionParameterFilterTemplates': [
            row(4, 'Type', {'Enumeration': {'Value': label, 'WFSerializationType': 'WFStringSubstitutableState'}}),
            row(1001, 'Start Date', {'Number': days, 'Unit': 16})]}, 'WFSerializationType': 'WFContentPredicateTableTemplate'},
        'WFContentItemSortProperty': 'Start Date', 'WFContentItemSortOrder': 'Oldest First',
        'WFContentItemLimitEnabled': False, 'WFHKSampleFilteringFillMissing': False}
    if daily: p['WFHKSampleFilteringGroupBy'] = 'Day'
    return act('filter.health.quantity', p)


def detail(name): return act('properties.health.quantity', {'UUID': uid(), 'CustomOutputName': name, 'WFContentItemPropertyName': name, 'WFInput': ITEM})
def fdate(a, name, pat): return act('format.date', {'UUID': uid(), 'WFDate': text([(pid(a), name)]), 'WFDateFormatStyle': 'Custom', 'WFDateFormat': pat, 'WFTimeFormatStyle': 'Short'})


def block(key, label, days, daily):
    f, group, end = find(label, days, daily), uid(), uid()
    a = detail('Start Date')
    if daily:
        af, v, u = fdate(a, 'Start Date', 'yyyy-MM-dd'), detail('Value'), detail('Unit')
        inner = [a, af, v, u, act('gettext', {'UUID': uid(), 'WFTextActionText': text([key, '\t', (pid(af), 'Formatted Date'), '\t', (pid(v), 'Value'), '\t', (pid(u), 'Unit')])})]
    else:
        pat = 'yyyy-MM-dd HH:mm:ss'; b = detail('End Date'); af, bf, v = fdate(a, 'Start Date', pat), fdate(b, 'End Date', pat), detail('Value')
        inner = [a, af, b, bf, v, act('gettext', {'UUID': uid(), 'WFTextActionText': text([key, '\t', (pid(af), 'Formatted Date'), '\t', (pid(bf), 'Formatted Date'), '\t', (pid(v), 'Value')])})]
    src = {'Value': {'OutputUUID': pid(f), 'Type': 'ActionOutput', 'OutputName': 'Health Samples', 'Aggrandizements': [{'CoercionItemClass': 'WFHKSampleContentItem', 'Type': 'WFCoercionVariableAggrandizement'}]}, 'WFSerializationType': 'WFTextTokenAttachment'}
    c = act('text.combine', {'UUID': uid(), 'WFTextSeparator': 'New Lines', 'text': ref(end, 'Repeat Results')})
    return [f, act('repeat.each', {'GroupingIdentifier': group, 'WFControlFlowMode': 0, 'WFInput': src}), *inner,
            act('repeat.each', {'GroupingIdentifier': group, 'WFControlFlowMode': 2, 'UUID': end}), c], pid(c)


def build():
    acts, parts = [act('comment', {'WFCommentActionText': 'Lee la app Salud y copia los datos para Magnesia. No usa internet: se quedan en este iPhone. Al terminar, abre Magnesia y toca «Traer de Salud».'})], ['magnesia-salud 1\n']
    for k, l, d in DAILY: a, r = block(k, l, d, True); acts += a; parts += [(r, 'Combined Text'), '\n']
    a, r = block('sleep', 'Sleep', SLEEP_DAYS, False); acts += a; parts += [(r, 'Combined Text'), '\nfin']
    body = act('gettext', {'UUID': uid(), 'WFTextActionText': text(parts)})
    acts += [body, act('setclipboard', {'UUID': uid(), 'WFInput': ref(pid(body), 'Text'), 'WFLocalOnly': True}),
             act('alert', {'UUID': uid(), 'WFAlertActionTitle': 'Datos copiados', 'WFAlertActionMessage': 'Abre Magnesia, entra en Progreso, Salud, y toca «Traer de Salud».', 'WFAlertActionCancelButtonShown': False})]
    return {'WFWorkflowActions': acts, 'WFWorkflowClientVersion': '3100.0.4.2', 'WFWorkflowMinimumClientVersion': 900, 'WFWorkflowMinimumClientVersionString': '900',
            'WFWorkflowIcon': {'WFWorkflowIconStartColor': 4282601983, 'WFWorkflowIconGlyphNumber': 59843}, 'WFWorkflowImportQuestions': [], 'WFWorkflowTypes': [], 'WFQuickActionSurfaces': [],
            'WFWorkflowHasOutputFallback': False, 'WFWorkflowHasShortcutInputVariables': False, 'WFWorkflowInputContentItemClasses': [],
            'WFWorkflowNoInputBehavior': {'Name': 'WFWorkflowNoInputBehaviorShowError', 'Parameters': {}}}


def check(w):
    """Cada referencia apunta a una acción anterior y cada bucle se abre y se cierra."""
    seen, open_ = set(), []
    def refs(o):
        if isinstance(o, dict):
            if 'OutputUUID' in o: yield o['OutputUUID']
            for v in o.values(): yield from refs(v)
        elif isinstance(o, list):
            for v in o: yield from refs(v)
    for a in w['WFWorkflowActions']:
        p = a['WFWorkflowActionParameters']
        for r in refs(p): assert r in seen, (a['WFWorkflowActionIdentifier'], r)
        if a['WFWorkflowActionIdentifier'].endswith('repeat.each'):
            if p['WFControlFlowMode'] == 0: open_.append(p['GroupingIdentifier'])
            else: assert open_.pop() == p['GroupingIdentifier']
        if 'UUID' in p: assert p['UUID'] not in seen; seen.add(p['UUID'])
    assert not open_; return len(w['WFWorkflowActions'])


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__)); tmp = os.path.join(sys.argv[1], NAME + '.shortcut'); out = os.path.join(here, NAME + '.shortcut')
    w = build(); print(check(w), 'acciones, referencias correctas')
    with open(tmp, 'wb') as f: plistlib.dump(w, f, fmt=plistlib.FMT_BINARY)
    r = subprocess.run(['shortcuts', 'sign', '--mode', 'anyone', '--input', tmp, '--output', out], capture_output=True, text=True, timeout=60)
    print('firma', r.returncode, r.stderr.strip()[:300]); sys.exit(r.returncode)
