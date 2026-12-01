(()=> {
'use strict';
const G=window.GradeBuilder;
const uid=()=>crypto.randomUUID();
const period=(name='')=>({id:uid(),name});
const task=()=>({name:'',periodId:'',weight:10,mods:[]});
const categories=key=>G.presets[key].categories.map(c=>({name:c.name,weight:c.weight,weighted:false,tasks:c.weight?[task()]:[]}));
function fresh(){
  return {version:2,subjectKey:'',subject:'',grade:'10. bekkur',year:'2026–2027',students:48,school:'Hlíðaskóli',periods:[period(),period(),period()],categories:[]};
}
function legacy(s){
  if(!Array.isArray(s.categories)||!s.categories.length||s.categories.length>12)throw Error('Námsflokka vantar í skrána.');
  const names=[...new Set(s.categories.flatMap(c=>c.tasks.map(t=>t.period.trim())).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'is',{numeric:true}));
  if(names.length>10)throw Error('Uppsetningin inniheldur fleiri en tíu tímabil. Fækkaðu þeim í útgáfu 1.0 áður en þú opnar skrána hér.');
  const periods=names.map(period);
  while(periods.length<3)periods.push(period());
  const key=Object.hasOwn(G.presets,s.subjectKey)?s.subjectKey:(Object.keys(G.presets).find(k=>G.presets[k].subject===s.subject)||'custom');
  return {...fresh(),subjectKey:key,subject:s.subject,grade:s.grade,year:s.year,school:s.school||'Hlíðaskóli',students:s.students,periods,
    categories:s.categories.map(c=>({name:c.name,weight:c.weight,weighted:new Set(c.tasks.map(t=>t.weight)).size>1||c.tasks.some(t=>t.weight!==10),
      tasks:c.tasks.map(t=>({name:t.name,periodId:periods.find(p=>p.name===t.period.trim())?.id||'',weight:t.weight,mods:t.mods,linkId:t.linkId}))}))};
}
function read(input){
  const s=input?.version===1?legacy(input):input;
  const fail=()=>{throw Error('Stillingaskráin hefur óþekkt eða skemmt snið.');};
  const string=(v,n)=>typeof v==='string'&&v.length<=n&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v);
  const n=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
  if(!s||s.version!==2||!(s.subjectKey===''||Object.hasOwn(G.presets,s.subjectKey))||!string(s.subject,80)||!string(s.grade,60)||!string(s.year,40)||!string(s.school,100)||!Number.isFinite(s.students))fail();
  if(!Array.isArray(s.periods)||s.periods.length<3||s.periods.length>10||!Array.isArray(s.categories)||s.categories.length>12)fail();
  for(const p of s.periods)if(!p||!string(p.id,120)||!p.id||!string(p.name,60))fail();
  const ids=new Set(s.periods.map(p=>p.id));
  if(ids.size!==s.periods.length)fail();
  let count=0;
  for(const c of s.categories){
    if(!c||!string(c.name,80)||!Number.isFinite(c.weight)||typeof c.weighted!=='boolean'||!Array.isArray(c.tasks))fail();
    count+=c.tasks.length;
    for(const t of c.tasks){
      if(!t||!string(t.name,100)||!(t.periodId===''||ids.has(t.periodId))||!Number.isFinite(t.weight)||!Array.isArray(t.mods)||t.mods.length>3)fail();
      if(t.linkId!=null&&!string(t.linkId,120))fail();
      for(const m of t.mods)if(!m||!string(m.name,60)||!n(m.delta,-1e6,1e6))fail();
    }
  }
  if(count>60)fail();
  return s;
}
function setupIssues(s){
  const errors=[];
  const add=(message,focus)=>errors.push({message,focus});
  if(!s.subjectKey)add('Veldu námsgrein.','subject-key');
  else if(!s.subject.trim())add('Skráðu heiti námsgreinarinnar.','custom-subject');
  if(!s.grade.trim())add('Skráðu bekk eða hóp.','grade');
  if(!s.year.trim())add('Skráðu skólaár.','year');
  if(!Number.isInteger(s.students)||s.students<1||s.students>200)add('Skráðu nemendafjölda frá 1 til 200.','students');
  if(!s.school.trim())add('Skráðu heiti skólans.','school');
  const seen=new Set();
  if(s.periods.length<3||s.periods.length>10)add('Skráðu 3–10 tímabil.');
  s.periods.forEach((p,i)=>{
    const normalized=p.name.trim().normalize('NFC').toLocaleLowerCase('is');
    if(!normalized)add(`Skráðu heiti á tímabili ${i+1}.`,`period-${i}`);
    else if(seen.has(normalized))add(`Tímabil ${i+1} þarf annað heiti.`,`period-${i}`);
    seen.add(normalized);
  });
  return errors;
}
const used=t=>Boolean(t.name.trim()||t.periodId||t.mods.length||t.linkId);
function toWorkbook(s){
  const periods=new Map(s.periods.map(p=>[p.id,p.name.trim()]));
  return {version:1,rounding:0,subject:s.subject.trim(),grade:s.grade.trim(),year:s.year.trim(),school:s.school.trim(),students:s.students,periods:[...periods.values()],
    categories:s.categories.map(c=>({name:c.name.trim(),weight:c.weight,tasks:c.tasks.filter(used).map(t=>({name:t.name.trim(),period:periods.get(t.periodId)||'',weight:c.weighted?t.weight:10,mods:t.mods,linkId:t.linkId}))}))};
}
function editIssues(s){
  const errors=[],seen=new Set();
  const add=(message,category,focus)=>errors.push({message,category,focus});
  const total=s.categories.reduce((sum,c)=>sum+c.weight,0);
  if(Math.abs(total-100)>0.00001)add('Samanlagt vægi námsflokka þarf að vera 100%.');
  s.categories.forEach((c,i)=>{
    const name=c.name.trim()||`Flokkur ${i+1}`;
    const label=name.toLocaleLowerCase('is');
    if(!c.name.trim()||seen.has(label))add(`${name} þarf sérstakt heiti.`,i,'category-settings');
    seen.add(label);
    if(c.weight<0||c.weight>100)add(`Vægi í „${name}“ þarf að vera á bilinu 0–100%.`,i,'category-settings');
    if(c.weight>0&&!c.tasks.some(used))add(`Skráðu að minnsta kosti eitt verkefni í „${name}“.`,i,c.tasks.length?'task-0':'add-task');
    c.tasks.forEach((t,j)=>{
      if(!used(t))return;
      if(!t.name.trim())add(`Skráðu heiti á verkefni ${j+1} í „${name}“.`,i,`task-${j}`);
      if(!t.periodId)add(`Veldu tímabil fyrir „${t.name.trim()||'verkefni '+(j+1)}“ í „${name}“.`,i,`term-${j}`);
      if(c.weighted&&(t.weight<=0||t.weight>1000))add(`Vægispunktar verkefnis ${j+1} í „${name}“ þurfa að vera stærri en 0 og mest 1000.`,i,`weight-${j}`);
      if(t.mods.some(m=>!m.name.trim()||!G.validDelta(m.delta)))add(`Gefðu viðbótum við verkefni ${j+1} í „${name}“ heiti og gildi frá 0,5 til 5 í hálfum skrefum.`,i,`opts-${j}`);
    });
  });
  if(errors.length)return errors;
  return G.validate(toWorkbook(s)).map(message=>({message}));
}
window.Setup={uid,period,task,categories,fresh,legacy,read,setupIssues,editIssues,toWorkbook,used};
})();
