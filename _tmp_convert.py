import json
obj=json.load(open('_tmp_vnoi_filtered.json',encoding='utf-8'))
out={
  "sourceUrl": obj["sourceUrl"],
  "fetchedAt": obj["fetchedAt"],
  "attributionVi": "Tiêu đề, mô tả ngắn và liên kết lộ trình thuộc VNOI Wiki. Chỉ lưu metadata/provenance, không sao chép nội dung bài viết.",
  "scope": obj["scope"],
  "sections": []
}
for s in obj["sections"]:
    sec={"id":s["id"],"titleVi":s["title"],"sortOrder":s["sortOrder"],"topics":[]}
    for t in s["topics"]:
        sec["topics"].append({
            "id": t["id"],
            "titleVi": t["title"],
            "summaryVi": t["summary"],
            "difficulty": t["difficultyStars"],
            "articleUrl": t["url"] if t.get("sourcePath") else "",
            "externalUrl": t.get("externalUrl") or ("" if t.get("sourcePath") else t["url"])
        })
    out["sections"].append(sec)
open('packages/knowledge/data/vnoi-roadmap.json','w',encoding='utf-8').write(json.dumps(out,ensure_ascii=False,indent=2))
print('sections',len(out["sections"]))
print('topics',sum(len(s["topics"]) for s in out["sections"]))
