/* Einkunnamynd: shared model for the browser exporter and workbook verification. */
(function(root){
'use strict';
const clone=x=>JSON.parse(JSON.stringify(x));
const colors=['#7462a8','#497f9a','#598674','#b78343','#a36781','#707eac','#92805c','#63868e','#956962','#658156','#9a739a','#6e7785'];
const t=(name,period,weight=10,mods=[])=>({name,period,weight,mods});
const c=(name,weight,tasks)=>({name,weight,tasks});
const presets={
 math:{subject:'Stærðfræði',categories:[
 c('Vinnulag',15,[t('Lota 25 – heimapróf','1 · Lota 25',5),t('RB 1','5 · Lotur 30–31'),t('Þátttaka og samvinna','8 · Lota 35',20),t('RB 2','8 · Lota 35')]),
 c('Tölur og reikningur',10,[t('Lota 27 – lotupróf','3 · Lota 27'),t('Lota 34 – fjármálaverkefni','7 · Lota 34',10,[{name:'FL',delta:0.5}])]),
 c('Algebra',35,[t('Lota 30 – lotupróf','5 · Lotur 30–31'),t('Lota 31 – lotupróf','5 · Lotur 30–31'),t('Lota 32 – lotupróf','6 · Lotur 32–33'),t('Lota 33 – lotupróf','6 · Lotur 32–33')]),
 c('Tölfræði og líkindi',20,[t('Lota 26 – lotupróf','2 · Lota 26')]),
 c('Rúmfræði og mælingar',20,[t('Lota 28 – lotupróf','4 · Lotur 28–29'),t('Lota 28 – heimaverkefni','4 · Lotur 28–29',5),t('Lota 29 – lotupróf','4 · Lotur 28–29'),t('Lota 35 – lotupróf','8 · Lota 35',10,[{name:'Hefti',delta:0.5},{name:'GeoGebra',delta:0.5}])])]},
 custom:{subject:'Námsgrein',categories:[c('Námsflokkur',100,[t('Verkefni 1','Tímabil 1')])]}
};
const starter=(subject,items)=>({subject,categories:items.map(([name,weight])=>c(name,weight,[t('Verkefni 1','Tímabil 1')]))});
presets.is=starter('Íslenska',[['Talað mál',20],['Lestur og lesskilningur',15],['Bókmenntir',25],['Ritun',30],['Mál og málnotkun',10]]);
const language=[['Hlustun og áhorf',10],['Lestur og lesskilningur',20],['Samskipti',20],['Frásögn',20],['Ritun',20],['Menningarlæsi',10]];
presets.en=starter('Enska',language);presets.da=starter('Danska',language);
presets.nature=starter('Náttúrugreinar',[['Vinnulag',40],['Umhverfið',30],['Lífið',30],['Efnin',0],['Orkan',0],['Alheimurinn',0]]);
presets.sport=starter('Skólaíþróttir',[['Líkamsvitund og færni',30],['Félagslegir þættir',15],['Heilsa og heilsuefling',15],['Öryggi og hreinlæti',10],['Sund',30]]);
presets.social=starter('Samfélagsgreinar',[['Vinnulag',20],['Sjálfsmynd',15],['Siðferði og trú',15],['Borgaravitund',30],['Saga',20],['Jörðin okkar',0]]);
presets.it=starter('Upplýsinga- og tæknimennt',[['Upplýsinga- og miðlalæsi',20],['Sköpun og miðlun',30],['Stafræn borgaravitund',30],['Lausnaleit',20]]);
presets.dance=starter('Dans',[['Sköpun og túlkun',50],['Samskipti og samvinna',50]]);
presets.drama=starter('Sviðslistir',[['Sköpun',40],['Túlkun',20],['Samskipti og samvinna',40]]);
presets.visual=starter('Sjónlistir',[['Sköpun',40],['Greining og úrvinnsla',30],['Menning og umhverfi',30]]);
presets.music=starter('Tónmennt',[['Söngur og hljóðfæraleikur',40],['Sköpun og skráning',40],['Hlustun og greining',20]]);
presets.home=starter('Heimilisfræði',[['Verklag',40],['Lífshættir',40],['Menning og umhverfi',20]]);
presets.design=starter('Hönnun og smíði',[['Verklag',40],['Sköpun, hönnun og tækni',40],['Menning og umhverfi',20]]);
presets.textile=starter('Textílmennt',[['Verklag',40],['Sköpun, hönnun og tækni',40],['Menning og umhverfi',20]]);
function initial(key='math'){return {version:1,subjectKey:key,subject:presets[key].subject,school:'',grade:'10. bekkur',year:'2026–2027',students:48,rounding:0,categories:clone(presets[key].categories)};}
const validDelta = value => Number.isFinite(value) && value >= 0.5 && value <= 5 && Number.isInteger(value * 2);
function halfStepFormula(ref, min=1, max=10){
 return `IF(ISNUMBER(${ref}),AND(${ref}>=${min},${ref}<=${max},MOD(${ref},0.5)=0),FALSE)`;
}
function halfStepValidation(range, min, max, error){
 return {range, type:'custom', formula:halfStepFormula(range.split(':')[0], min, max), error};
}
function validate(s){
 const e=[]; const str=(x,n)=>typeof x==='string'&&x.trim().length>0&&x.length<=n&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(x);
 if(!s||s.version!==1)return ['Óþekkt snið stillingaskrár.'];
 if(!str(s.subject,80))e.push('Skráðu heiti námsgreinar (mest 80 stafir).');
 if(!str(s.grade,60))e.push('Skráðu bekk eða hóp (mest 60 stafir).');
 if(!str(s.year,40))e.push('Skráðu skólaár (mest 40 stafir).');
 if(!str(s.school,100))e.push('Skráðu heiti skóla áður en þú sækir Excel-skjalið.');
 if(!Number.isInteger(s.students)||s.students<1||s.students>200)e.push('Fjöldi nemenda þarf að vera heiltala frá 1 til 200.');
 if(s.rounding!==0)e.push('Lokaeinkunn er námunduð að heilli tölu.');
 if(!Array.isArray(s.categories)||!s.categories.length||s.categories.length>12)return [...e,'Veldu 1–12 námsflokka.'];
 if(Math.abs(s.categories.reduce((a,c)=>a+Number(c.weight),0)-100)>0.00001)e.push('Samanlagt vægi flokka þarf að vera 100%.');
 const names=new Set(); let taskCount=0;const periods=new Set();
 s.categories.forEach((c,i)=>{
  if(!str(c.name,80))e.push(`Flokkur ${i+1}: skráðu heiti (mest 80 stafir).`);
  if(names.has(String(c.name).trim().toLocaleLowerCase('is')))e.push('Heiti flokka þurfa að vera ólík.'); names.add(String(c.name).trim().toLocaleLowerCase('is'));
  if(!Number.isFinite(c.weight)||c.weight<0||c.weight>100)e.push(`Flokkur ${i+1}: vægi þarf að vera frá 0 til 100.`);
  if(!Array.isArray(c.tasks)||(!c.tasks.length && c.weight>0)){e.push(`Flokkur ${i+1}: bættu við verkefni.`);return;}
  c.tasks.forEach((t,j)=>{
   taskCount++; if(!str(t.name,100)||!str(t.period,60))e.push(`Flokkur ${i+1}, verkefni ${j+1}: skráðu heiti og tímabil.`);periods.add(typeof t.period==='string'?t.period.trim():t.period);
   if(!Number.isFinite(t.weight)||t.weight<=0||t.weight>1000)e.push(`Verkefni ${j+1} í flokki ${i+1}: vægispunktar þurfa að vera stærri en 0 og mest 1000.`);
   if(!Array.isArray(t.mods)||t.mods.length>3){e.push('Mest þrjár lokið/ólokið viðbætur á verkefni.');return;}
   for(const m of t.mods)if(!str(m.name,60)||!validDelta(m.delta))e.push('Viðbætur þurfa heiti og gildi frá 0,5 til 5 í hálfum skrefum.');
  });
 });
 if(taskCount>60)e.push('Mest 60 verkefni í einu skjali.');
 if(!Array.isArray(s.periods) || s.periods.length < 3 || s.periods.length > 10){
  e.push('Skráðu 3–10 tímabil.');
 }else{
  const ordered = s.periods.map(p => typeof p === 'string' ? p.trim() : '');
  if(ordered.some(p => !str(p, 60)) || new Set(ordered.map(p => p.toLocaleLowerCase('is'))).size !== ordered.length)
   e.push('Gefðu hverju tímabili sérstakt heiti.');
  if([...periods].some(p => !ordered.includes(p))) e.push('Veldu skráð tímabil fyrir hvert verkefni.');
 }
 return [...new Set(e)];
}
const col=n=>{let a='';for(;n;n=Math.floor((n-1)/26))a=String.fromCharCode(65+(n-1)%26)+a;return a;};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
function sheet(name){return {name,cells:[],merges:[],widths:{},heights:{},validations:[],gradeRanges:[],statusRanges:[],freeze:null,filter:null,print:null};}
function model(s){
 const errors=validate(s);if(errors.length)throw Error(errors.join('\n'));
 const profile=sheet('Einkunnamynd'),groups=sheet('Flokkar'),entry=sheet('Skráning'),settings=sheet('Stillingar');
 const sheets=[profile,groups,entry,settings];
 const put=(sh,r,c,v,style='body',formula=false)=>{sh.cells.push({r,c,v,style,formula});return col(c)+r;};
 const f=(sh,r,c,v,style='grade')=>put(sh,r,c,v,style,true);
 const merge=(sh,r,c,last,v,style='body')=>{put(sh,r,c,v,style);if(last>c)sh.merges.push(`${col(c)}${r}:${col(last)}${r}`);};
 const note=(sh,r,c,last,v)=>{merge(sh,r,c,last,v,'muted');sh.heights[r]=30;};
 const cats=s.categories.map(c=>({...c,tasks:c.tasks.map(t=>({...t,period:t.period.trim()}))})), tasks=[],periods=s.periods.map(p=>p.trim());
 const n=cats.length, end=7+s.students, taskStart=12+n;let inputCol=4;
 cats.forEach((c,ci)=>c.tasks.forEach(task=>{const i=tasks.length; const base=inputCol++;const mods=task.mods.map(m=>({...m,col:inputCol++}));const result=mods.length?inputCol++:base;tasks.push({...task,ci,i,base,mods,result,srow:taskStart+i});}));
 const q=(sheet,addr)=>`'${sheet}'!${addr}`;
 const gRange=(c)=>`${q('Flokkar',`$${col(c)}$8:$${col(c)}$${end}`)}`;
 const entryRange=(c)=>`${q('Skráning',`$${col(c)}$8:$${col(c)}$${end}`)}`;
 const selectedRow=`MATCH($C$5,'Skráning'!$A$8:$A$${end},0)`;
 const lookup=(range)=>`IF(INDEX(${range},${selectedRow})="","",INDEX(${range},${selectedRow}))`;
 const catWeight=ci=>q('Stillingar',`$B$${9+ci}`),catName=ci=>q('Stillingar',`$A$${9+ci}`);
 const w=t=>q('Skráning',`$${col(t.result)}$5`);
 const sum=arr=>arr.length?arr.join('+'):'0';
 // Large classes of assignments can exceed Excel's formula length limit. Fold those
 // expressions in hidden cells outside the printable matrix, keeping the same arithmetic.
 const helperColumns = new Map();
 function aggregate(sh, row, terms, operation){
  const expression = xs => operation==='SUM' ? sum(xs) : 'OR('+xs.join(',')+')';
  if(terms.length <= 8 && expression(terms).length < 1400) return expression(terms);
  if(!helperColumns.has(sh))helperColumns.set(sh,new Map());
  const next = helperColumns.get(sh);
  const start = sh===profile ? periods.length+5 : n+7;
  let column = next.get(row) || start;
  const refs=[];
  for(let i=0;i<terms.length;i+=6){
   f(sh,row,column,expression(terms.slice(i,i+6)));
   refs.push(col(column)+row);
   column++;
  }
  next.set(row,column);
  sh.hiddenColumns=[start,Math.max(column-1,sh.hiddenColumns?.[1]||0)];
  return expression(refs);
 }
 function avg(ts,r){
  const vals=ts.map(t=>q('Skráning',`${col(t.result)}${r}`));
  const invalid=ts.map((t,i)=>`AND(${vals[i]}<>"",NOT(ISNUMBER(${vals[i]})))`);
  const badw=ts.map(t=>`OR(NOT(ISNUMBER(${w(t)})),${w(t)}<=0)`);
  const numer=aggregate(groups,r,ts.map((t,i)=>`IF(ISNUMBER(${vals[i]}),${vals[i]}*${w(t)},0)`),'SUM');
  const denom=aggregate(groups,r,ts.map((t,i)=>`IF(ISNUMBER(${vals[i]}),${w(t)},0)`),'SUM');
  const roundedMean=`ROUND((${numer})/(${denom}),0)`;
  return `IF(${aggregate(groups,r,badw,'OR')},"Ógilt vægi",IF(${aggregate(groups,r,invalid,'OR')},"Ógild skráning",IF(COUNT(${vals.join(',')})=0,"",${roundedMean})))`;
 }
 // One authoritative settings sheet. Assignments and category names feed the other tabs.
 settings.widths={1:42,2:18,3:25,4:35,5:18,6:20,7:20,8:20,9:20,10:20};
 merge(settings,2,1,6,'Stillingar námsmats','title');settings.heights[2]=28;
 [['Námsgrein',s.subject],['Bekkur',s.grade],['Skólaár',s.year],['Skóli',s.school]].forEach((v,i)=>{put(settings,3+i,1,v[0]);put(settings,3+i,2,v[1],'input');});
 put(settings,3,4,'Nemendafjöldi');put(settings,3,5,s.students,'integer');put(settings,4,4,'Lokaeinkunn');put(settings,4,5,'Heil tala','body');
 put(settings,8,1,'Námsflokkur','header');put(settings,8,2,'Vægi','header');
 cats.forEach((c,i)=>{put(settings,9+i,1,c.name,'input');put(settings,9+i,2,c.weight/100,'inputPercent');});
 const catEnd=8+n;
 settings.validations.push({range:`B9:B${catEnd}`,type:'decimal',min:0,max:1});
 put(settings,catEnd+1,1,'Samtals','total');f(settings,catEnd+1,2,`SUM(B9:B${catEnd})`,'percent');
 note(settings,catEnd+2,1,8,'Vægi flokka þarf að vera 100%. Flokkaskipan og tímabil eru valin á vefnum. Heiti og vægi má breyta hér.');
 const sh=['Verkefni','Vægispunktar','Námsflokkur','Tímabil','Viðbót 1','± gildi','Viðbót 2','± gildi','Viðbót 3','± gildi'];
 sh.forEach((v,i)=>put(settings,taskStart-1,i+1,v,'header'));settings.heights[taskStart-1]=32;
 const linkedRows=new Map();
 tasks.forEach(t=>{const first=t.linkId?linkedRows.get(t.linkId):null;if(first)f(settings,t.srow,1,`A${first}`,'body');else put(settings,t.srow,1,t.name,'input');if(t.linkId&&!first)linkedRows.set(t.linkId,t.srow);put(settings,t.srow,2,t.weight,'inputGrade');f(settings,t.srow,3,catName(t.ci),'body');put(settings,t.srow,4,t.period,'body');for(let j=0;j<t.mods.length;j++){put(settings,t.srow,5+j*2,t.mods[j].name,'input');put(settings,t.srow,6+j*2,t.mods[j].delta,'inputGrade');settings.validations.push(halfStepValidation(`${col(6+j*2)}${t.srow}`,0.5,5,'Veldu gildi frá 0,5 til 5 í hálfum skrefum.'));}});
 settings.validations.push({range:`B${taskStart}:B${taskStart+tasks.length-1}`,type:'decimal',min:0.000001,max:1000});
 let nr=taskStart+tasks.length+2;
 [
 'Notkun: Skráðu nöfn og einkunnir í gula reiti á Skráning. Veldu nemendanúmer á Einkunnamynd til að sjá og prenta yfirlit hans.',
 'Skráðu verkefnaeinkunnir frá 1 til 10 í heilum eða hálfum tölum. Auður reitur merkir að mat vanti.',
 'Flokkseinkunn er vegið meðaltal skráðra verkefna í flokknum, námundað að næstu heilu tölu. Hálf tala námundast upp.',
 'Núverandi meðaltal notar þá flokka sem hafa skráða einkunn og endurvægir þá. Það er bráðabirgðamat meðan verkefni vantar.',
 'Lokaeinkunn birtist þegar verkefni og viðbætur í flokkum með jákvætt vægi eru skráð. Heilu flokkseinkunnirnar eru vegnar eftir hlutfalli hvers flokks. Niðurstaðan er námunduð að næstu heilu tölu. Flokkar með 0% vægi hafa ekki áhrif á lokaeinkunn.',
 'Viðbót: Lokið hækkar verkefniseinkunn og Ólokið lækkar hana um ± gildið. Verkefnið bíður útreiknings þar til allar viðbætur þess eru skráðar. Einkunn helst á bilinu 1–10.',
 'Tímabilsreitur á Einkunnamynd birtist þegar öll verkefni í viðkomandi flokki á því tímabili hafa verið skráð. Strik merkir að ekkert verkefni tilheyri reitnum.',
 'Heiti flokka og leiðbeinandi vægi fyrir 10. bekk 2026–2027 koma úr innsendu skjali um leiðbeinandi vægi. Sum löng heiti eru stytt. Kennari aðlagar sniðið sínum árgangi. Verkefni eru valin af kennara.',
 'Sama verkefni má meta í fleiri en einum flokki. Hver slíkur matsliður hefur sérstakan einkunnareit og vægi innan síns flokks.',
 'Til að raða nemendum í stafrófsröð skaltu nota örina við „Nemandi“ á Skráning. Þá fylgja einkunnir hverju nafni.'
 ].forEach(v=>{note(settings,nr++,1,10,v);});
 settings.freeze={row:8,col:1};settings.print=`A1:J${nr}`;
 // Entry: three identity columns followed by base marks, optional completion modifiers and effective results.
 entry.widths={1:6,2:28,3:18};for(let i=4;i<inputCol;i++)entry.widths[i]=18;
 merge(entry,2,1,Math.max(8,inputCol-1),'Skráning námsmats','title');entry.heights[2]=28;
 note(entry,3,1,Math.max(8,inputCol-1),'Skráðu nöfn, námskrá og verkefnaeinkunnir í gula reiti. Notaðu heilar eða hálfar tölur frá 1 til 10.');
 put(entry,5,1,'Vægi');put(entry,6,2,'Námsflokkur','muted');
 ['Nr.','Nemandi','Námskrá'].forEach((v,i)=>put(entry,7,i+1,v,'header'));entry.heights[7]=55;
 for(const t of tasks){
  const tc=q('Stillingar',`$A$${t.srow}`);f(entry,7,t.base,tc,'header');f(entry,6,t.base,catName(t.ci),'muted');
  t.mods.forEach((m,j)=>{f(entry,7,m.col,`${tc}&CHAR(10)&${q('Stillingar',`$${col(5+j*2)}$${t.srow}`)}`,'header');});
  if(t.mods.length)f(entry,7,t.result,`${tc}&CHAR(10)&"Reiknuð einkunn"`,'header');
  f(entry,5,t.result,q('Stillingar',`$B$${t.srow}`),'grade');
  entry.validations.push(halfStepValidation(`${col(t.base)}8:${col(t.base)}${end}`,1,10,'Skráðu heila eða hálfa tölu frá 1 til 10.'));entry.gradeRanges.push(`${col(t.base)}8:${col(t.base)}${end}`);
  for(const m of t.mods){entry.validations.push({range:`${col(m.col)}8:${col(m.col)}${end}`,type:'list',list:'Lokið,Ólokið'});entry.statusRanges.push(`${col(m.col)}8:${col(m.col)}${end}`);}
  if(t.mods.length)entry.gradeRanges.push(`${col(t.result)}8:${col(t.result)}${end}`);
 }
 for(let r=8;r<=end;r++){
  put(entry,r,1,r-7,'integer');put(entry,r,2,'','input');put(entry,r,3,'','input');
  for(const t of tasks){
   const b=col(t.base)+r;put(entry,r,t.base,'','inputGrade');t.mods.forEach(m=>put(entry,r,m.col,'','input'));
   if(t.mods.length){
    const bad=[`AND(NOT(ISBLANK(${b})),NOT(${halfStepFormula(b)}))`,...t.mods.map(m=>{const x=col(m.col)+r;return `AND(${x}<>"",${x}<>"Lokið",${x}<>"Ólokið")`;})];
    const ds=t.mods.map((m,j)=>q('Stillingar',`$${col(6+j*2)}$${t.srow}`));
    const badDelta=ds.map(d=>`NOT(${halfStepFormula(d,0.5,5)})`);
    f(entry,r,t.result,`IF(OR(${badDelta.join(',')}),"Ógild viðbót",IF(OR(${bad.join(',')}),"Ógild skráning",IF(OR(${[b,...t.mods.map(m=>col(m.col)+r)].map(x=>`${x}=""`).join(',')}),"",MIN(10,MAX(1,${b}+${t.mods.map((m,j)=>`IF(${col(m.col)}${r}="Lokið",${ds[j]},-${ds[j]})`).join('+')})))))`);
   }
  }
 }
 entry.freeze={row:7,col:3};entry.filter=`A7:${col(inputCol-1)}${end}`;entry.print=`A1:${col(inputCol-1)}${end}`;
 // All-student view. Preserve missing vs zero and expose pasted invalid data.
 const current=3+n,final=current+1,done=current+2,status=current+3;
 groups.widths={1:6,2:28};for(let i=3;i<=status;i++)groups.widths[i]=19;groups.widths[status]=24;
 merge(groups,2,1,status,'Einkunnir eftir námsflokkum','title');groups.heights[2]=28;
 note(groups,3,1,status,'Meðaltalið byggist á heilum flokkseinkunnum og vægi þeirra. Lokaeinkunn birtist þegar allt vegið mat er skráð.');
 put(groups,5,2,'Flokkavægi','muted');put(groups,7,1,'Nr.','header');put(groups,7,2,'Nemandi','header');
 cats.forEach((c,i)=>{f(groups,5,3+i,catWeight(i),'percent');f(groups,7,3+i,catName(i),'header');});
 ['Núverandi meðaltal','Lokaeinkunn','Skráðir matsliðir','Staða'].forEach((v,i)=>put(groups,7,current+i,v,'header'));groups.heights[7]=45;
 const weights=`$C$5:$${col(2+n)}$5`;
 const badCat=`OR(COUNT(${weights})<>${n},MIN(${weights})<0,ABS(SUM(${weights})-1)>0.000001)`;
 const required=sum(cats.map((c,i)=>`IF(${catWeight(i)}>0,${tasks.filter(t=>t.ci===i).length},0)`));
 for(let r=8;r<=end;r++){
  f(groups,r,1,`'Skráning'!A${r}`,'integer');f(groups,r,2,`IF('Skráning'!B${r}="","",'Skráning'!B${r})`,'body');
  for(let ci=0;ci<n;ci++){
   const ts=tasks.filter(t=>t.ci===ci);
   if(!ts.length){put(groups,r,3+ci,'','integer');continue;}
   const rawBad=ts.map(t=>{const b=q('Skráning',`${col(t.base)}${r}`);return `AND(NOT(ISBLANK(${b})),NOT(${halfStepFormula(b)}))`;});
   f(groups,r,3+ci,`IF(${aggregate(groups,r,rawBad,'OR')},"Ógild skráning",${avg(ts,r)})`,'integer');
  }
  const marks=`C${r}:${col(2+n)}${r}`;
  const invalid=`(${sum(cats.map((c,i)=>`IF(AND(${catWeight(i)}>0,LEFT(${col(3+i)}${r},4)="Ógil"),1,0)`))})`;
  const num=sum(cats.map((c,i)=>`IF(ISNUMBER(${col(3+i)}${r}),${col(3+i)}${r}*${col(3+i)}$5,0)`));
  const den=sum(cats.map((c,i)=>`IF(ISNUMBER(${col(3+i)}${r}),${col(3+i)}$5,0)`));
  f(groups,r,current,`IF(${badCat},"Ógildar stillingar",IF(${invalid}>0,"Ógild skráning",IF(COUNT(${marks})=0,"",(${num})/(${den}))))`);
  const completed=tasks.map(t=>`IF(AND(${catWeight(t.ci)}>0,${halfStepFormula(q('Skráning', col(t.result)+r))}),1,0)`);
  f(groups,r,done,aggregate(groups,r,completed,'SUM'),'integer');
  const activeCount=sum(cats.map((c,i)=>`IF(AND(${catWeight(i)}>0,ISNUMBER(${col(3+i)}${r})),1,0)`));
  // A zero-weight category may have a grade while all weighted categories are blank.
  const currentCell=groups.cells.find(x=>x.r===r&&x.c===current);
  currentCell.v=`IF(${badCat},"Ógildar stillingar",IF(${invalid}>0,"Ógild skráning",IF((${activeCount})=0,"",(${num})/(${den}))))`;
  f(groups,r,final,`IF(${badCat},"Ógildar stillingar",IF(${invalid}>0,"Ógild skráning",IF(${col(done)}${r}<>(${required}),"",ROUND(${col(current)}${r},0))))`,'integer');
  f(groups,r,status,`IF(${badCat},"Yfirfara stillingar",IF(${invalid}>0,"Yfirfara skráningu",IF(${col(done)}${r}=0,"Ekkert mat skráð",IF(${col(done)}${r}=(${required}),"Mat fullskráð",${col(done)}${r}&" af "&(${required})&" matsliðum"))))`,'body');
 }
 groups.freeze={row:7,col:2};groups.filter=`A7:${col(status)}${end}`;groups.print=`A1:${col(status)}${end}`;groups.gradeRanges.push(`C8:${col(final)}${end}`);
 // Student profile: compact temporal matrix plus its assessment key.
 const p=periods.length,gradeCol=p+3,weightCol=p+4;
 profile.widths={1:3,2:31};for(let i=3;i<=gradeCol;i++)profile.widths[i]=16;profile.widths[weightCol]=13;
 merge(profile,2,2,weightCol,'Einkunnamynd','title');profile.heights[2]=30;
 f(profile,3,2,`'Stillingar'!B3&" · "&'Stillingar'!B4&" · "&'Stillingar'!B5&" · "&'Stillingar'!B6`,'muted');profile.merges.push(`B3:${col(weightCol)}3`);
 put(profile,5,2,'Nemandi nr.','total');put(profile,5,3,1,'inputInteger');f(profile,5,4,lookup(entryRange(2)),'total');if(weightCol>4)profile.merges.push(`D5:${col(weightCol)}5`);
 profile.validations.push({range:'C5',type:'whole',min:1,max:s.students});
 put(profile,6,2,'Námskrá','muted');f(profile,6,3,lookup(entryRange(3)),'body');profile.merges.push(`C6:${col(weightCol)}6`);
 put(profile,8,2,'Námsflokkur','header');periods.forEach((v,i)=>put(profile,8,3+i,v,'header'));put(profile,8,gradeCol,'Einkunn flokks','header');put(profile,8,weightCol,'Vægi','header');profile.heights[8]=47;
 for(let ci=0;ci<n;ci++){
  const r=9+ci;f(profile,r,2,catName(ci),'category');profile.heights[r]=36;
  periods.forEach((period,i)=>{
   const ts=tasks.filter(t=>t.ci===ci&&t.period===period);
   if(!ts.length){put(profile,r,3+i,'—','mutedCenter');return;}
   const selected=ts.map(t=>`INDEX(${entryRange(t.result)},${selectedRow})`);
   const valid=selected.map(v=>halfStepFormula(v));
   const bad=selected.map((v,j)=>`AND(${v}<>"",NOT(${valid[j]}))`);
   const validCount=aggregate(profile,r,valid.map(x=>`IF(${x},1,0)`),'SUM');
   const invalidWeight=ts.map(t=>`OR(NOT(ISNUMBER(${w(t)})),${w(t)}<=0)`);
   // COUNT(INDEX(blank)) may count a coerced zero in Excel: use explicit validity, not COUNT here.
   f(profile,r,3+i,`IF(${aggregate(profile,r,invalidWeight,'OR')},"Ógilt vægi",IF(${aggregate(profile,r,bad,'OR')},"Ógild skráning",IF((${validCount})<>${ts.length},"",(${aggregate(profile,r,ts.map((t,j)=>`${selected[j]}*${w(t)}`),'SUM')})/(${sum(ts.map(w))}))))`);
  });
  f(profile,r,gradeCol,lookup(gRange(3+ci)),'totalInteger');f(profile,r,weightCol,catWeight(ci),'percent');
 }
 profile.gradeRanges.push(`C9:${col(gradeCol)}${8+n}`);
 let pr=10+n;
 merge(profile,pr,2,gradeCol-1,'Núverandi vegið meðaltal','total');f(profile,pr,gradeCol,lookup(gRange(current)),'totalGrade');
 pr++;merge(profile,pr,2,gradeCol-1,'Lokaeinkunn þegar allt vegið mat er skráð','total');f(profile,pr,gradeCol,lookup(gRange(final)),'totalInteger');f(profile,pr,weightCol,`SUM(${col(weightCol)}9:${col(weightCol)}${8+n})`,'percent');
 profile.gradeRanges.push(`${col(gradeCol)}${pr-1}:${col(gradeCol)}${pr}`);
 pr+=2;f(profile,pr,2,lookup(gRange(status)),'total');profile.merges.push(`B${pr}:${col(weightCol)}${pr}`);
 note(profile,++pr,2,weightCol,'Auður reitur = mat vantar. Strik = flokkurinn er ekki metinn á tímabilinu. Tímabil birtist þegar verkefni þess eru fullskráð.');
 const legend=['Undir 5','5–<6','6–<7','7–<8','8–<9','9–10'];
 pr+=2;merge(profile,pr,2,weightCol,'Litakóði: '+legend.join('   ·   '),'muted');
 pr+=2;merge(profile,pr,2,weightCol,'Verkefni að baki einkunnamyndinni','total');
 const keyEnd=Math.max(weightCol,6),periodKey=keyEnd-1;
 if(p<3){profile.widths[3]=25;profile.widths[4]=25;}
 pr++;put(profile,pr,2,'Námsflokkur','header');merge(profile,pr,3,periodKey-1,'Verkefni','header');put(profile,pr,periodKey,'Tímabil','header');put(profile,pr,keyEnd,'Vægispunktar','header');profile.heights[pr]=34;
 for(const t of tasks){pr++;f(profile,pr,2,catName(t.ci),'body');f(profile,pr,3,q('Stillingar',`A${t.srow}`),'body');if(periodKey-1>3)profile.merges.push(`C${pr}:${col(periodKey-1)}${pr}`);f(profile,pr,periodKey,q('Stillingar',`D${t.srow}`),'body');f(profile,pr,keyEnd,q('Stillingar',`B${t.srow}`),'grade');profile.heights[pr]=44;}
 note(profile,pr+2,2,Math.max(weightCol,5),'Viðbætur og reiknireglur sjást á Stillingar.');
 profile.print=`B1:${col(keyEnd)}${pr+2}`;
 return {sheets,meta:{tasks,periods,current,final,done,status,end,catEnd,taskStart},config:s};
}
function gradeRules(range){const a=range.split(':')[0];return [
 [0,`AND(ISNUMBER(${a}),${a}<5)`],[1,`AND(ISNUMBER(${a}),${a}>=5,${a}<6)`],[2,`AND(ISNUMBER(${a}),${a}>=6,${a}<7)`],[3,`AND(ISNUMBER(${a}),${a}>=7,${a}<8)`],[4,`AND(ISNUMBER(${a}),${a}>=8,${a}<9)`],[5,`AND(ISNUMBER(${a}),${a}>=9,${a}<=10)`],[6,`LEFT(${a},4)="Ógil"`]
 ].map(([d,f])=>({d,f}));}
function xlsxParts(s,bundle){
 const m=model(s);let priority=1;
 const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
 const files={...bundle.parts};
 files['xl/workbook.xml']=`<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="${ns}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${m.sheets.map((sh,i)=>`<sheet name="${esc(sh.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets><definedNames>${m.sheets.map((sh,i)=>`<definedName name="_xlnm.Print_Area" localSheetId="${i}">'${esc(sh.name)}'!${sh.print.split(':').map(x=>x.replace(/([A-Z]+)(\d+)/,'$$$1$$$2')).join(':')}</definedName>`).join('')}</definedNames><calcPr calcId="191029" calcMode="auto" fullCalcOnLoad="1" forceFullCalc="1"/></workbook>`;
 files['xl/_rels/workbook.xml.rels']=`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${m.sheets.map((sh,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId5" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
 files['[Content_Types].xml']=`<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${m.sheets.map((sh,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`;
 files['_rels/.rels']='<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
 m.sheets.forEach((sh,i)=>{
  const rows=new Map();for(const cell of sh.cells){if(!rows.has(cell.r))rows.set(cell.r,[]);rows.get(cell.r).push(cell);}
  const cells=[...rows].sort((a,b)=>a[0]-b[0]).map(([r,cells])=>`<row r="${r}" ht="${sh.heights[r]||23}" customHeight="1">${cells.sort((a,b)=>a.c-b.c).map(c=>{
   const head=`<c r="${col(c.c)}${c.r}" s="${bundle.styles[c.style]}">`;
   if(c.formula)return head+`<f>${esc(c.v)}</f><v/></c>`;
   if(c.v==='')return head.replace('>','/>');
   if(typeof c.v==='number')return head+`<v>${c.v}</v></c>`;
   return head.replace('>',' t="inlineStr">')+`<is><t xml:space="preserve">${esc(c.v)}</t></is></c>`;
  }).join('')}</row>`).join('');
  const v=sh.freeze,view=v?`<pane xSplit="${v.col}" ySplit="${v.row}" topLeftCell="${col(v.col+1)}${v.row+1}" activePane="bottomRight" state="frozen"/><selection pane="bottomRight" activeCell="${col(v.col+1)}${v.row+1}" sqref="${col(v.col+1)}${v.row+1}"/>`:'';
  const cf=(range,rules)=>`<conditionalFormatting sqref="${range}">${rules.map(r=>`<cfRule type="expression" dxfId="${r.d}" priority="${priority++}" stopIfTrue="1"><formula>${esc(r.f)}</formula></cfRule>`).join('')}</conditionalFormatting>`;
  // Pasting can bypass Excel data validation. Mark invalid input before applying grade colours.
  const invalidInputs=sh.validations.filter(v=>v.type==='custom').map(v=>{
   const cell=v.range.split(':')[0];
   return cf(v.range,[{d:6,f:`AND(NOT(ISBLANK(${cell})),NOT(${v.formula}))`}]);
  }).join('');
  const cond=invalidInputs+sh.gradeRanges.map(range=>cf(range,gradeRules(range))).join('')+sh.statusRanges.map(range=>{const a=range.split(':')[0];return cf(range,[{d:3,f:`${a}="Lokið"`},{d:0,f:`${a}="Ólokið"`}]);}).join('');
  const validationRules=sh.validations.map(v=>{
   const between=v.type==='decimal'||v.type==='whole';
   const formula=between?v.min:v.type==='list'?`"${v.list}"`:v.formula;
   const error=v.error||(v.type==='list'?'Veldu Lokið eða Ólokið.':`Skráðu tölu frá ${v.min} til ${v.max}.`);
   return `<dataValidation type="${v.type}"${between?' operator="between"':''} allowBlank="1" showErrorMessage="1" errorStyle="stop" errorTitle="Ógilt gildi" error="${esc(error)}" sqref="${v.range}"><formula1>${esc(formula)}</formula1>${between?`<formula2>${v.max}</formula2>`:''}</dataValidation>`;
  });
  const validations=validationRules.length?`<dataValidations count="${validationRules.length}">${validationRules.join('')}</dataValidations>`:'';
  files[`xl/worksheets/sheet${i+1}.xml`]=`<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="${ns}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0">${view}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="23"/><cols>${Object.entries(sh.widths).map(([c,w])=>`<col min="${c}" max="${c}" width="${w}" customWidth="1"/>`).join('')}${sh.hiddenColumns?`<col min="${sh.hiddenColumns[0]}" max="${sh.hiddenColumns[1]}" hidden="1"/>`:''}</cols><sheetData>${cells}</sheetData>${sh.filter?`<autoFilter ref="${sh.filter}"/>`:''}${sh.merges.length?`<mergeCells count="${sh.merges.length}">${sh.merges.map(ref=>`<mergeCell ref="${ref}"/>`).join('')}</mergeCells>`:''}${cond}${validations}<pageMargins left="0.25" right="0.25" top="0.35" bottom="0.4" header="0.15" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>${esc('&R&B&P / &N')}</oddFooter></headerFooter></worksheet>`;
 });
 return files;
}
// Small standards-based ZIP container. No remote scripts or network requests are needed.
const crcTable=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function zip(files){
 const enc=new TextEncoder(),chunks=[],central=[];let offset=0;
 const write=(size,fields)=>{const a=new Uint8Array(size),d=new DataView(a.buffer);for(const [p,v,n]of fields)n===2?d.setUint16(p,v,true):d.setUint32(p,v,true);return a;};
 for(const[name,text]of Object.entries(files)){
  const fn=enc.encode(name),data=typeof text==='string'?enc.encode(text):text;let crc=0xffffffff;for(const b of data)crc=crcTable[(crc^b)&255]^(crc>>>8);crc=(crc^0xffffffff)>>>0;
  const h=write(30,[[0,0x04034b50,4],[4,20,2],[6,0x800,2],[12,33,2],[14,crc,4],[18,data.length,4],[22,data.length,4],[26,fn.length,2]]);
  const c=write(46,[[0,0x02014b50,4],[4,20,2],[6,20,2],[8,0x800,2],[14,33,2],[16,crc,4],[20,data.length,4],[24,data.length,4],[28,fn.length,2],[42,offset,4]]);
  chunks.push(h,fn,data);central.push(c,fn);offset+=h.length+fn.length+data.length;
 }
 const size=central.reduce((s,c)=>s+c.length,0),end=write(22,[[0,0x06054b50,4],[8,Object.keys(files).length,2],[10,Object.keys(files).length,2],[12,size,4],[16,offset,4]]);
 const all=[...chunks,...central,end],out=new Uint8Array(all.reduce((n,a)=>n+a.length,0));let pos=0;for(const a of all){out.set(a,pos);pos+=a.length;}return out;
}
root.GradeBuilder={initial,presets,colors,validDelta,validate,model,xlsxParts,zip,col,esc,clone,gradeRules};
})(typeof window==='undefined'?globalThis:window);

