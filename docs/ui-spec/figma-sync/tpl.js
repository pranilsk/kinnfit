const page=await figma.getNodeByIdAsync('145:9470'); await figma.setCurrentPageAsync(page);
const dark=await figma.getNodeByIdAsync('145:23357');
const darkByName={}; for (const f of dark.findAll(n=>n.type==='FRAME'&&n.parent.type==='SECTION')) darkByName[f.name]=f;
const done=[],missing=[],darkDone=[];
for (const [id,catId,raw] of ITEMS){
  const n=await figma.getNodeByIdAsync(id);
  if(!n){missing.push(id);continue;}
  const md=raw.replace(/^\*\*.*?\*\* · (?=(RESKIN|EXTEND|NEW) · variant of)/, '**'+n.name+'** · ');
  n.annotations=[{labelMarkdown:md,categoryId:catId}];
  done.push(id);
  const d=darkByName[n.name+' · Dark'];
  if(d){ d.annotations=[{labelMarkdown:'**Dark twin of '+n.name+'**\n\nSame spec as the light frame `'+id+'` (Light mode row above). Nothing extra to build: dark comes from the `--kf-*` dark tokens (`[data-theme=dark]`, 01-foundations §1). Hero cards and status bars over imagery stay light on purpose.',categoryId:'242:8'}]; darkDone.push(d.id);} else missing.push('dark:'+n.name);
}
return {done:done.length,darkDone:darkDone.length,missing};
