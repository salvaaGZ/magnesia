#!/usr/bin/env python3
"""Crea el atajo «Salud a Magnesia» para el iPhone.

Lee la app Salud, monta un texto con una línea por dato y lo copia en el portapapeles
(solo en el iPhone, sin pasar a otros dispositivos). No usa internet.

  magnesia-salud 2
  =kg              un bloque por tipo de dato
  :d               fechas, una por línea
  2026-12-30T00:00:00+01:00
  :v               valores, en el mismo orden (:e es el final de cada tramo de sueño, :u la unidad)
  82,4
  fin

No recorre las muestras una a una: pide cada detalle de la lista entera, y así son unas 30 acciones
en total haya los datos que haya. Con bucles eran miles y el iPhone se quedaba pensando.

Los nombres de los tipos son los internos de Apple (van en inglés aunque el iPhone esté en español).
"""
import os, plistlib, subprocess, sys, uuid

NAME = 'Salud a Magnesia'
TYPES = [('kg', 'Weight', 90), ('fat', 'Body Fat Percentage', 90), ('hr', 'Resting Heart Rate', 30), ('sleep', 'Sleep', 7), ('steps', 'Steps', 30), ('kcal', 'Active Calories', 30)]
ISO = {'Type': 'WFDateFormatVariableAggrandizement', 'WFDateFormatStyle': 'ISO 8601', 'WFISO8601IncludeTime': True}
uid = lambda: str(uuid.uuid4()).upper()
act = lambda i, p: {'WFWorkflowActionIdentifier': 'is.workflow.actions.' + i, 'WFWorkflowActionParameters': p}
pid = lambda a: a['WFWorkflowActionParameters']['UUID']
ref = lambda u, n: {'Value': {'OutputUUID': u, 'Type': 'ActionOutput', 'OutputName': n}, 'WFSerializationType': 'WFTextTokenAttachment'}


def text(parts):
    s, at = '', {}
    for p in parts:
        if isinstance(p, str): s += p
        else: at['{%d, 1}' % len(s)] = {'OutputUUID': p[0], 'Type': 'ActionOutput', 'OutputName': p[1], **({'Aggrandizements': [ISO]} if len(p) > 2 else {})}; s += '\ufffc'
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


def detail(f, name): return act('properties.health.quantity', {'UUID': uid(), 'WFContentItemPropertyName': name, 'WFInput': ref(pid(f), 'Health Samples')})


def block(key, label, days, daily):
    f, parts, acts = find(label, days, daily), ['=' + key + '\n'], []
    for tag, name in [('d', 'Start Date'), ('v', 'Value'), ('u', 'Unit')] if daily else [('d', 'Start Date'), ('e', 'End Date'), ('v', 'Value')]:
        a = detail(f, name); acts.append(a)
        parts += [':' + tag + '\n', (pid(a), name, 'iso') if 'Date' in name else (pid(a), name), '\n']
    return [f, *acts], parts


def build():
    acts = [act('comment', {'WFCommentActionText': 'Lee la app Salud y copia los datos para Magnesia. No usa internet: se quedan en este iPhone. Al terminar, abre Magnesia y toca «Traer de Salud».'})]
    parts = ['magnesia-salud 2\n']
    def copy(end):
        body = act('gettext', {'UUID': uid(), 'WFTextActionText': text(parts + [end])})
        return [body, act('setclipboard', {'UUID': uid(), 'WFInput': ref(pid(body), 'Text'), 'WFLocalOnly': True})]
    for i, (k, l, d) in enumerate(TYPES):
        a, p = block(k, l, d, k != 'sleep'); acts += a; parts += p
        # copia lo ligero antes de pedir lo pesado: si algo se atasca, eso ya se puede traer
        if i == 2: acts += copy('')
    acts += copy('fin')
    acts.append(act('alert', {'UUID': uid(), 'WFAlertActionTitle': 'Datos copiados', 'WFAlertActionMessage': 'Abre Magnesia, entra en Progreso, Salud, y toca «Traer de Salud».', 'WFAlertActionCancelButtonShown': False}))
    return {'WFWorkflowActions': acts, 'WFWorkflowClientVersion': '3100.0.4.2', 'WFWorkflowMinimumClientVersion': 900, 'WFWorkflowMinimumClientVersionString': '900',
            'WFWorkflowIcon': {'WFWorkflowIconStartColor': 4282601983, 'WFWorkflowIconGlyphNumber': 59843}, 'WFWorkflowImportQuestions': [], 'WFWorkflowTypes': [], 'WFQuickActionSurfaces': [],
            'WFWorkflowHasOutputFallback': False, 'WFWorkflowHasShortcutInputVariables': False, 'WFWorkflowInputContentItemClasses': [],
            'WFWorkflowNoInputBehavior': {'Name': 'WFWorkflowNoInputBehaviorShowError', 'Parameters': {}}}


def check(w):
    """Cada referencia apunta a una acción anterior."""
    seen = set()
    def refs(o):
        if isinstance(o, dict):
            if 'OutputUUID' in o: yield o['OutputUUID']
            for v in o.values(): yield from refs(v)
        elif isinstance(o, list):
            for v in o: yield from refs(v)
    for a in w['WFWorkflowActions']:
        p = a['WFWorkflowActionParameters']
        for r in refs(p): assert r in seen, (a['WFWorkflowActionIdentifier'], r)
        if 'UUID' in p: assert p['UUID'] not in seen; seen.add(p['UUID'])
    return len(w['WFWorkflowActions'])


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__)); tmp = os.path.join(sys.argv[1], NAME + '.shortcut'); out = os.path.join(here, NAME + '.shortcut')
    w = build(); print(check(w), 'acciones, referencias correctas')
    with open(tmp, 'wb') as f: plistlib.dump(w, f, fmt=plistlib.FMT_BINARY)
    r = subprocess.run(['shortcuts', 'sign', '--mode', 'anyone', '--input', tmp, '--output', out], capture_output=True, text=True, timeout=60)
    print('firma', r.returncode, r.stderr.strip()[:300]); sys.exit(r.returncode)
