html=open('_tmp_vnoi.html',encoding='utf-8',errors='ignore').read()
needle='Độ khó'
idx=html.find(needle)
print('idx', idx)
if idx!=-1:
    print(html[max(0,idx-200):idx+500])
for n in ['1 sao','2 sao','3 sao','★','⭐']:
    i=html.find(n)
    print(repr(n), i)
