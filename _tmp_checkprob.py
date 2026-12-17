# -*- coding: utf-8 -*-
s=open('packages/problems/src/index.ts',encoding='utf-8',errors='ignore').read()
print('\ufffd' in s)
print('T?ng' in s)
print('Tổng' in s)
# first title
import re
m=re.search(r'id: "p-sum-ab",\s*titleVi: "([^"]+)"',s)
print(m.group(1) if m else 'no')
