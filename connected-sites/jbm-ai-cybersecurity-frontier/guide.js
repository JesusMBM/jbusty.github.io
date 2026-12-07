import { estimateCost } from './calculations.mjs'
const el=(tag,text,attrs={})=>{const n=document.createElement(tag);if(text!==null&&text!==undefined)n.textContent=text;Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));return n}
const paragraph=(text,cls)=>el('p',text,cls?{class:cls}:{})
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:3,maximumFractionDigits:3}).format(n)
const number=n=>new Intl.NumberFormat('en-US',{maximumFractionDigits:0}).format(n)
const menu=document.querySelector('.research-menu')
document.addEventListener('click',e=>{if(menu&&!menu.contains(e.target))menu.open=false})
menu?.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus()}})
if(location.pathname.includes('/research/'))document.querySelectorAll('[data-guide]').forEach(a=>{if(a.dataset.guide!=='honeyquest')a.href='../'+a.dataset.guide+'/'})
document.querySelectorAll('.contents a').forEach(a=>a.addEventListener('click',()=>{const target=document.getElementById(a.hash.slice(1));if(target){target.setAttribute('tabindex','-1');target.focus({preventScroll:true})}}))
function tabs(root,data,kind){
 const controls=el('div',null,{class:'controls',role:kind==='openness'?'tablist':'group','aria-label':kind==='openness'?'Model access types':'Software lifecycle stages'})
 const panel=el('div',null,{class:'panel',id:`panel-${kind}`,'aria-live':'polite'});if(kind==='openness')panel.setAttribute('role','tabpanel')
 const buttons=data.items.map((item,i)=>{const b=el('button',item.label,{type:'button',id:`${kind}-${i}`,'aria-controls':panel.id});if(kind==='openness')b.setAttribute('role','tab');controls.append(b);return b})
 function show(i){buttons.forEach((b,k)=>{b.setAttribute(kind==='openness'?'aria-selected':'aria-pressed',String(k===i));if(kind==='openness')b.tabIndex=k===i?0:-1});panel.replaceChildren();const item=data.items[i];panel.append(el('h4',item.title),paragraph(item.text));panel.setAttribute('aria-labelledby',buttons[i].id)
 if(item.example)panel.append(paragraph('Example: '+item.example));if(item.evidence)panel.append(paragraph('What a team can show: '+item.evidence));
 if(item.layers){const list=el('dl',null,{class:'glossary'});item.layers.forEach(row=>{const d=el('div');d.append(el('dt',row.name+' — '+row.state),el('dd',row.explanation));list.append(d)});panel.append(list)}
 }
 buttons.forEach((b,i)=>{b.addEventListener('click',()=>show(i));b.addEventListener('keydown',e=>{if(kind!=='openness')return;let next;if(e.key==='ArrowRight')next=(i+1)%buttons.length;else if(e.key==='ArrowLeft')next=(i-1+buttons.length)%buttons.length;else if(e.key==='Home')next=0;else if(e.key==='End')next=buttons.length-1;if(next!==undefined){e.preventDefault();show(next);buttons[next].focus()}})});root.append(controls,panel);show(data.defaultIndex||0)
}
function quiz(root,data){
 const form=el('form');const group=el('fieldset');group.append(el('legend',data.question));const options=el('div',null,{class:'quiz-options'});
 data.options.forEach((o,i)=>{const label=el('label',null,{class:'quiz-option'}),input=el('input',null,{type:'radio',name:'answer',value:String(i),required:''});label.append(input,el('span',o.label));options.append(label)});group.append(options);const submit=el('button','Check my answer',{type:'submit'});const feedback=el('div',null,{class:'feedback hidden','aria-live':'polite'});form.append(group,submit);form.addEventListener('submit',e=>{e.preventDefault();const chosen=Number(new FormData(form).get('answer'));feedback.classList.remove('hidden');feedback.replaceChildren(el('strong',data.options[chosen].correct?'That matches this example.':'Here is the distinction.'),paragraph(data.options[chosen].feedback));});root.append(form,feedback)
}
function decoys(root,data){
 const form=el('form');const intro=paragraph(data.question);const table=el('table');const caption=el('caption','Practice scenario — invented for this guide');table.append(caption);const head=el('thead'),hr=el('tr');['Example item','Looks like a decoy','I would investigate'].forEach(s=>hr.append(el('th',s,{scope:'col'})));head.append(hr);table.append(head);const body=el('tbody');
 data.items.forEach((item,i)=>{const row=el('tr');row.append(el('th',item.label,{scope:'row'}));['decoy','investigate'].forEach(k=>{const cell=el('td');cell.append(el('input',null,{type:'checkbox',name:`${k}-${i}`,'aria-label':`${k==='decoy'?'Mark as decoy':'Investigate'}: ${item.label}`}));row.append(cell)});body.append(row)});table.append(body);const wrap=el('div',null,{class:'table-scroll',tabindex:'0',role:'region','aria-label':'Decoy exercise'});wrap.append(table);const submit=el('button','Explain my choices',{type:'submit'}),reset=el('button','Reset',{type:'reset'}),buttons=el('div',null,{class:'controls'});buttons.append(submit,reset);const feedback=el('div',null,{class:'feedback hidden','aria-live':'polite'});form.append(intro,wrap,buttons);form.addEventListener('submit',e=>{e.preventDefault();const values=new FormData(form);feedback.replaceChildren();data.items.forEach((item,i)=>{const d=values.has(`decoy-${i}`),investigate=values.has(`investigate-${i}`);feedback.append(el('strong',item.label),paragraph(item.explanation),paragraph(d&&investigate?'You both marked this as a decoy and chose to investigate it. Recognizing a warning and changing a choice are separate behaviors.':investigate?'You chose to investigate this item. This exercise records a choice, not a real attack.':d?'You marked this item as a possible decoy. That is a judgment within this invented example.':'You left this item unselected.'))});feedback.classList.remove('hidden')});form.addEventListener('reset',()=>{feedback.classList.add('hidden');feedback.replaceChildren()});root.append(form,feedback)
}
function calculator(root,data){
 const grid=el('div',null,{class:'form-grid'}),modelLabel=el('label',null,{class:'field'});modelLabel.append(el('span','Model and provider'));const select=el('select',null);data.models.forEach((m,i)=>select.append(el('option',m.name,{value:String(i)})));modelLabel.append(select);grid.append(modelLabel)
 const values={turns:8,contextK:24,outputK:2};const inputs={};
 [['turns','Steps in the task',2,24,1],['contextK','Repeated background text (thousand tokens)',4,260,4],['outputK','New answer at each step (thousand tokens)',1,12,1]].forEach(([key,label,min,max,step])=>{const field=el('label',null,{class:'field'}),output=el('output',String(values[key]));field.append(el('span',label),output);const input=el('input',null,{type:'range',min,max,step,value:values[key],'aria-label':label});input.addEventListener('input',()=>{values[key]=Number(input.value);output.textContent=input.value;update()});inputs[key]=input;field.append(input);grid.append(field)})
 const receipt=el('div',null,{class:'receipt','aria-live':'polite'}),note=el('div',null,{class:'calculation-note'});root.append(grid,receipt,note);select.addEventListener('change',update)
 function update(){const model=data.models[Number(select.value)],r=estimateCost(values,model);receipt.replaceChildren();note.replaceChildren();if(!r.valid){note.append(paragraph(r.reason));return}
 for(const [label,amount] of [['Without cached text',r.uncached],['With eligible reused text cached',r.cached]]){const box=el('div');box.append(el('span',label),el('strong',money(amount)));receipt.append(box)}
 note.append(paragraph(`${number(r.inputTokens)} input tokens and ${number(r.outputTokens)} output tokens across ${values.turns} steps. The busiest step contains ${number(r.maxInputTokens)} input tokens.`));note.append(paragraph(`${number(r.cacheReadTokens)} tokens are priced as cache reads. ${number(r.cacheWriteTokens)} are fresh input tokens, including cache writes where applicable. The first input is not a cache hit.`));note.append(paragraph(model.notes||''));if(r.longSteps)note.append(paragraph(`${r.longSteps} steps use the provider’s higher long-context rates.`));note.append(paragraph(data.assumptions));const source=el('a','Check this provider’s current pricing',{href:model.source});note.append(source)
 }
 update()
}
function comparison(root,data){
 const tools=el('div',null,{class:'board-tools'}),label=el('label','Sort by '),sort=el('select',null,{class:'board-select'});[['task','Illustrative task cost'],['input','Input text price'],['output','Output text price'],['name','Model name']].forEach(([value,text])=>sort.append(el('option',text,{value})));label.append(sort);const only=el('label'),checkbox=el('input',null,{type:'checkbox'});only.append(checkbox,document.createTextNode(' Downloadable weights only'));tools.append(label,only);const tableWrap=el('div',null,{class:'table-scroll',tabindex:'0',role:'region','aria-label':'Model pricing comparison'}),chart=el('div',null,{class:'cost-chart'});root.append(tools,paragraph('All amounts are US dollars. Input and output rates are per one million text tokens. Task cost uses the same illustrative eight-step task for every model; it is not a quality score.'),tableWrap,chart);sort.addEventListener('change',update);checkbox.addEventListener('change',update)
 function update(){const rows=data.models.filter(m=>!checkbox.checked||m.openWeights).map(m=>({...m,task:estimateCost({turns:8,contextK:24,outputK:2},m).uncached}));rows.sort((a,b)=>sort.value==='name'?a.name.localeCompare(b.name):a[sort.value]-b[sort.value]);const table=el('table'),head=el('thead'),tr=el('tr');['Model','Input','Output','Task cost','Downloadable weights'].forEach(s=>tr.append(el('th',s,{scope:'col'})));head.append(tr);table.append(head);const body=el('tbody');rows.forEach(m=>{const row=el('tr'),name=el('th',null,{scope:'row'});name.append(el('a',m.name,{href:m.source}));row.append(name,...[money(m.input),money(m.output),money(m.task),m.openWeights?'Yes; check license':'No'].map(s=>el('td',s)));body.append(row)});table.append(body);tableWrap.replaceChildren(table);chart.replaceChildren(el('h4','Cost of the same example task'));if(!rows.length){chart.append(paragraph('No verified downloadable models in this snapshot.'));return}const max=Math.max(...rows.map(r=>r.task));rows.forEach(m=>{const row=el('div',null,{class:'chart-row'}),track=el('div'),bar=el('div',null,{class:'chart-bar','aria-hidden':'true'});bar.style.width=`${max?m.task/max*100:0}%`;track.append(bar);row.append(el('span',m.name),track,el('span',money(m.task)));chart.append(row)})}
 update()
}
for(const wrapper of document.querySelectorAll('[data-interactive]')){
 const data=JSON.parse(wrapper.querySelector('.interactive-data').textContent),root=wrapper.querySelector('.interactive-body'),kind=wrapper.dataset.interactive;
 if(kind==='lifecycle'||kind==='openness')tabs(root,data,kind);else if(kind==='quiz')quiz(root,data);else if(kind==='decoys')decoys(root,data);else if(kind==='cost')calculator(root,data);else if(kind==='comparison')comparison(root,data)
}
const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches
const finePointer=window.matchMedia('(hover: hover) and (pointer: fine)').matches
const progressBar=document.querySelector('.scroll-progress')
const siteHeader=document.querySelector('.site-header')
let progressFrame=0
function updateProgress(){
 const scrolled=window.scrollY||document.documentElement.scrollTop||0
 const max=document.documentElement.scrollHeight-window.innerHeight
 const progress=max>0?Math.min(1,Math.max(0,scrolled/max)):0
 progressBar?.style.setProperty('--progress',String(progress))
 siteHeader?.classList.toggle('scrolled',scrolled>12)
 progressFrame=0
}
window.addEventListener('scroll',()=>{if(progressFrame)return;progressFrame=requestAnimationFrame(updateProgress)},{passive:true})
updateProgress()
const revealNodes=document.querySelectorAll('.guide-body > section, .cards article, .callout, .flow, .interactive, .table-scroll')
if(reduceMotion||!('IntersectionObserver' in window)){
 revealNodes.forEach(node=>node.classList.add('reveal','is-visible'))
}else{
 const revealObserver=new IntersectionObserver(entries=>{
  entries.forEach(entry=>{if(!entry.isIntersecting)return;entry.target.classList.add('is-visible');revealObserver.unobserve(entry.target)})
 },{threshold:0.12,rootMargin:'0px 0px -5% 0px'})
 revealNodes.forEach(node=>{node.classList.add('reveal');revealObserver.observe(node)})
}
const tocLinks=[...document.querySelectorAll('.contents a[href^="#"]')]
const tocPairs=tocLinks.flatMap(link=>{const section=document.getElementById(decodeURIComponent(link.getAttribute('href').slice(1)));return section?[[section,link]]:[]})
if(tocPairs.length&&'IntersectionObserver' in window){
 const seen=new Set()
 const spy=new IntersectionObserver(entries=>{
  entries.forEach(entry=>{if(entry.isIntersecting)seen.add(entry.target);else seen.delete(entry.target)})
  let current=null,best=Infinity
  seen.forEach(section=>{const distance=Math.abs(section.getBoundingClientRect().top);if(distance<best){best=distance;current=section}})
  tocPairs.forEach(([section,link])=>link.classList.toggle('is-active',section===current))
 },{rootMargin:'-18% 0px -55% 0px',threshold:[0.1,0.25,0.5]})
 tocPairs.forEach(([section])=>spy.observe(section))
}
if(!reduceMotion&&finePointer){
 document.querySelectorAll('.cards article, .interactive, .takeaways, .flow, .callout').forEach(node=>{
  node.addEventListener('pointermove',event=>{
   const rect=node.getBoundingClientRect()
   if(!rect.width||!rect.height)return
   node.style.setProperty('--spot-x',`${((event.clientX-rect.left)/rect.width)*100}%`)
   node.style.setProperty('--spot-y',`${((event.clientY-rect.top)/rect.height)*100}%`)
  },{passive:true})
 })
}
document.querySelectorAll('.flow ol').forEach(list=>{
 const items=[...list.querySelectorAll('li')]
 if(!items.length)return
 let idx=0,paused=reduceMotion,timer=null
 const activate=i=>{idx=i;items.forEach((li,k)=>li.classList.toggle('is-step-active',k===idx))}
 items.forEach((li,k)=>{
  li.addEventListener('click',()=>{paused=true;if(timer){clearInterval(timer);timer=null}activate(k)})
  li.addEventListener('mouseenter',()=>{if(!paused)activate(k)})
 })
 activate(0)
 if(!reduceMotion&&'IntersectionObserver' in window){
  const flowIo=new IntersectionObserver(entries=>{
   entries.forEach(entry=>{
    if(entry.isIntersecting&&!paused&&!timer){timer=setInterval(()=>activate((idx+1)%items.length),1900)}
    else if(!entry.isIntersecting&&timer){clearInterval(timer);timer=null}
   })
  },{threshold:0.25})
  flowIo.observe(list)
 }
})

function svgDefs(){
 return `<defs>
  <linearGradient id="ve-g" x1="0" y1="0" x2="1" y2="0">
   <stop offset="0" stop-color="#7c3aed"/><stop offset=".5" stop-color="#a78bfa"/><stop offset="1" stop-color="#e879f9"/>
  </linearGradient>
  <linearGradient id="ve-ok" x1="0" y1="0" x2="0" y2="1">
   <stop offset="0" stop-color="#86efac"/><stop offset="1" stop-color="#d8b4fe"/>
  </linearGradient>
 </defs>`
}
function svgStage(inner){
 return `<svg viewBox="0 0 720 220" class="ve-stage" aria-hidden="true" focusable="false">${svgDefs()}${inner}</svg>`
}
function veNode(x,y,shortLabel,sub,i,{r=26,decoy=false}={}){
 return `<g class="ve-node" data-node="${i}">
  ${decoy?`<circle class="ve-alert-ring" cx="${x}" cy="${y}" r="${r+16}"/>`:''}
  <circle class="ve-halo" cx="${x}" cy="${y}" r="${r+12}"/>
  <circle class="ve-core" cx="${x}" cy="${y}" r="${r}"/>
  <text class="ve-core-label" x="${x}" y="${y+4}" text-anchor="middle">${shortLabel}</text>
  <text class="ve-sub" x="${x}" y="${y+r+22}" text-anchor="middle">${sub}</text>
 </g>`
}
const EXPLAINERS={
 'jbm-agent-architecture':{
  title:'See how an AI agent works in 4 steps',
  progressive:false,
  steps:[
   {label:'You Ask',caption:'You speak in everyday words: “Book a flight under $400.” The agent starts from that request — not from a pile of technical settings.'},
   {label:'AI Plans',caption:'It does not book blindly. It plans: search flights, compare prices, then pick one that stays under the limit.'},
   {label:'Uses Tool',caption:'It uses a tool — like a flight search — to look up real options, the same way you would open a booking site.'},
   {label:'Safety Check',caption:'A last safety check confirms the fare is under $400 before anything is booked. Plan, act, then verify.'}
  ],
  draw:()=>svgStage(`
   <path class="ve-rail" d="M78 100 H642"/>
   <path class="ve-pulse" d="M78 100 H642"/>
   ${veNode(90,100,'Ask','You Ask',0)}
   ${veNode(270,100,'Plan','AI Plans',1)}
   ${veNode(450,100,'Tool','Uses Tool',2)}
   ${veNode(630,100,'Safe','Safety Check',3)}
   <text class="ve-muted" x="360" y="208" text-anchor="middle">Everyday example: book a flight under $400</text>`)
 },
 'jbm-agent-sandbox-review':{
  title:'See how a security boundary protects you',
  progressive:false,
  steps:[
   {label:'Inside the sandbox',caption:'The AI agent only works inside a sandbox — a glowing, fenced-off workspace, not your whole computer.'},
   {label:'Allowed action',caption:'An allowed action (read a public note) passes through a green-and-orchid gate with a checkmark. That work is meant to go through.'},
   {label:'Blocked action',caption:'A blocked action (reach private files or the open internet) bounces off the locked security wall. The wall is the point.'},
   {label:'What stays safe',caption:'Private files and unrestricted internet stay on the protected side. The sandbox is the boundary that keeps them there.'}
  ],
  draw:()=>svgStage(`
   <rect class="ve-sandbox" x="32" y="28" width="248" height="158" rx="18"/>
   <text class="ve-muted" x="156" y="50" text-anchor="middle">Sandbox</text>
   <rect class="ve-gate" x="292" y="78" width="72" height="52" rx="10"/>
   <text class="ve-core-label" x="328" y="100" text-anchor="middle">Allowed</text>
   <text class="ve-sub" x="328" y="118" text-anchor="middle">✓ Gate</text>
   <path class="ve-wall" d="M430 36 V184"/>
   <text class="ve-muted" x="430" y="28" text-anchor="middle">Security wall</text>
   <path class="ve-pulse ve-pulse-step ve-pulse-0" d="M156 118 m-22 0 a22 22 0 1 1 44 0 a22 22 0 1 1 -44 0"/>
   <path class="ve-pulse ve-pulse-ok ve-pulse-step ve-pulse-1" d="M178 118 H328"/>
   <path class="ve-pulse ve-pulse-warn ve-pulse-step ve-pulse-2" d="M178 118 H418"/>
   <path class="ve-pulse ve-pulse-step ve-pulse-3" d="M448 70 H610 M448 150 H610"/>
   ${veNode(156,118,'AI','Agent',0,{r:24})}
   <g class="ve-node" data-node="1">
    <circle class="ve-halo" cx="328" cy="104" r="40"/>
   </g>
   <g class="ve-node" data-node="2">
    <text class="ve-sub" x="430" y="204" text-anchor="middle">✕ Blocked</text>
   </g>
   <g class="ve-node" data-node="3">
    <rect class="ve-layer" x="468" y="48" width="210" height="52" rx="12"/>
    <text class="ve-layer-label" x="573" y="80" text-anchor="middle">Private files</text>
    <rect class="ve-layer" x="468" y="118" width="210" height="52" rx="12"/>
    <text class="ve-layer-label" x="573" y="150" text-anchor="middle">Internet</text>
   </g>`)
 },
 'jbm-open-models-explained':{
  title:'What “open” actually gives you — layer by layer',
  progressive:true,
  steps:[
   {label:'Try in browser',caption:'Layer 1 is like eating at a restaurant. You enjoy the meal in a browser, but you do not get the kitchen.'},
   {label:'Download weights',caption:'Layer 2 is like taking ingredients home. You can cook with the downloaded weights, even if you still lack the full recipe.'},
   {label:'Read the recipe',caption:'Layer 3 is the cookbook: the training recipe — how the model was built, and with what method.'},
   {label:'Inspect the data',caption:'Layer 4 is knowing where the ingredients came from. Inspecting training data is the most “open” layer of all.'}
  ],
  draw:()=>svgStage(`
   <text class="ve-muted" x="360" y="18" text-anchor="middle">Restaurant meal → home kitchen → full recipe book</text>
   <g class="ve-node" data-node="0">
    <rect class="ve-layer" x="70" y="32" width="580" height="38" rx="10"/>
    <text class="ve-layer-label" x="360" y="56" text-anchor="middle">1. Try in browser</text>
   </g>
   <g class="ve-node" data-node="1">
    <rect class="ve-layer" x="70" y="78" width="580" height="38" rx="10"/>
    <text class="ve-layer-label" x="360" y="102" text-anchor="middle">2. Download weights</text>
   </g>
   <g class="ve-node" data-node="2">
    <rect class="ve-layer" x="70" y="124" width="580" height="38" rx="10"/>
    <text class="ve-layer-label" x="360" y="148" text-anchor="middle">3. Read training recipe</text>
   </g>
   <g class="ve-node" data-node="3">
    <rect class="ve-layer" x="70" y="170" width="580" height="38" rx="10"/>
    <text class="ve-layer-label" x="360" y="194" text-anchor="middle">4. Inspect training data</text>
   </g>
   <path class="ve-pulse" d="M70 51 H650"/>`)
 },
 'jbm-harness-economics':{
  title:'Why an AI agent’s bill grows — and how caching shrinks it',
  progressive:true,
  steps:[
   {label:'First step',caption:'Step 1: the agent reads the whole background once. You pay for that first pass — the snowball has not started yet.'},
   {label:'It re-reads',caption:'Step 2: without caching, it re-reads everything plus the new turn. The bar grows. That is the snowball.'},
   {label:'The snowball',caption:'Step 3: each extra step re-reads the growing conversation. The bill climbs even if the new answer is short.'},
   {label:'Prompt caching',caption:'Prompt caching locks the repeated background text. Later steps pay a fraction of that reread instead of the full snowball.'}
  ],
  draw:()=>svgStage(`
   <text class="ve-muted" x="180" y="28" text-anchor="middle">Without cache</text>
   <text class="ve-muted" x="520" y="28" text-anchor="middle">With prompt caching</text>
   <g class="ve-node" data-node="0">
    <rect class="ve-bar" x="48" y="48" width="120" height="22" rx="6"/>
    <text class="ve-sub" x="48" y="86">Step 1</text>
    <rect class="ve-bar" x="400" y="48" width="120" height="22" rx="6"/>
   </g>
   <g class="ve-node" data-node="1">
    <rect class="ve-bar" x="48" y="96" width="200" height="22" rx="6"/>
    <text class="ve-sub" x="48" y="134">Step 2</text>
    <rect class="ve-bar" x="400" y="96" width="70" height="22" rx="6"/>
   </g>
   <g class="ve-node" data-node="2">
    <rect class="ve-bar" x="48" y="144" width="290" height="22" rx="6"/>
    <text class="ve-sub" x="48" y="182">Step 3</text>
    <rect class="ve-bar" x="400" y="144" width="70" height="22" rx="6"/>
   </g>
   <g class="ve-node" data-node="3">
    <text class="ve-layer-label" x="520" y="204" text-anchor="middle">Cached rereads stay small</text>
   </g>
   <path class="ve-pulse" d="M48 59 H338"/>`)
 },
 'jbm-secure-sdlc':{
  title:'How teams catch security bugs early',
  progressive:false,
  steps:[
   {label:'Plan',caption:'On the assembly line, a glowing purple shield catches the bug at Plan. Fix time: minutes, while it is still a sketch.'},
   {label:'Build',caption:'If it slips into Build, more people are involved — still cheaper than shipping it, but the clock is louder.'},
   {label:'Test',caption:'Catching it in Test is better than production. The shield still works; the fix just costs more coordination.'},
   {label:'Release',caption:'If it reaches Release, you may be looking at a major outage. Same bug. Wildly different price.'}
  ],
  draw:()=>svgStage(`
   <path class="ve-rail" d="M70 108 H650"/>
   <path class="ve-pulse" d="M70 108 H650"/>
   ${['Plan','Build','Test','Release'].map((name,i)=>{
    const x=90+i*180
    return `<g class="ve-node" data-node="${i}">
     <circle class="ve-halo" cx="${x}" cy="108" r="40"/>
     <path class="ve-shield" d="M${x} 74 l22 8 v18 c0 16 -10 28 -22 34 c-12 -6 -22 -18 -22 -34 v-18 z"/>
     <text class="ve-sub" x="${x}" y="168" text-anchor="middle">${name}</text>
     <text class="ve-muted" x="${x}" y="188" text-anchor="middle">${i===0?'Minutes':i===3?'Major outage':'Still cheaper'}</text>
    </g>`
   }).join('')}
   <text class="ve-muted" x="360" y="28" text-anchor="middle">Software assembly line · Security shield</text>`)
 },
 'jbm-satellite-cyber':{
  title:'How a signal travels to space — and where it’s protected',
  progressive:false,
  steps:[
   {label:'Your device',caption:'Your device encrypts the message first. The radio wave leaving your hands is already wearing a lock.'},
   {label:'Ground station',caption:'A ground station relays it — another hop, another lock. The dish is a checkpoint, not an open hallway.'},
   {label:'Orbiting satellite',caption:'An orbiting satellite carries the signal through space. Distance is huge; the lock still has to travel with it.'},
   {label:'Locks at each hop',caption:'Encrypted lock shields sit at each hop so the glowing radio waves are not a clear conversation anyone can read.'}
  ],
  draw:()=>svgStage(`
   <path class="ve-rail" d="M110 118 C 210 40, 300 40, 360 118 C 420 196, 510 196, 610 118"/>
   <path class="ve-pulse" d="M110 118 C 210 40, 300 40, 360 118 C 420 196, 510 196, 610 118"/>
   ${veNode(110,118,'You','Your Device',0)}
   ${veNode(360,118,'GS','Ground Station',1,{r:28})}
   ${veNode(610,118,'Sat','Satellite',2,{r:28})}
   <g class="ve-node" data-node="3">
    <text class="ve-muted" x="200" y="36" text-anchor="middle">Lock</text>
    <text class="ve-muted" x="360" y="36" text-anchor="middle">Lock</text>
    <text class="ve-muted" x="530" y="36" text-anchor="middle">Lock</text>
    <path class="ve-shield" d="M200 44 l10 4 v9 c0 8 -5 13 -10 16 c-5 -3 -10 -8 -10 -16 v-9 z"/>
    <path class="ve-shield" d="M360 44 l10 4 v9 c0 8 -5 13 -10 16 c-5 -3 -10 -8 -10 -16 v-9 z"/>
    <path class="ve-shield" d="M530 44 l10 4 v9 c0 8 -5 13 -10 16 c-5 -3 -10 -8 -10 -16 v-9 z"/>
    <text class="ve-sub" x="360" y="208" text-anchor="middle">Encrypted shields at every hop</text>
   </g>`)
 },
 honeyquest:{
  title:'How cyber decoys trap an AI attacker',
  progressive:false,
  steps:[
   {label:'Real config',caption:'An AI scanner inspects a real config file — genuine, not bait. Not every interesting file is a trap.'},
   {label:'Decoy password',caption:'It touches a decoy password file. A luminous magenta alert ring pulses so a defender can see the interest.'},
   {label:'Fake admin portal',caption:'A fake admin portal looks juicy. Touching it lights the trap again — convincing, but planted on purpose.'},
   {label:'Defender alert',caption:'Decoys do not stop every choice. They ring a bell when the scanner takes the bait, which is the whole point of honey.'}
  ],
  draw:()=>svgStage(`
   <g class="ve-node is-lit" data-node="3">
    <circle class="ve-halo" cx="78" cy="108" r="38"/>
    <circle class="ve-core" cx="78" cy="108" r="26"/>
    <text class="ve-core-label" x="78" y="112" text-anchor="middle">Scan</text>
    <text class="ve-sub" x="78" y="156" text-anchor="middle">AI scanner</text>
   </g>
   <path class="ve-pulse ve-pulse-step ve-pulse-0" d="M104 108 H236"/>
   <path class="ve-pulse ve-pulse-step ve-pulse-1" d="M104 108 H400"/>
   <path class="ve-pulse ve-pulse-step ve-pulse-2" d="M104 108 H572"/>
   <path class="ve-pulse ve-pulse-step ve-pulse-3" d="M104 108 H572"/>
   <g class="ve-node" data-node="0">
    <rect class="ve-layer" x="200" y="76" width="148" height="64" rx="12"/>
    <text class="ve-layer-label" x="274" y="114" text-anchor="middle">Real config</text>
   </g>
   <g class="ve-node" data-node="1">
    <circle class="ve-alert-ring" cx="456" cy="108" r="50"/>
    <rect class="ve-layer" x="372" y="76" width="168" height="64" rx="12"/>
    <text class="ve-layer-label" x="456" y="104" text-anchor="middle">Decoy</text>
    <text class="ve-muted" x="456" y="122" text-anchor="middle">Password file</text>
   </g>
   <g class="ve-node" data-node="2">
    <circle class="ve-alert-ring" cx="628" cy="108" r="48"/>
    <rect class="ve-layer" x="556" y="76" width="144" height="64" rx="12"/>
    <text class="ve-layer-label" x="628" y="104" text-anchor="middle">Fake portal</text>
    <text class="ve-muted" x="628" y="122" text-anchor="middle">Admin</text>
   </g>
   <text class="ve-muted" x="360" y="200" text-anchor="middle">Touch a decoy → defender alert ring</text>`)
 }
}
function mountVisualExplainer(){
 const host=document.querySelector('[data-explainer]')
 if(!host)return
 const spec=EXPLAINERS[host.dataset.explainer]
 if(!spec)return
 const shell=el('div',null,{class:'ve-shell'})
 const head=el('div',null,{class:'ve-head'})
 const titles=el('div')
 titles.append(el('p','Visual walkthrough',{class:'eyebrow'}),el('h2',spec.title))
 const actions=el('div',null,{class:'ve-actions'})
 const play=el('button',reduceMotion?'Play':'Pause',{type:'button',class:'ve-play','aria-pressed':reduceMotion?'false':'true'})
 const next=el('button','Next step →',{type:'button',class:'ve-next'})
 actions.append(play,next)
 head.append(titles,actions)
 const stage=el('div',null,{class:'ve-stage-wrap'})
 stage.innerHTML=spec.draw()
 const svg=stage.querySelector('.ve-stage')
 const pills=el('div',null,{class:'ve-pills',role:'group','aria-label':'Explainer steps'})
 const copy=el('div',null,{class:'ve-copy','aria-live':'polite'})
 const buttons=spec.steps.map((step,i)=>{
  const b=el('button',null,{type:'button',class:'ve-pill','aria-pressed':'false'})
  b.append(el('span',String(i+1).padStart(2,'0'),{class:'ve-pill-num'}),el('span',step.label,{class:'ve-pill-label'}))
  pills.append(b)
  return b
 })
 shell.append(head,stage,pills,copy)
 host.append(shell)
 let idx=0,paused=reduceMotion,timer=null,visible=false
 const nodes=[...svg.querySelectorAll('.ve-node')]
 function setPlayLabel(){
  play.textContent=paused?'Play':'Pause'
  play.setAttribute('aria-pressed',String(!paused))
 }
 function activate(i){
  idx=((i%spec.steps.length)+spec.steps.length)%spec.steps.length
  svg.dataset.step=String(idx)
  nodes.forEach(node=>{
   const n=Number(node.dataset.node)
   const decoyAlert=host.dataset.explainer==='honeyquest'&&idx===3&&n>=1
   const on=n===idx||decoyAlert
   const lit=spec.progressive?n<=idx:on
   node.classList.toggle('is-active',on)
   node.classList.toggle('is-lit',lit)
  })
  buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===idx)))
  const step=spec.steps[idx]
  copy.replaceChildren(el('strong',`${String(idx+1).padStart(2,'0')} · ${step.label}`),document.createTextNode(step.caption))
 }
 function stopTimer(){
  if(timer){clearInterval(timer);timer=null}
 }
 function startTimer(){
  stopTimer()
  if(paused||!visible||reduceMotion)return
  timer=setInterval(()=>activate(idx+1),2800)
 }
 function pause(){
  paused=true
  stopTimer()
  setPlayLabel()
 }
 buttons.forEach((b,i)=>b.addEventListener('click',()=>{pause();activate(i)}))
 next.addEventListener('click',()=>{pause();activate(idx+1)})
 play.addEventListener('click',()=>{
  if(reduceMotion)return
  paused=!paused
  setPlayLabel()
  if(paused)stopTimer()
  else startTimer()
 })
 activate(0)
 setPlayLabel()
 if('IntersectionObserver' in window){
  const io=new IntersectionObserver(entries=>{
   entries.forEach(entry=>{
    visible=entry.isIntersecting
    if(visible)startTimer()
    else stopTimer()
   })
  },{threshold:0.28})
  io.observe(host)
 }else{
  visible=!reduceMotion
  startTimer()
 }
}
mountVisualExplainer()
