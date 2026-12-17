import re, base64, json
html=open('_tmp_vnoi.html',encoding='utf-8',errors='ignore').read()
# find long base64-ish strings
cands = re.findall(r'[A-Za-z0-9+/=_-]{200,}', html)
print('cands', len(cands))
for i,c in enumerate(cands[:10]):
    print(i, len(c), c[:60])
