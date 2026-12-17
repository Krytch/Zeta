import json, urllib.request, concurrent.futures, time
obj=json.load(open('_tmp_vnoi_filtered.json',encoding='utf-8'))
urls=[]
for s in obj['sections']:
    for t in s['topics']:
        if t['url']:
            urls.append(t['url'])
# unique
seen=set(); uniq=[]
for u in urls:
    if u not in seen:
        seen.add(u); uniq.append(u)
print('unique',len(uniq))

def check(u):
    req=urllib.request.Request(u, method='HEAD', headers={'User-Agent':'Mozilla/5.0'})
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            return (u, r.status)
    except Exception as e:
        # try GET
        try:
            req=urllib.request.Request(u, method='GET', headers={'User-Agent':'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=15) as r:
                return (u, r.status)
        except Exception as e2:
            return (u, str(e2)[:120])

bad=[]
ok=0
with concurrent.futures.ThreadPoolExecutor(max_workers=12) as ex:
    for u,status in ex.map(check, uniq):
        if status==200:
            ok+=1
        else:
            bad.append((u,status))
print('ok',ok,'bad',len(bad))
for b in bad[:20]:
    print('BAD',b)
open('_tmp_vnoi_urlcheck.json','w',encoding='utf-8').write(json.dumps({'ok':ok,'bad':bad,'total':len(uniq)},ensure_ascii=False,indent=2))
