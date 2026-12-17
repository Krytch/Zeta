import re
html=open('_tmp_vnoi.html',encoding='utf-8',errors='ignore').read()
text = re.sub(r'<script[^>]*>.*?</script>',' ',html,flags=re.S)
text = re.sub(r'<style[^>]*>.*?</style>',' ',text,flags=re.S)
text = re.sub(r'<[^>]+>',' ',text)
text = re.sub(r'\s+',' ',text).strip()
print(len(text))
print(text[:1200])
