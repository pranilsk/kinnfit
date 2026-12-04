import json
d=json.load(open('screens.json'))
cat={'RESKIN':'242:4','EXTEND':'242:5','NEW':'242:6'}
items=[[k,cat[v['s']],v['md']] for k,v in d.items()]
chunks=[];cur=[];size=0
for it in items:
    s=len(json.dumps(it,ensure_ascii=False))
    if size+s>42000 and cur: chunks.append(cur);cur=[];size=0
    cur.append(it);size+=s
chunks.append(cur)
tpl=open('tpl.js').read()
for i,c in enumerate(chunks):
    open(f'chunk{i}.js','w').write('const ITEMS='+json.dumps(c,ensure_ascii=False)+';\n'+tpl)
    print(i,len(c),len(open(f'chunk{i}.js').read()))
