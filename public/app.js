'use strict';
const $=id=>document.getElementById(id);
const keys=['kcal','protein','carbs','fat'], labels=['Calories (kcal)','Protein (g)','Carbs (g)','Fat (g)'];
const catalog=[['egg','1 large',72,6,0.4,5,0.2],['banana','1 medium',105,1.3,27,0.4,14.4],['apple','1 medium',95,0.5,25,0.3,18.9],['rice','1 cup cooked',205,4.3,45,0.4,0.1],['chicken','100 g cooked',165,31,0,3.6,0],['oats','40 g dry',150,5,27,3,0.4],['milk','1 cup',149,8,12,8,12.3],['yogurt','170 g plain Greek',100,17,6,0,6],['bread','1 slice',80,3,15,1,1.5],['tofu','100 g',144,17,3,9,0.6]].map(([name,unit,...values])=>({name,unit,...Object.fromEntries(keys.map((k,i)=>[k,values[i]])),sugar:values[4]}));
const storage='daily-plate-v1', empty={version:1,entries:[],favorites:[],foods:[],targets:{kcal:0,protein:0}};
function valid(s){
 const number=n=>Number.isFinite(n)&&n>=0, food=f=>f&&typeof f.name==='string'&&f.name.trim()&&typeof f.unit==='string'&&keys.every(k=>number(f[k]))&&(f.sugar==null||number(f.sugar))&&number(f.qty)&&f.qty>0;
 return s?.version===1&&s.targets&&['kcal','protein'].every(k=>number(s.targets[k]))&&Array.isArray(s.entries)&&s.entries.every(e=>food(e)&&typeof e.id==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(e.date))&&[s.foods,s.favorites].every(a=>Array.isArray(a)&&a.every(food));
}
let state=structuredClone(empty), readable=true;
try{const raw=localStorage.getItem(storage);if(raw){state=JSON.parse(raw);if(!valid(state))throw Error();}}catch{state=structuredClone(empty);readable=false;$('message').textContent='Stored data could not be read. Restore a backup in Settings to continue.'}
function change(edit,restore=false){const next=structuredClone(state);edit(next);try{if(!readable&&!restore)throw Error();if(!valid(next))throw Error();localStorage.setItem(storage,JSON.stringify(next));state=next;readable=true;render();return true;}catch{alert('Could not save. Check storage and values.');return false;}}
function day(offset=0){const d=new Date();d.setDate(d.getDate()+offset);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
let selected=day(),stream=null,scanTimer;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const round=n=>Math.round(n*10)/10;
function stop(){clearTimeout(scanTimer);stream?.getTracks().forEach(t=>t.stop());stream=null;}
function open(title,html){stop();$('body').innerHTML='<h2>'+esc(title)+'</h2>'+html;if(!$('panel').open)$('panel').showModal();}
$('close').onclick=()=>$('panel').close();$('panel').onclose=stop;
function render(){
 $('date').value=selected;const title=selected===day()?'Today':selected===day(-1)?'Yesterday':selected;
 $('heading').textContent=title;for(const id of ['today','yesterday'])$(id).className=title.toLowerCase()===id?'active':'';
 const entries=state.entries.filter(e=>e.date===selected),sum=k=>round(entries.reduce((a,e)=>a+e[k]*e.qty,0)),target=k=>state.targets[k]?' / '+state.targets[k]:'';
 const known=entries.filter(e=>e.sugar!=null);
 const grams=round(known.reduce((total,e)=>total+e.qty*e.sugar,0));
 let sugar=grams+' g';
 if(known.length<entries.length)sugar=known.length?sugar+' logged (partial)':'unknown';
 $('totals').innerHTML='<strong>'+sum('kcal')+target('kcal')+'</strong> kcal<p>Protein '+sum('protein')+target('protein')+' g</p>Carbs '+sum('carbs')+' g · Fat '+sum('fat')+' g · Total sugar '+sugar;
 $('diary').innerHTML=entries.length?'':'<p>No meals logged for this day.</p>';
 entries.forEach(e=>{const a=document.createElement('article');a.innerHTML='<b>'+esc(e.name)+'</b><small>'+esc(e.qty)+' × '+esc(e.unit)+' · '+round(e.kcal*e.qty)+' kcal · Sugar '+(e.sugar==null?'unknown':round(e.sugar*e.qty)+' g')+'</small>';button(a,'Edit',()=>review(e));$('diary').append(a);});
}
function button(parent,title,action){const b=document.createElement('button');b.textContent=title;b.onclick=action;parent.append(b);}
for(const [id,n] of [['today',0],['yesterday',-1]])$(id).onclick=()=>{selected=day(n);render();};
$('date').onchange=e=>{if(e.target.value)selected=e.target.value;render();};
function field(id,title,value,type='text',required=true){return '<label>'+title+'<input '+(required?'required':'')+' id="'+id+'" type="'+type+'" '+(type==='number'?'min="0" step="any"':'')+' value="'+esc(value)+'"></label>';}
function review(food={}){
 open('Review meal','<form id="entry">'+field('name','Food or meal',food.name)+field('unit','One serving is',food.unit||'1 serving')+field('qty','Servings eaten',food.qty??1,'number')+'<p>Nutrition per serving</p>'+keys.map((k,i)=>field(k,labels[i],food[k],'number')).join('')+field('sugar','Total sugar (g, optional)',food.sugar,'number',false)+'<label><input style="width:auto" id="favorite" type="checkbox"> Save to meals</label><label><input style="width:auto" id="custom" type="checkbox" '+(food.barcode?'checked':'')+'> Save as custom food</label><button class="primary">Save entry</button></form>');
 $('qty').min='0.001';$('entry').onsubmit=ev=>{ev.preventDefault();const f={name:$('name').value.trim(),unit:$('unit').value.trim(),qty:Number($('qty').value),barcode:food.barcode||'',...($('sugar').value===''?{}:{sugar:Number($('sugar').value)}),...Object.fromEntries(keys.map(k=>[k,Number($(k).value)]))};
 if(change(s=>{const e={...f,id:food.id||crypto.randomUUID(),date:food.date||selected};const i=s.entries.findIndex(x=>x.id===e.id);if(i>=0)s.entries[i]=e;else s.entries.push(e);if($('favorite').checked)s.favorites.push(f);if($('custom').checked){s.foods=s.foods.filter(x=>f.barcode?x.barcode!==f.barcode:x.name!==f.name);s.foods.push(f);}}))$('panel').close();};
 if(food.id)button($('body'),'Delete entry',()=>{if(confirm('Delete this entry?')&&change(s=>s.entries=s.entries.filter(x=>x.id!==food.id)))$('panel').close();});
}
$('describe').onclick=()=>{
 open('Describe a meal','<label>Type a meal or use keyboard dictation<textarea id="words" placeholder="2 eggs and 1 banana"></textarea></label><button id="estimate">Review estimate</button><details><summary>Browse foods</summary><div id="foods"></div></details>');
 const foods=[...state.foods,...catalog];foods.forEach(f=>button($('foods'),f.name,()=>review({...f,qty:1})));
 $('estimate').onclick=()=>{const name=$('words').value.trim();if(!name)return;
 const parts=name.toLowerCase().split(/\s+and\s+|[,;+]/).map(x=>x.trim()).filter(Boolean);
 const matched=parts.map(part=>{const m=part.match(/^(?:(\d+(?:\.\d+)?|one|two|three|a|an)\s+)?(.+)$/);const f=m&&foods.find(f=>[f.name.toLowerCase(),f.name.toLowerCase()+'s'].includes(m[2]));return f&&{f,n:Number(m[1]||1)||({one:1,two:2,three:3,a:1,an:1}[m[1]])};});
 const full=matched.length&&matched.every(Boolean);if(!full)alert('Some foods or portions need label values. Enter nutrition for the whole meal.');
 const sugar=full&&matched.every(x=>x.f.sugar!=null)?{sugar:round(matched.reduce((total,x)=>total+x.n*x.f.sugar,0))}:{};
 review({name,unit:'1 described meal',...sugar,...(full?Object.fromEntries(keys.map(k=>[k,round(matched.reduce((a,x)=>a+x.n*x.f[k],0))])):{})});};
};
$('saved').onclick=()=>{open('Saved meals',state.favorites.length?'':'<p>Select “Save to meals” when reviewing an entry.</p>');state.favorites.forEach(f=>button($('body'),f.name,()=>{if(change(s=>s.entries.push({...f,date:selected,id:crypto.randomUUID()})))$('panel').close();}));};
$('scan').onclick=()=>{
 open('Scan barcode','<video id="video" muted playsinline></video><p id="hint">Scan a package or enter its code to reuse a local label.</p><button id="camera">Start camera</button>'+field('code','Package barcode','')+'<button id="lookup">Use label</button>');
 const video=$('video');function lookup(code){const f=state.foods.find(x=>code&&x.barcode===code);review({...f,barcode:code});}
 $('lookup').onclick=()=>lookup($('code').value.trim());
 $('camera').onclick=async()=>{try{if(!window.BarcodeDetector)throw Error();const detector=new BarcodeDetector();const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}}});if(!video.isConnected||!$('panel').open){media.getTracks().forEach(t=>t.stop());return;}stop();stream=media;video.srcObject=media;await video.play();
 async function tick(){if(!stream||!video.isConnected)return;try{const [hit]=await detector.detect(video);if(hit){lookup(hit.rawValue);return;}}catch{}scanTimer=setTimeout(tick,200);}tick();
 }catch{stop();$('hint').textContent='Camera scanning is unavailable. Enter the barcode and use the package label.';}};
};
$('settings').onclick=()=>{open('Settings','<form id="goals">'+field('cal','Daily calorie target',state.targets.kcal,'number')+field('pro','Daily protein target (g)',state.targets.protein,'number')+'<button>Save targets</button></form><h2>Backup</h2><button id="export">Export to Files</button><label>Restore backup<input type="file" id="import" accept=".json,application/json"></label>');
 $('goals').onsubmit=e=>{e.preventDefault();if(change(s=>s.targets={kcal:Number($('cal').value),protein:Number($('pro').value)}))$('panel').close();};
 $('export').onclick=()=>{const a=document.createElement('a');const url=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}));a.href=url;a.download='daily-plate-backup-'+day()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);};
 $('import').onchange=async e=>{try{const s=JSON.parse(await e.target.files[0].text());if(!valid(s))throw Error();if(confirm('Replace this device’s diary, saved meals, custom foods and targets with this backup?')&&change(n=>Object.assign(n,s),true))$('panel').close();}catch{alert('This file is not a valid Daily Plate backup.');}};
};
render();if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js');
