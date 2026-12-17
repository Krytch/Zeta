import re
s=open('packages/problems/src/index.ts',encoding='utf-8',errors='ignore').read()
ids=re.findall(r'id: "(p-[^"]+)"',s)
print(len(ids))
print(ids[:5])
print(ids[-5:])
