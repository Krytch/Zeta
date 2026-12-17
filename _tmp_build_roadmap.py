import json, urllib.request, time
obj=json.load(open('_tmp_vnoi.json',encoding='utf-8'))
base='https://wiki.vnoi.info/'
sections=[]
all_urls=[]
for s in obj['sections']:
    topics=[]
    for n in s.get('nodes',[]):
        d = n.get('difficulty')
        if d is None or d < 1 or d > 3:
            continue
        path = (n.get('articlePath') or '').strip()
        url = (base + path) if path else (n.get('externalUrl') or '').strip()
        topics.append({
            'id': n.get('id'),
            'title': n.get('title'),
            'difficultyStars': d,
            'summary': (n.get('description') or '').strip(),
            'url': url,
            'sourcePath': path or None,
            'externalUrl': (n.get('externalUrl') or '').strip() or None,
        })
        if url:
            all_urls.append(url)
    if topics:
        sections.append({
            'id': s.get('id'),
            'title': s.get('title'),
            'sortOrder': s.get('sortOrder'),
            'topics': topics,
        })
out={
  'source': 'VNOI Wiki Roadmap',
  'sourceUrl': 'https://wiki.vnoi.info/roadmap/general-roadmap',
  'fetchedAt': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
  'scope': '1-3 stars (filtered from VNOI general roadmap)',
  'licenseNote': 'Metadata/provenance only. No article text mirrored. Links point to original VNOI pages.',
  'sections': sections,
}
open('_tmp_vnoi_filtered.json','w',encoding='utf-8').write(json.dumps(out,ensure_ascii=False,indent=2))
print('sections',len(sections),'topics',sum(len(s["topics"]) for s in sections),'urls',len(all_urls))
# print sample
for s in sections[:2]:
    print(s['title'], len(s['topics']))
