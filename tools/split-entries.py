"""One-off migration: moves heavy component folders from projects/tesserang/src/lib/<folder> into secondary entry points
projects/tesserang/<entry>/src/<folder>, rewrites imports, and writes each entry's public-api.ts.
Run from the repository root: python3 tools/split-entries.py [--dry]"""
import json, os, re, shutil, sys

ROOT = 'projects/tesserang'
LIB = f'{ROOT}/src/lib'
DRY = '--dry' in sys.argv

ENTRIES = {
    'editors': ['rich-text-editor', 'markdown-editor', 'code-editor', 'file-preview', 'comment-editor', 'changelog'],
    'chat': ['chat'],
    'messaging': ['email-builder', 'whatsapp-builder', 'sms-builder'],
    'data': ['data-grid', 'spreadsheet', 'import-wizard'],
    'planning': ['gantt', 'scheduler', 'resource-timeline'],
    'viz': ['viz', 'charts-extra', 'network-graph', 'calendar-heatmap', 'donut-chart', 'kpi-grid', 'progress-rings', 'mind-map'],
    'media': ['media-player', 'lightbox', 'image-cropper'],
    'files': ['file-manager'],
    'diagrams': ['flow-editor', 'organization-chart'],
    'geo': ['geo'],
    'blocks': ['blocks-auth', 'blocks-site'],
    'payments': ['instant-checkout', 'payment-inputs', 'line-items'],
    'forms': ['form-builder', 'form-wizard', 'filter-builder'],
}
# entries that import another entry (must be built after it, never the other way round)
ENTRY_OF = {f: e for e, fs in ENTRIES.items() for f in fs}

def read(p):
    with open(p, encoding='utf-8') as f:
        return f.read()

def write(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8', newline='\n') as f:
        f.write(s)

def ts_files(folder):
    for root, _, files in os.walk(folder):
        for fn in files:
            if fn.endswith('.ts') or fn.endswith('.scss') or fn.endswith('.html'):
                yield os.path.join(root, fn)

IMPORT = re.compile(r"""((?:\bfrom\s+|\bimport\s*\(\s*|\bimport\s+|vi\.mock\(\s*|require\(\s*))(['"])(\.{1,2}/[^'"]*|\.{1,2})\2""")

def new_location(old_abs):
    """Where a file under src/lib goes: (entry or None, new path)."""
    rel = os.path.relpath(old_abs, LIB).replace('\\', '/')
    top = rel.split('/')[0]
    if top in ENTRY_OF:
        e = ENTRY_OF[top]
        return e, f'{ROOT}/{e}/src/{rel}'
    return None, old_abs.replace('\\', '/')

def resolve_target(from_old_file, spec):
    base = os.path.dirname(from_old_file)
    return os.path.normpath(os.path.join(base, spec)).replace('\\', '/')

def rewrite(text, old_file, entry):
    new_file = new_location(old_file)[1]
    def sub(m):
        prefix, q, spec = m.group(1), m.group(2), m.group(3)
        tgt = resolve_target(old_file, spec)  # absolute-ish path of the target, without extension
        # find which lib folder (if any) the target is in
        if not tgt.startswith(LIB):
            return m.group(0)
        rel = tgt[len(LIB) + 1:] if len(tgt) > len(LIB) else ''
        top = rel.split('/')[0] if rel else ''
        tgt_entry = ENTRY_OF.get(top)
        if tgt_entry == entry:
            # same entry: keep a relative path to the target's new location
            new_tgt = f'{ROOT}/{entry}/src/{rel}' if entry else tgt
            r = os.path.relpath(new_tgt, os.path.dirname(new_file)).replace('\\', '/')
            if not r.startswith('.'):
                r = './' + r
            return f'{prefix}{q}{r}{q}'
        if entry is None and tgt_entry is None:
            return m.group(0)
        # crossing an entry boundary: use the package name
        pkg = 'tesserang' if tgt_entry is None else f'tesserang/{tgt_entry}'
        return f'{prefix}{q}{pkg}{q}'
    return IMPORT.sub(sub, text)

def main():
    api = read(f'{ROOT}/src/public-api.ts')
    api_lines = api.split('\n')
    moved_lines = {e: [] for e in ENTRIES}
    kept = []
    for line in api_lines:
        m = re.match(r"export \* from '\./lib/([^/']+)/", line)
        if m and m.group(1) in ENTRY_OF:
            moved_lines[ENTRY_OF[m.group(1)]].append(line)
        else:
            kept.append(line)
    # sanity: no core folder may import a moved folder (a primary entry cannot import a secondary one)
    bad = []
    for root, _, files in os.walk(LIB):
        for fn in files:
            if not fn.endswith('.ts') or fn.endswith('.spec.ts'):
                continue
            p = os.path.join(root, fn).replace('\\', '/')
            top = os.path.relpath(p, LIB).replace('\\', '/').split('/')[0]
            if top in ENTRY_OF:
                continue
            for m in IMPORT.finditer(read(p)):
                tgt = resolve_target(p, m.group(3))
                if tgt.startswith(LIB + '/'):
                    t = tgt[len(LIB) + 1:].split('/')[0]
                    if t in ENTRY_OF:
                        bad.append((p, t))
    if bad:
        print('CORE FILES IMPORT MOVED FOLDERS:')
        for b in bad:
            print('  ', b)
        sys.exit(1)
    plan = []
    for e, folders in ENTRIES.items():
        for f in folders:
            src = f'{LIB}/{f}'
            if not os.path.isdir(src):
                print('missing folder', f)
                sys.exit(1)
            plan.append((e, f, src))
    print(f'{len(plan)} folders into {len(ENTRIES)} entries; {sum(len(v) for v in moved_lines.values())} export lines move')
    if DRY:
        return
    # rewrite + move every file
    for e, f, src in plan:
        for p in list(ts_files(src)):
            p = p.replace('\\', '/')
            text = read(p)
            if p.endswith('.ts'):
                text = rewrite(text, p, e)
            dest = new_location(p)[1]
            write(dest, text)
        shutil.rmtree(src, ignore_errors=True)
    # core specs that import a moved folder now import the entry by package name
    for root, _, files in os.walk(LIB):
        for fn in files:
            if fn.endswith('.spec.ts'):
                p = os.path.join(root, fn).replace('\\', '/')
                text = read(p)
                new = rewrite(text, p, None)
                if new != text:
                    write(p, new)
    # entry public-apis
    for e, lines in moved_lines.items():
        out = [re.sub(r"'\./lib/", "'./", l) for l in lines]
        write(f'{ROOT}/{e}/src/public-api.ts', '\n'.join(out) + '\n')
    write(f'{ROOT}/src/public-api.ts', '\n'.join(kept))
    # package.json exports and tsconfig paths
    pj = json.loads(read(f'{ROOT}/package.json'))
    for e in ENTRIES:
        pj['exports'][f'./{e}'] = f'./{e}/src/public-api.ts'
    pj['files'] = list(dict.fromkeys(pj['files'] + list(ENTRIES)))
    write(f'{ROOT}/package.json', json.dumps(pj, indent=2) + '\n')
    ts = read('tsconfig.json')
    add = ''.join(f'      "tesserang/{e}": ["./projects/tesserang/{e}/src/public-api.ts"],\n' for e in ENTRIES)
    ts = ts.replace('      "tesserang/chart":', add + '      "tesserang/chart":', 1)
    open('tsconfig.json', 'w', encoding='utf-8', newline='\n').write(ts)
    json.dump({'entries': ENTRIES}, open('out-tsc/entries.json', 'w'))
    print('done')

main()
