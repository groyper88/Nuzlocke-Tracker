# which species learns which TM/HM: vanilla learnset bits XOR patch
from n2 import *
from van import SPV
import json,re
t=open(R+'include/constants/tms_hms.h').read()
O=re.findall(r'F\((\w+)\)',t);print(len(O),O[:3],O[-3:])
b=open(R+'src/data/pokemon/tmhm_learnsets.h').read();o={};A=S['gTMHMLearnsets']
for m in re.finditer(r'\[SPECIES_(\w+)\]\s*=\s*\{(?: \.learnset = \{(.*?)\n    \} )?\}',b,re.S):
    i=SPV['SPECIES_'+m[1]];v=0
    for x in re.findall(r'\.(\w+)\s*=\s*TRUE',m[2] or ''):v|=1<<O.index(x)
    g=v^int.from_bytes(X[A+8*i:A+8*i+8],'little');o[i]=[k for k in range(64) if g>>k&1]
json.dump(o,open('tmlearn.json','w'))
print(len(o),[k for k,v in o.items() if any(x>57 for x in v)][:9],o[1],o.get(25),o.get(275))
