import json,os,sys,collections
d=json.load(open(sys.argv[1]));kinds=sys.argv[2].split(',')
b=collections.OrderedDict()
for r in d:
    if r['k'] in kinds:b.setdefault(r['split'],{}).setdefault(r['name'],[]).append((r['k'][0] if r['k'] not in('obj','hid') else ('*' if r['k']=='hid' else '')+(r['item'] if r['k']=='hid' else '+'.join(i for i,*_ in r['items'][:3]))).replace('ITEM_','')+('('+'/'.join(r['need'])+')' if r['need'] else ''))
for s,m in b.items():print('==',s,'; '.join(k+':'+','.join(v) for k,v in m.items()))
