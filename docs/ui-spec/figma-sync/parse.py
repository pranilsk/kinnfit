import re,json
src=open('../03-screens.md').read()
lines=src.split('\n')
entries=[];cur=None;flow=None
for l in lines:
    if l.startswith('## '):
        flow=l[3:].strip(); cur=None; continue
    if l.startswith('### '):
        cur={'head':l[4:].strip(),'body':[],'flow':flow}; entries.append(cur); continue
    if cur is not None and l.strip()!='---': cur['body'].append(l)
out={}
def status(s):
    m=re.search(r'\b(RESKIN|EXTEND|NEW)\b',s); return m.group(1) if m else None
for e in entries:
    head=e['head']; body='\n'.join(e['body']).strip()
    st=status(head) or 'RESKIN'
    md='**'+head.replace('**','')+'**\n\n'+body
    md=md.replace('`[','`').replace(']`','`')
    footer='\n\nFull spec: docs/ui-spec/03-screens.md · '+(e['flow'] or '')
    for m in re.finditer(r'`\[(\d+:\d+)\]`',head):
        out.setdefault(m.group(1),{'s':st,'md':md+footer})
    for bl in e['body']:
        for m in re.finditer(r'`\[(\d+:\d+)\]`',bl):
            if m.group(1) in out: continue
            name=re.match(r'^\s*-\s*\*\*(.+?)\s*`',bl)
            nm=name.group(1) if name else m.group(1)
            sst=status(bl) or st
            parent=re.search(r'`\[(\d+:\d+)\]`',head)
            pid=parent.group(1) if parent else ''
            out[m.group(1)]={'s':sst,'md':'**'+nm.strip().rstrip(':')+'** · '+sst+' · variant of **'+re.sub(r'\s*`.*','',head).replace('**','')+'** (`'+pid+'`): read that frame\'s note for layout, code and copy.\n\n'+bl.strip().replace('`[','`').replace(']`','`')+footer}
print(len(out), sum(len(v['md']) for v in out.values()))
json.dump(out,open('screens.json','w'),ensure_ascii=False)
