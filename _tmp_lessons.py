import re
for f in ['packages/curriculum/src/seed.ts','packages/curriculum/src/seed-extra.ts','packages/curriculum/src/seed-python.ts']:
 s=open(f,encoding='utf-8').read()
 ids=re.findall(r'^\s{4}id: "([a-z][^"]+)"',s,re.M)
 print(f, ids)
