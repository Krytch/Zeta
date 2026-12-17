import json
obj=json.load(open('_tmp_vnoi.json',encoding='utf-8'))
print(obj['title'])
print(len(obj['sections']))
for s in obj['sections']:
    print('SEC', s.get('sortOrder'), '|', s.get('title'), '| nodes=', len(s.get('nodes',[])))
    for n in s.get('nodes',[])[:2]:
        print('  node', n.get('difficulty'), n.get('title'), 'path=', n.get('articlePath'), 'ext=', n.get('externalUrl'))
