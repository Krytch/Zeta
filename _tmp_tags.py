import re, collections
s=open('packages/problems/src/index.ts',encoding='utf-8',errors='ignore').read()
parts=s.split('id: "p-')[1:]
c=collections.Counter()
py=collections.Counter()
for p in parts:
    head=p.split('tests:',1)[0]
    m=re.search(r'language:\s*"(cpp|python)"',head)
    lang=m.group(1) if m else 'cpp'
    tm=re.search(r'tags:\s*\[([^\]]*)\]',head)
    tags=re.findall(r'"([^"]+)"',tm.group(1)) if tm else []
    for t in tags:
        (py if lang=='python' else c)[t]+=1
print('cpp tags:', len(c))
print(sorted(c.items(), key=lambda x:(-x[1],x[0])))
print('py tags:', len(py))
print(sorted(py.items(), key=lambda x:(-x[1],x[0])))
