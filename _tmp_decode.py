import re, base64, json
html=open('_tmp_vnoi.html',encoding='utf-8',errors='ignore').read()
cands = re.findall(r'[A-Za-z0-9+/=_-]{200,}', html)
blob=cands[0]
# try urlsafe/base64
for fn in (base64.urlsafe_b64decode, base64.b64decode):
    try:
        # pad
        b = blob + '='*(-len(blob)%4)
        data=fn(b)
        obj=json.loads(data)
        print('ok', type(obj))
        open('_tmp_vnoi.json','w',encoding='utf-8').write(json.dumps(obj,ensure_ascii=False,indent=2))
        print('keys', list(obj.keys())[:20])
        break
    except Exception as e:
        print('err', e)
