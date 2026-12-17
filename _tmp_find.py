s=open('_tmp_vnoi.html',encoding='utf-8',errors='ignore').read()
i=s.find('roadmap-view')
print(i)
print(s[i:i+120] if i>=0 else '')
