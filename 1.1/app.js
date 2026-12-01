
'use strict';
const G=window.GradeBuilder, S=window.Setup, h=G.esc, $=id=>document.getElementById(id);
const key='ggj-einkunnamynd-1.1', titles=['Námsgrein og tímabil','Námsflokkar og verkefni','Einkunnamynd og niðurhal'];
const tabs=['Námsgrein og tímabil','Flokkar og verkefni','Forskoðun'];
const intros=['Nöfn nemenda og einkunnir skráirðu í Excel eftir niðurhal.','Veldu námsflokk vinstra megin og skráðu verkefni hans í töfluna.','Yfirfarðu tímabilin og vægi flokkanna áður en þú sækir skjalið.'];
const subjectOrder=['math','is','en','da','nature','sport','social','it','dance','drama','visual','music','home','design','textile','custom'];
let state=S.fresh(), step=1, category=0, demo=true, errors=[], attempted=false, editTarget=null, dialogKind=null, dialogIndex=null, timer, stored=true;
const undo=[],redo=[];
try{
  const previous=JSON.parse(localStorage.getItem(key)||'null');
  if(previous){state=S.read(previous.setup);category=Math.max(0,Math.min(previous.category||0,state.categories.length-1));step=Math.max(1,Math.min(3,previous.step||1));
    if(S.setupIssues(state).length)step=1;else if(step===3&&S.editIssues(state).length)step=2;}
}catch{stored=false;}
const current=()=>state.categories[category];
const tasksCount=()=>state.categories.reduce((sum,c)=>sum+c.tasks.length,0);
const fmt=n=>String(Math.round(n*100)/100).replace('.',',');
const exampleNames=['Haust','Vetur','Vor'];
const option=(value,label,selected)=>`<option value="${h(value)}"${selected?' selected':''}>${h(label)}</option>`;
const btn=(action,label,extra='')=>`<button type="button" data-action="${action}" ${extra}>${label}</button>`;
function mini(action,icon,label,index,disabled=false){
  return btn(action,icon,`class="mini" data-index="${index}" title="${h(label)}" aria-label="${h(label)}" ${disabled?'disabled':''}`);
}
function toast(msg){clearTimeout(timer);$('notice').textContent=msg;timer=setTimeout(()=>$('notice').textContent='',5000);}
function persist(){
  try{localStorage.setItem(key,JSON.stringify({setup:state,step,category}));stored=true;}catch{stored=false;}
  updateStatus();
}
function updateStatus(){
  $('saved').textContent=stored?'Geymt í þessum vafra':'Vistaðu uppsetninguna á tölvunni.';
  $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
}
function checkpoint(){undo.push(JSON.stringify({state,category,step}));if(undo.length>75)undo.shift();redo.length=0;editTarget=null;}
function history(from,to){
  if(!from.length)return;to.push(JSON.stringify({state,category,step}));
  const s=JSON.parse(from.pop());state=s.state;category=s.category;step=s.step;editTarget=null;attempted=false;
  render();persist();
}
function focusId(id){
  if(!id)return;
  const el=$(id);
  if(el){el.focus();if(el.tagName==='INPUT'&&el.type==='text')el.select();}
}
function periodRows(){
  return state.periods.map((p,i)=>`<div class="period-row"><span aria-hidden="true">${i+1}</span>
    <input id="period-${i}" data-period="${i}" aria-label="Heiti tímabils ${i+1}" maxlength="60" value="${h(p.name)}" placeholder="${i<3?'T.d. '+exampleNames[i]:'Heiti tímabils'}">
    <div class="mini-group">${mini('period-up','↑',`Færa tímabil ${i+1} upp`,i,i===0)}${mini('period-down','↓',`Færa tímabil ${i+1} niður`,i,i===state.periods.length-1)}${mini('period-remove','×',`Fjarlægja tímabil ${i+1}`,i,state.periods.length<=3)}</div></div>`).join('');
}
function groupField(label,id,value,max,extra=''){
  return `<label class="sheet-field"><span>${label}</span><input id="${id}" data-meta="${id}" maxlength="${max}" value="${h(value)}" ${extra}></label>`;
}
function firstPage(){
  return `<div class="sheet-pair setup-sheet"><section class="sheet-section"><h2 class="band">Námsgrein og hópur</h2><div class="field-rows">
  <label class="sheet-field"><span>Námsgrein</span><select id="subject-key" data-choice="subject">${option('','Veldu námsgrein',!state.subjectKey)}${subjectOrder.map(k=>option(k,k==='custom'?'Önnur námsgrein':G.presets[k].subject,state.subjectKey===k)).join('')}</select></label>
  ${state.subjectKey==='custom'?`<label class="sheet-field"><span>Heiti námsgreinar</span><input id="custom-subject" data-meta="subject" maxlength="80" value="${h(state.subject)}"></label>`:''}
  ${groupField('Bekkur eða hópur','grade',state.grade,60)}${groupField('Fjöldi nemenda','students',state.students||'',3,'type="number" min="1" max="200"')}
  ${groupField('Skólaár','year',state.year,40)}${groupField('Skóli','school',state.school,100)}
  </div>${state.subjectKey==='math'?`<div class="examples">${btn('math-example','Nota stærðfræðidæmi úr 10. bekk','class="under"')} <span class="note">8 tímabil með lotuverkefnum</span></div>`:''}</section>
  <section class="sheet-section"><h2 class="band">Tímabil</h2><p class="period-hint">Skráðu 3–10 tímabil í þeirri röð sem þau eiga að birtast.</p>
  <div class="period-list ${state.periods.length>5?'double':''}">${periodRows()}</div>${btn('period-add','+ Bæta við tímabili',`class="add" ${state.periods.length===10?'disabled':''}`)}</section></div>`;
}
function categoriesPanel(){
  const total=state.categories.reduce((n,c)=>n+c.weight,0);
  return `<aside class="sheet-section"><div class="card-head"><h2>Námsflokkar</h2><p class="sub">Vægi í lokaeinkunn</p></div>
  <div class="cat-list">${state.categories.map((c,i)=>btn('cat-select',`<span>${h(c.name||'Ónefndur flokkur')}</span><strong>${fmt(c.weight)}%</strong>`,`class="cat-choice" data-index="${i}" aria-pressed="${category===i}"`)).join('')}</div>
  <div class="cat-foot"><div class="rowbetween ${Math.abs(total-100)>.00001?'total-bad':''}"><span>Samtals</span><span>${fmt(total)}%</span></div>${btn('cat-add','+ Bæta við flokki',`class="add" ${state.categories.length>=12?'disabled':''}`)}
  ${total>0&&Math.abs(total-100)>.00001?btn('normalize','Jafna heildarvægi í 100%','class="under"'):''}</div></aside>`;
}
function taskRows(c){
  return c.tasks.map((t,i)=>`<tr><td><input id="task-${i}" data-task="name" data-index="${i}" aria-label="Heiti verkefnis ${i+1}" value="${h(t.name)}" maxlength="100" placeholder="Heiti verkefnis"></td>
    <td><select id="term-${i}" data-task="periodId" data-index="${i}" aria-label="Tímabil verkefnis ${i+1}">${option('','Veldu tímabil',!t.periodId)}${state.periods.map(p=>option(p.id,p.name,t.periodId===p.id)).join('')}</select></td>
    ${c.weighted?`<td><input id="weight-${i}" type="number" step="any" min="0.01" max="1000" data-task="weight" data-index="${i}" aria-label="Vægispunktar verkefnis ${i+1}" value="${h(t.weight)}"></td>`:''}
    <td>${btn('task-options','···',`id="opts-${i}" class="mini" data-index="${i}" title="Valkostir verkefnis ${i+1}" aria-label="Valkostir verkefnis ${i+1}"`)}</td></tr>`).join('');
}
function secondPage(){
  const c=current();
  return `<div class="sheet-pair edit-grid">${categoriesPanel()}<section class="sheet-section task-panel"><div class="card-head task-head"><div class="rowbetween"><h2>${h(c.name||'Ónefndur flokkur')}</h2>
  ${btn('cat-settings','Stilla flokk','id="category-settings"')}</div></div>
  <div class="card-pad"><table class="task-table"><thead><tr><th scope="col">Heiti verkefnis eða prófs</th><th scope="col">Tímabil</th>${c.weighted?'<th class="num" scope="col">Vægi</th>':''}<th scope="col"><span class="sr">Valkostir</span></th></tr></thead><tbody>${taskRows(c)}</tbody></table>
  <div class="task-controls">${btn('task-add','+ Bæta við verkefni',`class="add" id="add-task" ${tasksCount()>=60?'disabled':''}`)}<label class="check"><input type="checkbox" data-choice="weighted" ${c.weighted?'checked':''}>Verkefnin vega misjafnt</label></div>
  ${c.weighted?'<p class="note statusline">Vægispunktar gilda innan flokksins. Verkefni með 20 punkta vegur tvöfalt á við verkefni með 10 punkta.</p>':''}
  <p class="note kbd">Tab færir þig í næsta reit. Enter bætir við nýrri línu.</p></div></section></div>`;
}
const fills=['#f5c3ca','#f8d4ae','#fff0b3','#d3ebd4','#dcd8f4','#cdecf5'];
function sampleGrades(workbook){
  const marks=[6.5,7.5,8,7,8.5,6,9,9.5,5.5,10,4.5,5];
  function roundedWeightedGrade(items){
    let total=0, weight=0;
    for(const item of items){
      if(item.grade===null||!item.weight)continue;
      total+=item.grade*item.weight;
      weight+=item.weight;
    }
    return weight?Math.round(Number((total/weight).toPrecision(15))):null;
  }
  const categories=workbook.categories.map((category,ci)=>{
    // A shared sample mark for tasks in one period gives a genuine half-step mean at any task weights.
    const periods=workbook.periods.map((period,pi)=>{
      const weight=category.tasks.filter(t=>t.period===period).reduce((sum,t)=>sum+t.weight,0);
      return {weight,grade:weight?marks[(ci+pi)%marks.length]:null};
    });
    return {name:category.name,weight:category.weight,periods,grade:roundedWeightedGrade(periods)};
  });
  return {categories,final:roundedWeightedGrade(categories)};
}
function previewPage(){
  const w=S.toWorkbook(state);
  const sample=sampleGrades(w);
  function cell(grade){
    if(grade===null)return '<td>—</td>';
    if(!demo)return '<td></td>';
    const color=fills[grade<5?0:grade<6?1:grade<7?2:grade<8?3:grade<9?4:5];
    return `<td style="background:${color}">${fmt(grade)}</td>`;
  }
  const rows=sample.categories.map(c=>`<tr><th scope="row">${h(c.name)}</th>${c.periods.map(p=>cell(p.grade)).join('')}${cell(c.grade)}<td>${fmt(c.weight)}%</td></tr>`).join('');
  const finalRow=`<tfoot><tr><th scope="row" colspan="${w.periods.length+1}">Lokaeinkunn námsgreinar</th>${cell(sample.final)}<td>100%</td></tr></tfoot>`;
  return `<section class="preview-sheet"><div class="card-head preview-top rowbetween"><div><h2>${h(w.subject)} · ${h(w.grade)}</h2><p class="sub">${h(w.school)} · ${h(w.year)} · ${w.students} nemendur</p></div><label class="check"><input type="checkbox" data-choice="demo" ${demo?'checked':''}>Sýna sýniseinkunnir</label></div>
  <div class="matrix-wrap"><table class="matrix"><caption class="sr">Forskoðun einkunnamyndar eins nemanda</caption><thead><tr><th scope="col">Námsflokkur</th>${w.periods.map(p=>`<th scope="col">${h(p)}</th>`).join('')}<th scope="col">Einkunn flokks</th><th scope="col">Vægi</th></tr></thead><tbody>${rows}</tbody>${finalRow}</table></div>
  <div class="preview-notes">${demo?`<div class="legend">${['Undir 5','5–<6','6–<7','7–<8','8–<9','9–10'].map((v,i)=>`<span style="background:${fills[i]}">${v}</span>`).join('')}</div>`:''}<p class="note">Í sýnidæminu fá verkefni í sama flokki á sama tímabili sömu einkunn. Lokaeinkunn námsgreinar er reiknuð úr heilum flokkseinkunnum og námunduð að heilli tölu. Strik merkir að flokkurinn er ekki metinn á tímabilinu.</p>
  <details class="statusline"><summary>Hvernig nota ég Excel-skjalið?</summary><p class="sub">Færðu nöfn og einkunnir í gula reiti á blaðinu <b>Skráning</b>. Á blaðinu <b>Einkunnamynd</b> velurðu númer nemanda til að sjá yfirlit hans. Á <b>Flokkar</b> sérðu vegið meðaltal og lokaeinkunn. Á <b>Stillingar</b> geturðu breytt heitum og vægi.</p><p class="note">Verkefnaeinkunnir eru heilar eða hálfar tölur frá 1 til 10. Vegið meðaltal hvers flokks er námundað að heilli tölu. Lokaeinkunn námsgreinar er vegið meðaltal heilu flokkseinkunnanna, námundað að heilli tölu þegar allt vegið mat er skráð. Ef þú breytir fjölda verkefna eða tímabilum hér á síðunni þarftu að sækja nýtt skjal og færa fyrri skráningar yfir.</p></details></div></section>`;
}
function showErrors(){
  const box=$('errors');
  errors=attempted?(step===1?S.setupIssues(state):S.editIssues(state)):[];
  box.hidden=!errors.length;
  box.innerHTML=errors.length?`<strong>Áður en þú heldur áfram</strong><ul>${errors.map((err,i)=>`<li>${err.focus?btn('issue',h(err.message),`data-index="${i}"`):h(err.message)}</li>`).join('')}</ul>`:'';
}
function render(){
  $('steps').innerHTML=tabs.map((title,i)=>btn('go',title,`data-index="${i+1}" aria-label="Skref ${i+1}, ${title}" ${i+1===step?'aria-current="step"':''}`)).join('');
  $('title').textContent=titles[step-1];$('intro').textContent=intros[step-1];
  $('content').innerHTML=step===1?firstPage():step===2?secondPage():previewPage();
  $('back').hidden=step===1;$('next').textContent=step===3?'Sækja Excel-skjal':'Áfram';
  updateStatus();showErrors();
}
function go(to){
  if(to===step)return;
  if(to>step){
    if(S.setupIssues(state).length){step=1;attempted=true;render();$('errors').scrollIntoView({block:'nearest'});return;}
    if(to===3&&S.editIssues(state).length){step=2;attempted=true;render();$('errors').scrollIntoView({block:'nearest'});return;}
  }
  attempted=false;step=to;render();persist();focusId('title');window.scrollTo(0,0);
}

function settings(kind,index){
  dialogKind=kind;dialogIndex=index;
  const c=current(), t=c.tasks[index];
  if(kind==='cat'){
    $('dialog-title').textContent='Stillingar námsflokks';
    $('dialog-content').innerHTML=`<div class="dialog-grid"><label class="field">Heiti námsflokks<input data-cat="name" maxlength="80" value="${h(c.name)}"></label>
    <label class="field">Vægi í lokaeinkunn (%)<input type="number" step="any" min="0" max="100" data-cat="weight" value="${h(c.weight)}"></label></div>
    <div class="utility-line">${btn('cat-up','Færa upp',category===0?'disabled':'')}${btn('cat-down','Færa niður',category===state.categories.length-1?'disabled':'')}${btn('cat-remove','Fjarlægja flokk',`class="danger" ${state.categories.length<2?'disabled':''}`)}</div>`;
  }else{
    $('dialog-title').textContent=t.name.trim()||`Verkefni ${index+1}`;
    const targets=state.categories.map((cat,i)=>({cat,i})).filter(({cat,i})=>i!==category&&!(t.linkId&&cat.tasks.some(x=>x.linkId===t.linkId)));
    const linked=t.linkId?state.categories.filter((cat,i)=>i!==category&&cat.tasks.some(x=>x.linkId===t.linkId)).map(cat=>cat.name):[];
    $('dialog-content').innerHTML=`<h3>Viðbótarmat</h3><p class="sub">„Lokið“ hækkar einkunn verkefnisins og „Ólokið“ lækkar hana um valið gildi. Veldu gildi frá 0,5 til 5 í hálfum skrefum.</p>
    <div class="modlist">${t.mods.map((m,i)=>`<div class="modrow"><label class="field">Heiti viðbótar<input data-mod="name" data-index="${i}" maxlength="60" value="${h(m.name)}"></label><label class="field">± gildi<input type="number" step="0.5" min="0.5" max="5" data-mod="delta" data-index="${i}" value="${h(m.delta)}"></label>${mini('mod-remove','×','Fjarlægja viðbót',i)}</div>`).join('')}</div>
    ${btn('mod-add','+ Bæta við viðbót',t.mods.length>=3?'disabled':'')}
    <hr class="divider"><h3>Meta verkefnið í fleiri flokkum</h3><p class="sub">Heiti og tímabil fylgjast að. Einkunn og vægi eru skráð sérstaklega í hvorum flokki.</p>
    ${linked.length?`<p class="note statusline">Einnig metið í ${h(linked.join(', '))}.</p>`:''}
    ${targets.length?`<div class="section-fields"><label class="field">Námsflokkur<select id="link-target">${targets.map(x=>option(x.i,x.cat.name,false)).join('')}</select></label><div style="align-self:end">${btn('task-link','Tengja við flokk',tasksCount()>=60?'disabled':'')}</div></div>`:''}
    <hr class="divider"><div class="utility-line">${btn('task-up','Færa upp',index===0?'disabled':'')}${btn('task-down','Færa niður',index===c.tasks.length-1?'disabled':'')}${btn('task-remove','Fjarlægja verkefni','class="danger"')}</div>`;
  }
  if(!$('options').open)$('options').showModal();
}
function fileDownload(data,name,type){
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type}));
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
}
const baseName=()=>('Einkunnamynd_'+(state.subject||'Uppsetning')+'_'+state.grade+'_'+state.year).replace(/[^\p{L}\p{N}_-]+/gu,'_').slice(0,110);
async function excel(){
  if(S.setupIssues(state).length||S.editIssues(state).length){go(2);return;}
  const button=$('next');button.disabled=true;button.textContent='Bý til skjalið…';
  try{
    await new Promise(resolve=>setTimeout(resolve,25));
    const bytes=G.zip(G.xlsxParts(S.toWorkbook(state),WORKBOOK_BUNDLE));
    fileDownload(bytes,baseName()+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    toast('Excel-skjalið er tilbúið. Skráðu nöfn og einkunnir á blaðinu „Skráning“.');
  }catch{toast('Ekki tókst að búa til Excel-skjalið. Uppsetningin er enn geymd.');}
  finally{button.disabled=false;button.textContent='Sækja Excel-skjal';}
}
function move(list,i,delta){const j=i+delta;if(j>=0&&j<list.length)[list[i],list[j]]=[list[j],list[i]];}
function addTask(){
  if(tasksCount()>=60){toast('Mest 60 matsliðir komast í skjalið.');return;}
  checkpoint();const c=current();c.tasks.push(S.task());render();persist();focusId('task-'+(c.tasks.length-1));
}
function changeSubject(select){
  const next=select.value;
  if(!next){select.value=state.subjectKey;return;}
  if(state.subjectKey&&state.categories.some(c=>c.tasks.some(S.used))&&!confirm('Skipta um námsgrein og setja inn námsflokka hennar? Tímabilin haldast.')){select.value=state.subjectKey;return;}
  checkpoint();state.subjectKey=next;state.subject=next==='custom'?'':G.presets[next].subject;state.categories=S.categories(next);category=0;
  if(next==='custom')state.categories[0].name='';
  render();persist();focusId(next==='custom'?'custom-subject':'subject-key');
}
function selectChange(e){
  const el=e.target;
  if(el.dataset.choice==='subject'){changeSubject(el);return;}
  if(el.dataset.choice==='weighted'){checkpoint();current().weighted=el.checked;render();persist();return;}
  if(el.dataset.choice==='demo'){demo=el.checked;render();return;}
}
document.addEventListener('change',selectChange);
function changeField(e){
  const el=e.target,d=el.dataset;
  if(!('meta' in d||'period' in d||'task' in d||'cat' in d||'mod' in d))return;
  if(el!==editTarget){checkpoint();editTarget=el;}
  const number=()=>Number(el.value.replace(',','.'))||0;
  if(d.meta){state[d.meta]=d.meta==='students'?number():el.value;}
  if('period' in d)state.periods[+d.period].name=el.value;
  if(d.task){
    const t=current().tasks[+d.index];t[d.task]=d.task==='weight'?number():el.value;
    if(t.linkId&&['name','periodId'].includes(d.task))for(const c of state.categories)for(const other of c.tasks)if(other.linkId===t.linkId)other[d.task]=t[d.task];
  }
  if(d.cat)current()[d.cat]=d.cat==='weight'?number():el.value;
  if(d.mod)current().tasks[dialogIndex].mods[+d.index][d.mod]=d.mod==='delta'?number():el.value;
  persist();if(attempted)showErrors();
}
document.addEventListener('input',changeField);
document.addEventListener('focusout',e=>{if(e.target===editTarget)editTarget=null;});
document.addEventListener('keydown',e=>{
  if($('options').open||e.isComposing||e.repeat||e.key!=='Enter'||!e.target.dataset.task||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
  e.preventDefault();
  const idx=+e.target.dataset.index, t=current().tasks[idx];
  if(!t.name.trim()){focusId('task-'+idx);return;}
  if(!t.periodId){focusId('term-'+idx);return;}
  addTask();
});
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-action]');if(!b)return;
  const a=b.dataset.action,i=Number(b.dataset.index),c=current();
  if(a==='go'){go(i);return;}
  if(a==='issue'){
    const err=errors[i];if(!err)return;
    if(err.category!==undefined){category=err.category;render();}
    if(err.focus==='category-settings'){settings('cat');return;}
    if(err.focus?.startsWith('opts-')){settings('task',Number(err.focus.slice(5)));return;}
    focusId(err.focus);return;
  }
  if(a==='cat-select'){category=i;render();persist();return;}
  if(a==='cat-settings'){settings('cat');return;}
  if(a==='task-options'){settings('task',i);return;}
  if(a==='task-add'){addTask();return;}
  if(a==='period-add'&&state.periods.length>=10)return;
  if(a==='period-remove'){
    if(state.periods.length<=3)return;
    if(state.categories.some(cat=>cat.tasks.some(t=>t.periodId===state.periods[i].id))){toast('Veldu annað tímabil fyrir verkefnin sem tilheyra þessu tímabili áður en þú fjarlægir það.');return;}
  }
  if(a==='math-example'&&state.periods.some(p=>p.name.trim())&&!confirm('Setja inn átta tímabil og lotuverkefni stærðfræðidæmisins í stað núverandi tímabila og verkefna?'))return;
  if(a==='cat-add'&&state.categories.length>=12)return;
  if(a==='cat-remove'&&(state.categories.length<2||!confirm('Fjarlægja þennan námsflokk og verkefnin hans?')))return;
  if(a==='task-link'&&(!c.tasks[dialogIndex].name.trim()||!c.tasks[dialogIndex].periodId)){toast('Skráðu heiti og tímabil verkefnisins fyrst.');return;}
  checkpoint();let focus=null;
  switch(a){
    case 'period-add':state.periods.push(S.period());focus='period-'+(state.periods.length-1);break;
    case 'period-remove':state.periods.splice(i,1);focus='period-'+Math.min(i,state.periods.length-1);break;
    case 'period-up':case 'period-down':{const delta=a==='period-up'?-1:1;move(state.periods,i,delta);focus='period-'+(i+delta);break;}
    case 'math-example':{
      const sample=S.legacy(G.initial('math'));state.periods=sample.periods;state.categories=sample.categories;category=0;toast('Átta tímabil og lotuverkefni eru komin inn.');break;
    }
    case 'cat-add':state.categories.push({name:'Nýr námsflokkur',weight:0,weighted:false,tasks:[]});category=state.categories.length-1;render();persist();settings('cat');$('dialog-content').querySelector('input').select();return;
    case 'cat-remove':state.categories.splice(category,1);category=Math.min(category,state.categories.length-1);$('options').close();break;
    case 'cat-up':case 'cat-down':{const delta=a==='cat-up'?-1:1;move(state.categories,category,delta);category+=delta;settings('cat');break;}
    case 'normalize':{
      const total=state.categories.reduce((n,cat)=>n+Math.max(0,cat.weight),0);
      const scaled=state.categories.map(cat=>10000*Math.max(0,cat.weight)/total);
      const rounded=scaled.map(Math.floor);
      const order=scaled.map((v,i)=>({i,left:v-rounded[i]})).sort((a,b)=>b.left-a.left);
      const rest=10000-rounded.reduce((n,v)=>n+v,0);
      for(let k=0;k<rest;k++)rounded[order[k].i]++;
      state.categories.forEach((cat,i)=>cat.weight=rounded[i]/100);break;
    }
    case 'task-up':case 'task-down':{const delta=a==='task-up'?-1:1;move(c.tasks,dialogIndex,delta);dialogIndex+=delta;settings('task',dialogIndex);break;}
    case 'task-remove':c.tasks.splice(dialogIndex,1);$('options').close();break;
    case 'mod-add':c.tasks[dialogIndex].mods.push({name:'',delta:0.5});settings('task',dialogIndex);break;
    case 'mod-remove':c.tasks[dialogIndex].mods.splice(i,1);settings('task',dialogIndex);break;
    case 'task-link':{
      const t=c.tasks[dialogIndex],target=state.categories[+$('link-target').value];
      t.linkId ||= S.uid();const copy={...G.clone(t),mods:[],weight:target.weighted?t.weight:10};
      if(target.tasks.length===1&&!S.used(target.tasks[0]))target.tasks[0]=copy;else target.tasks.push(copy);
      settings('task',dialogIndex);toast('Verkefnið er nú metið í báðum flokkum.');break;
    }
  }
  render();persist();focusId(focus);
});
$('options').addEventListener('close',()=>{const focus=dialogKind==='cat'?'category-settings':'opts-'+dialogIndex;dialogKind=null;render();focusId(focus);});
$('next').onclick=()=>{if(step===3)excel();else go(step+1);};
$('back').onclick=()=>go(step-1);
$('undo').onclick=()=>history(undo,redo);$('redo').onclick=()=>history(redo,undo);
$('save-config').onclick=()=>{fileDownload(JSON.stringify(state,null,2),baseName()+'_stillingar.json','application/json');toast('Uppsetningin var vistuð í skrá.');};
$('open-config').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{if(file.size>220000)throw Error('Skráin er of stór.');
    const imported=S.read(JSON.parse(await file.text()));checkpoint();state=imported;category=0;step=1;attempted=false;render();persist();toast('Vistaða uppsetningin er opin.');}
  catch(error){toast('Ekki tókst að opna uppsetninguna. '+(error instanceof SyntaxError?'Veldu JSON-stillingaskrá.':error.message));}
  e.target.value='';
};
render();


