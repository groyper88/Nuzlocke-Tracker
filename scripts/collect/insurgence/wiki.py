"""Pokemon Insurgence wiki pages -> plain data. Input: pages.json (title -> wikitext, from wiki.p-insurgence.com/api.php), output: wiki.json.
Usage: python3 -I wiki.py pages.json wiki.json"""
import json, re, sys

def tmpl(x, names):
    """every {{name|...}} with its position, inner templates kept whole"""
    out, i = [], 0
    for m in re.finditer(r'\{\{\s*(?:%s)\s*\|' % names, x, re.I):
        if m.start() < i: continue
        d, j = 0, m.start()
        while j < len(x):
            if x.startswith('{{', j): d += 1; j += 2
            elif x.startswith('}}', j):
                d -= 1; j += 2
                if d == 0: break
            else: j += 1
        out.append((m.start(), x[m.start() + 2:j - 2])); i = j
    return out

def split(s):
    r, b, d, i = [], '', 0, 0
    while i < len(s):
        if s[i:i+2] in ('{{', '[['): d += 1; b += s[i:i+2]; i += 2; continue
        if s[i:i+2] in ('}}', ']]'): d -= 1; b += s[i:i+2]; i += 2; continue
        if s[i] == '|' and d == 0: r.append(b); b = ''
        else: b += s[i]
        i += 1
    return r + [b]

def args(s):
    pos, named = [], {}
    for a in split(s)[1:]:
        m = re.match(r'\s*([\w ]+?)\s*=(.*)$', a, re.S)
        if m: named[m[1].lower()] = m[2].strip()
        else: pos.append(a.strip())
    return pos, named

def clean(s):
    s = re.sub(r'<ref.*?</ref>|<!--.*?-->', '', s, flags=re.S)
    s = re.sub(r'\{\{(?:p|m|a|i|dl|t|tt|item|itm|rt|ga|color\d?|trainer|to|badge)\|(?:[^{}|]*\|)*([^{}|]*)\}\}', r'\1', s, flags=re.I)
    s = re.sub(r'\{\{p(?:oke)?dollar\}\}', '$', s, flags=re.I)
    s = re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]', r'\1', s)
    s = re.sub(r"'{2,}|<[^>]+>|\{\{[^{}]*\}\}", '', s)
    return re.sub(r'\s+', ' ', s).strip()

def heads(x, at):
    h = {}
    for m in re.finditer(r'^(=+)\s*(.*?)\s*=+\s*$', x[:at], re.M):
        n = len(m[1]); h = {k: v for k, v in h.items() if k < n}; h[n] = clean(m[2])
    return [h[k] for k in sorted(h)]

def page(x):
    x = re.sub(r'<!--.*?-->', '', x, flags=re.S)
    enc, items, div = [], [], [(m.start(), clean(m[1])) for m in re.finditer(r'\{\{\s*catch/div\|(?:[^{}|]*)\|((?:[^{}]|\{\{[^{}]*\}\})*)\}\}', x, re.I)]
    for at, s in tmpl(x, r'catch/entry\w*'):
        a, n = args(s); d = [v for p, v in div if p < at]; start = max([p for p, _ in div if p < at] + [0])
        enc.append(dict(name=a[1] if len(a) > 1 else '', a=a, method=next((v for v in a[4:] if not re.match(r'^[\d\s\-,?]*$', v)), a[4] if len(a) > 4 else ''), n=n, div=d[-1] if d else '', head=heads(x, at)))
    for at, s in tmpl(x, 'Itemlist'):
        a, n = args(s); items.append(dict(name=a[0] if a else '', where=a[1] if len(a) > 1 else '', display=n.get('display', ''), head=heads(x, at)))
    teams = []
    for m in re.finditer(r'\{\{\s*Party/(Single|Double|Dual)\s*\|', x, re.I):
        _, s = tmpl(x[m.start():], r'Party/\w+')[0]; a, n = args(s)
        end = re.search(r'\{\{\s*Party/(?:Single|Double|Dual)\s*\|', x[m.end():], re.I); body = x[m.end():m.end() + end.start()] if end else x[m.end():]
        foot = re.search(r'\{\{\s*Party/Footer', body, re.I); body = body[:foot.start()] if foot else body
        prev = x[:m.start()].rfind('Party/Footer'); pre = clean(x[max(prev, m.start() - 500, 0):m.start()])
        c = re.findall(r'If the player (?:chose|picked|started with)\s*([^:|=]*?)(?::|$|\|)', pre)
        team = []
        for _, ps in tmpl(body, r'Pok[eé]mon(?:/\w+)?'):
            pa, pn = args(ps); team.append({k: clean(v) for k, v in pn.items() if v})
        teams.append(dict(kind=m[1], n={k: clean(v) for k, v in n.items() if v}, chose=c[-1].strip() if c else None, pre=pre[-160:], head=heads(x, m.start()), team=team))
    return dict(enc=enc, items=items, teams=teams)

def megas(x):
    """rows of the Mega Evolution page: picture of the Mega, its types, ability and stone"""
    out = []
    for r in re.split(r'\n\|-', x):
        im = re.findall(r'\[\[File:(\d+_\d+)\.png', r); st = re.search(r'\[\[File:([^\]|]+?)\.png\|40px', r)
        if not im or not st: continue
        after = r[r.rindex('[[File:' + im[-1]):]
        out.append(dict(img=im[-1], types=re.findall(r'typecolor\|(\w+)', after), abilities=[clean(a) for a in re.findall(r'\{\{b?a\|([^}]+)\}\}', after)], stone=st[1].replace('_', ' ')))
    return out

if __name__ == '__main__':
    p = json.load(open(sys.argv[1])); out = {}
    for t, x in p.items():
        r = page(x)
        if r['enc'] or r['items'] or r['teams']: out[t] = r
    if 'Mega Evolution' in p: out['Mega Evolution'] = dict(megas=megas(p['Mega Evolution']), enc=[], items=[], teams=[])
    json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
    print(len(out), sum(len(r['enc']) for r in out.values()), sum(len(r['items']) for r in out.values()))
