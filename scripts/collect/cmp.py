import json,sys
def L(p):
    o={}
    for r in json.load(open(p)):
        if r['k'] in('land','water','fish','smash'):o[(r['k'],r['name'])]=(r['split'],tuple(r['need']))
    return o
a,b=L(sys.argv[1]),L(sys.argv[2])
for k in sorted(set(a)|set(b)):
    if a.get(k)!=b.get(k) and 'SecretBase' not in k[1]:print(k,a.get(k),'->',b.get(k))
