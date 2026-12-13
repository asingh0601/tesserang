"""One-off: rewrites `import { ... } from 'tesserang'` in the given roots so names that now live in a secondary entry point
(tesserang/editors, tesserang/data, ...) are imported from it. Usage: python3 tools/rewrite-entry-imports.py <dir> [<dir> ...]"""
import os, re, sys

ROOT = 'projects/tesserang'
ENTRIES = ['editors', 'chat', 'messaging', 'data', 'planning', 'viz', 'media', 'files', 'diagrams', 'geo', 'blocks', 'payments', 'forms']

DECL = re.compile(r'^export\s+(?:declare\s+)?(?:abstract\s+)?(?:const\s+enum|class|interface|type|enum|const|function\*?|let|var)\s+([A-Za-z_$][\w$]*)', re.M)
LIST = re.compile(r'^export\s+(?:type\s+)?\{([^}]*)\}', re.M)

def names_of(path):
    s = open(path, encoding='utf-8').read()
    out = set(DECL.findall(s))
    for m in LIST.finditer(s):
        for part in m.group(1).split(','):
            part = part.strip()
            if not part:
                continue
            part = re.sub(r'^type\s+', '', part)
            out.add(part.split(' as ')[-1].strip())
    return out

owner = {}
for e in ENTRIES:
    base = f'{ROOT}/{e}/src'
    for root, _, files in os.walk(base):
        for fn in files:
            if fn.endswith('.ts') and not fn.endswith('.spec.ts'):
                for n in names_of(os.path.join(root, fn)):
                    owner.setdefault(n, e)

IMP = re.compile(r"import\s+(type\s+)?\{([^}]*)\}\s+from\s+'tesserang'\s*;?")

def fix(text):
    def sub(m):
        type_kw = m.group(1) or ''
        items = [x.strip() for x in m.group(2).split(',') if x.strip()]
        groups = {}
        for it in items:
            bare = re.sub(r'^type\s+', '', it).split(' as ')[0].strip()
            groups.setdefault(owner.get(bare), []).append(it)
        if set(groups) == {None}:
            return m.group(0)
        lines = []
        for e in [None] + ENTRIES:
            if e in groups:
                pkg = 'tesserang' if e is None else f'tesserang/{e}'
                lines.append(f"import {type_kw}{{ {', '.join(groups[e])} }} from '{pkg}';")
        return '\n'.join(lines)
    return IMP.sub(sub, text)

changed = 0
for d in sys.argv[1:]:
    for root, _, files in os.walk(d):
        if 'node_modules' in root:
            continue
        for fn in files:
            if fn.endswith('.ts'):
                p = os.path.join(root, fn)
                s = open(p, encoding='utf-8').read()
                n = fix(s)
                if n != s:
                    open(p, 'w', encoding='utf-8', newline='\n').write(n)
                    changed += 1
print('files changed:', changed, 'names mapped:', len(owner))
