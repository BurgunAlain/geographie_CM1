
const qs=(s,r=document)=>r.querySelector(s);
const qsa=(s,r=document)=>[...r.querySelectorAll(s)];

function shuffle(a){
  a=[...a];
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
function shuffleDifferent(a,prev=[]){
  let b=shuffle(a),tries=0;
  while(prev.length===b.length && b.every((x,i)=>x===prev[i]) && tries++<25) b=shuffle(a);
  if(prev.length===b.length && b.every((x,i)=>x===prev[i])) b=[...b.slice(1),b[0]];
  return b;
}
function norm(s){
  return String(s||'').trim().toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[’']/g,"'").replace(/\s+/g,' ');
}
function speakerHTML(text,label='Lire'){
  const esc=String(text).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  return `<button type="button" class="speaker" data-speak="${esc}" aria-label="${label}">🔊</button>`;
}
function setFeedback(n,type,text){
  const el=qs(`#feedback-${n}`);
  el.className=`feedback ${type}`;
  el.innerHTML=`<span>${text}</span>${speakerHTML(text,'Lire le message')}`;
}
function clearFeedback(n){
  const el=qs(`#feedback-${n}`);
  el.className='feedback';el.innerHTML='';
}
const state={};
for(let i=1;i<=8;i++) state[i]={hadError:false,done:false};
let currentStage=0;

function showStage(n){
  for(let i=0;i<=8;i++) qs(`#stage-${i}`).classList.toggle('is-hidden',i!==n);
  qsa('.env').forEach(b=>b.classList.toggle('is-current',+b.dataset.openStage===n));
  currentStage=n;
  window.scrollTo({top:0,behavior:'smooth'});
}
qsa('.env').forEach(b=>b.addEventListener('click',()=>{if(!b.disabled)showStage(+b.dataset.openStage)}));

function unlock(n){
  state[n].done=true;
  const tab=qs(`[data-open-stage="${n}"]`);
  tab?.classList.add('is-done');
  const next=qs(`[data-open-stage="${n+1}"]`);
  if(next) next.disabled=false;
}

function revealSolvedEnvelope(n,title,subtitle='Trouvé ✓'){
  const tab=qs(`[data-open-stage="${n}"]`);
  if(!tab)return;
  const b=tab.querySelector('b');
  const small=tab.querySelector('small');
  if(b)b.textContent=title;
  if(small)small.textContent=subtitle;
}
function stageSuccess(n,msg){
  if(state[n].hadError){
    setFeedback(n,'train',msg+' Tout est maintenant correct, mais cette tentative contenait une erreur. Réinitialise l’enveloppe et réussis-la sans faute pour l’ouvrir.');
    return false;
  }
  setFeedback(n,'ok',msg);
  unlock(n);
  return true;
}
qs('#start-game').addEventListener('click',()=>{
  qs('[data-open-stage="1"]').disabled=false;
  showStage(1);
});

// ---------- Choix simples ----------
function renderChoices(container,items,selectedRef,onSelect){
  const box=qs(container);box.innerHTML='';
  shuffle(items).forEach(item=>{
    const d=document.createElement('div');
    d.className='choice'+(selectedRef.value===item.id?' is-selected':'');
    d.tabIndex=0;d.setAttribute('role','button');d.dataset.id=item.id;
    d.innerHTML=`<span>${item.label}</span>${speakerHTML(item.label)}`;
    const choose=e=>{
      if(e?.target?.closest('.speaker'))return;
      selectedRef.value=selectedRef.value===item.id?null:item.id;
      qsa('.choice',box).forEach(x=>x.classList.toggle('is-selected',x.dataset.id===selectedRef.value));
      qsa('.choice',box).forEach(x=>x.classList.remove('correct','wrong'));
      if(typeof onSelect==='function')onSelect(selectedRef.value,item);
    };
    d.addEventListener('click',choose);
    d.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose()}});
    box.appendChild(d);
  });
}
function markChoice(container,correctId,selectedId){
  qsa('.choice',qs(container)).forEach(x=>{
    x.classList.remove('correct','wrong');
    if(x.dataset.id===selectedId) x.classList.add(selectedId===correctId?'correct':'wrong');
  });
  return selectedId===correctId;
}

// ---------- Enveloppe 1 ----------
function reset1(){
  state[1].hadError=false;
  qs('#answer-1').value='';
  clearFeedback(1);
  qs('#answer-1').classList.remove('correct','wrong');
}
qs('#reset-1').onclick=reset1;
qs('#check-1').onclick=()=>{
  const ok=norm(qs('#answer-1').value)==='farine';
  qs('#answer-1').classList.toggle('correct',ok);
  qs('#answer-1').classList.toggle('wrong',!ok);
  if(!ok){state[1].hadError=true;setFeedback(1,'bad','Ce n’est pas encore le bon mot. Observe le chemin du labyrinthe et relève les lettres dans l’ordre.');return}
  if(stageSuccess(1,'Premier ingrédient retrouvé : FARINE. Ouvre l’enveloppe suivante et suis le nouvel indice.')) {
    revealSolvedEnvelope(1,'Farine');
    qs('[data-open-stage="2"]').disabled=false;
  }
};

// ---------- Enveloppe 2 ----------
const selCrop={value:null},selCountry2={value:null};
const cropOptions=[
  {id:'ble',label:'Blé'},
  {id:'pomme',label:'Pomme de terre'},
  {id:'betterave',label:'Betterave sucrière'}
];
const country2Options=[
  {id:'bresil',label:'Brésil'},
  {id:'bangladesh',label:'Bangladesh'},
  {id:'belgique',label:'Belgique'},
  {id:'bulgarie',label:'Bulgarie'}
];
function reset2(){
  state[2].hadError=false;selCrop.value=null;selCountry2.value=null;clearFeedback(2);
  renderChoices('#crop-choices',cropOptions,selCrop,()=>{});
  renderChoices('#country-choices-2',country2Options,selCountry2,()=>{});
}
qs('#reset-2').onclick=reset2;
qs('#check-2').onclick=()=>{
  const a=markChoice('#crop-choices','betterave',selCrop.value);
  const b=markChoice('#country-choices-2','bresil',selCountry2.value);
  if(!(a&&b)){state[2].hadError=true;setFeedback(2,'bad','Une des deux destinations n’est pas correcte. Relis les articles agricoles et l’indice sur l’Amérique du Sud.');return}
  if(stageSuccess(2,'Bravo ! Mme Biscotta a observé la betterave sucrière dans le nord de la France puis la canne à sucre au Brésil.')){
    revealSolvedEnvelope(2,'Betterave + Brésil');
    qs('[data-open-stage="3"]').disabled=false;
  }
};

// ---------- Tri générique ----------
function makeSortState(ids){
  return {order:shuffle(ids),place:Object.fromEntries(ids.map(id=>[id,null])),selected:null};
}
function renderSort(bankSel,slotsSel,items,sortState,slotCount){
  const bank=qs(bankSel);const slots=qs(slotsSel);bank.innerHTML='';slots.innerHTML='';
  sortState.order.forEach(id=>{
    if(sortState.place[id])return;
    bank.appendChild(sortCard(items.find(x=>x.id===id),sortState,()=>renderSort(bankSel,slotsSel,items,sortState,slotCount)));
  });
  for(let i=1;i<=slotCount;i++){
    const slot=document.createElement('div');slot.className='sort-slot';slot.dataset.rank=i;
    slot.innerHTML=`<strong>${i}</strong>`;
    const id=Object.keys(sortState.place).find(k=>sortState.place[k]===i);
    if(id)slot.appendChild(sortCard(items.find(x=>x.id===id),sortState,()=>renderSort(bankSel,slotsSel,items,sortState,slotCount),true));
    slot.addEventListener('click',e=>{
      if(e.target.closest('.sort-card'))return;
      if(sortState.selected){
        const occupied=Object.keys(sortState.place).find(k=>sortState.place[k]===i);
        if(occupied) sortState.place[occupied]=null;
        sortState.place[sortState.selected]=i;sortState.selected=null;
        renderSort(bankSel,slotsSel,items,sortState,slotCount);
      }
    });
    slots.appendChild(slot);
  }
}
function sortCard(item,sortState,rerender,placed=false){
  const d=document.createElement('div');d.className='sort-card'+(sortState.selected===item.id?' is-selected':'');
  d.dataset.id=item.id;d.tabIndex=0;d.setAttribute('role','button');
  d.innerHTML=`<img src="${item.img}" alt=""><span>${item.label}</span>${item.letter?`<span class="sort-extra">Lettre : ${item.letter}</span>`:""}${speakerHTML(item.label + (item.letter?` — lettre ${item.letter}`:""))}`;
  const act=e=>{
    if(e?.target?.closest('.speaker'))return;
    if(sortState.place[item.id]){sortState.place[item.id]=null;sortState.selected=null;rerender();return}
    sortState.selected=sortState.selected===item.id?null:item.id;rerender();
  };
  d.addEventListener('click',act);d.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act()}});
  return d;
}
function checkSort(slotsSel,items,sortState){
  let all=true;
  items.forEach(item=>{if(sortState.place[item.id]!==item.rank)all=false});
  qsa('.sort-slot',qs(slotsSel)).forEach(slot=>{
    slot.classList.remove('correct','wrong');
    const rank=+slot.dataset.rank;
    const id=Object.keys(sortState.place).find(k=>sortState.place[k]===rank);
    if(id){
      const item=items.find(x=>x.id===id);
      slot.classList.add(item.rank===rank?'correct':'wrong');
      slot.querySelector('.sort-card')?.classList.add(item.rank===rank?'correct':'wrong');
    }else slot.classList.add('wrong');
  });
  return all;
}

// ---------- Enveloppe 3 ----------
const caneItems=[
 {id:'cane-field',label:'Champ de canne à sucre',img:'sucre-card-2.webp',rank:1},
 {id:'cane-harvest',label:'Récolte de la canne à sucre',img:'sucre-card-1.webp',rank:2},
 {id:'cane-factory',label:'Transformation en usine',img:'sucre-card-3.webp',rank:3},
 {id:'cassonade',label:'Produit final brun',img:'sucre-card-4.webp',rank:4}
];
const beetItems=[
 {id:'beet-field',label:'Champ de betteraves sucrières',img:'sucre-card-8.webp',rank:1},
 {id:'beet-harvest',label:'Récolte des betteraves',img:'sucre-card-7.webp',rank:2},
 {id:'beet-factory',label:'Transformation en usine',img:'sucre-card-6.webp',rank:3},
 {id:'white-sugar',label:'Produit final blanc',img:'sucre-card-5.webp',rank:4}
];
let caneState=makeSortState(caneItems.map(x=>x.id)),beetState=makeSortState(beetItems.map(x=>x.id));
function reset3(){
  state[3].hadError=false;clearFeedback(3);qs('#sugar-secret').classList.add('is-hidden');
  caneState=makeSortState(caneItems.map(x=>x.id));beetState=makeSortState(beetItems.map(x=>x.id));
  renderSort('#cane-bank','#cane-slots',caneItems,caneState,4);
  renderSort('#beet-bank','#beet-slots',beetItems,beetState,4);
}
qs('#reset-3').onclick=reset3;
qs('#check-3').onclick=()=>{
  const a=checkSort('#cane-slots',caneItems,caneState);
  const b=checkSort('#beet-slots',beetItems,beetState);
  if(!(a&&b)){state[3].hadError=true;setFeedback(3,'bad','Au moins une étape est mal placée. Observe ce qui se passe du champ jusqu’au sucre obtenu.');return}
  qs('#sugar-secret').classList.remove('is-hidden');
  if(stageSuccess(3,'Les lettres révèlent deux ingrédients : CASSONADE et SUCRE BLANC.')){
    revealSolvedEnvelope(3,'Deux sucres');
    qs('[data-open-stage="4"]').disabled=false;
  }
};

// ---------- Enveloppe 4 ----------
function reset4(){state[4].hadError=false;qs('#answer-4').value='';qs('#answer-4').classList.remove('correct','wrong');clearFeedback(4)}
qs('#reset-4').onclick=reset4;
qs('#check-4').onclick=()=>{
  const ok=norm(qs('#answer-4').value)==='guerande';
  qs('#answer-4').classList.toggle('correct',ok);qs('#answer-4').classList.toggle('wrong',!ok);
  if(!ok){state[4].hadError=true;setFeedback(4,'bad','Le code n’est pas encore déchiffré. Compare chaque lettre de SEL avec TFM : chaque lettre a été avancée d’une place.');return}
  if(stageSuccess(4,'Guérande ! Mme Biscotta y a acheté son sel.')){
    revealSolvedEnvelope(4,'Guérande');
    qs('[data-open-stage="5"]').disabled=false;
  }
};

// ---------- Enveloppe 5 ----------
const selCountry5={value:null},selBean={value:null};
const country5Options=[
 {id:'civ',label:'Côte d’Ivoire'},
 {id:'ghana',label:'Ghana'},
 {id:'senegal',label:'Sénégal'}
];
const beanOptions=[
 {id:'cacao',label:'Fèves de cacao'},
 {id:'soja',label:'Fèves de soja'},
 {id:'tonka',label:'Fèves de tonka'},
 {id:'haricots',label:'Haricots secs'}
];
function reset5(){
 state[5].hadError=false;selCountry5.value=null;selBean.value=null;clearFeedback(5);
 renderChoices('#country-choices-5',country5Options,selCountry5,()=>{});
 renderChoices('#bean-choices',beanOptions,selBean,()=>{});
}
qs('#reset-5').onclick=reset5;
qs('#check-5').onclick=()=>{
 const a=markChoice('#country-choices-5','civ',selCountry5.value);
 const b=markChoice('#bean-choices','cacao',selBean.value);
 if(!(a&&b)){state[5].hadError=true;setFeedback(5,'bad','Une réponse n’est pas correcte. Utilise l’indice sur le pays et observe bien les différentes fèves de la facture.');return}
 if(stageSuccess(5,'Côte d’Ivoire et fèves de cacao ! Garde aussi la lettre B associée à ces fèves : elle servira à l’enveloppe suivante.')){
   revealSolvedEnvelope(5,'Côte d’Ivoire + cacao');
   qs('[data-open-stage="6"]').disabled=false;
 }
};

// ---------- Enveloppe 6 ----------
const cocoaItems=[
 {id:'fermentation',label:'Fermentation',letter:'E',img:'cacao-fermentation.webp',rank:1},
 {id:'sechage',label:'Séchage',letter:'L',img:'cacao-sechage.webp',rank:2},
 {id:'torrefaction',label:'Torréfaction',letter:'G',img:'cacao-torrefaction.webp',rank:3},
 {id:'broyage',label:'Broyage',letter:'I',img:'cacao-broyage.webp',rank:4},
 {id:'melange',label:'Mélange',letter:'Q',img:'cacao-melange.webp',rank:5},
 {id:'conchage',label:'Conchage',letter:'U',img:'cacao-conchage.webp',rank:6},
 {id:'moulage',label:'Moulage',letter:'E',img:'cacao-moulage.webp',rank:7}
];
let cocoaState=makeSortState(cocoaItems.map(x=>x.id));
function reset6(){
 state[6].hadError=false;clearFeedback(6);qs('#belgium-secret').classList.add('is-hidden');
 cocoaState=makeSortState(cocoaItems.map(x=>x.id));
 renderSort('#cocoa-bank','#cocoa-slots',cocoaItems,cocoaState,7);
}
qs('#reset-6').onclick=reset6;
qs('#check-6').onclick=()=>{
 const ok=checkSort('#cocoa-slots',cocoaItems,cocoaState);
 if(!ok){state[6].hadError=true;setFeedback(6,'bad','L’ordre des transformations n’est pas encore correct. Pars des fèves fermentées et séchées, puis suis leur transformation jusqu’au moulage.');return}
 qs('#belgium-secret').classList.remove('is-hidden');
 if(stageSuccess(6,'Avec la lettre B des fèves puis les lettres des étapes, tu obtiens BELGIQUE. Mme Biscotta y a transformé son cacao en chocolat.')){
   revealSolvedEnvelope(6,'Belgique');
   qs('[data-open-stage="7"]').disabled=false;
 }
};

// ---------- Enveloppe 7 ----------
const routeItems=[
 {id:'suisse',label:'Suisse',rank:1},
 {id:'italie',label:'Italie',rank:2},
 {id:'mediterranee',label:'Mer Méditerranée',rank:3},
 {id:'egypte',label:'Égypte',rank:4},
 {id:'soudan',label:'Soudan',rank:5},
 {id:'ethiopie',label:'Éthiopie',rank:6},
 {id:'indien',label:'Océan Indien',rank:7},
 {id:'madagascar',label:'Madagascar',rank:8}
];
let routeState=makeSortState(routeItems.map(x=>x.id));
const islandSel={value:null};
const islandOptions=[
 {id:'madagascar',label:'Madagascar — vanille'},
 {id:'comores',label:'Comores — girofle'},
 {id:'maurice',label:'Île Maurice — canne à sucre'}
];
function routeChip(item){
 const d=document.createElement('div');d.className='route-chip'+(routeState.selected===item.id?' is-selected':'');
 d.dataset.id=item.id;d.tabIndex=0;d.setAttribute('role','button');d.innerHTML=`<span>${item.label}</span>${speakerHTML(item.label)}`;
 const act=e=>{if(e?.target?.closest('.speaker'))return;if(routeState.place[item.id]){routeState.place[item.id]=null;routeState.selected=null;renderRoute();return}routeState.selected=routeState.selected===item.id?null:item.id;renderRoute()};
 d.addEventListener('click',act);d.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act()}});
 return d;
}
function renderRoute(){
 const bank=qs('#route-bank'),slots=qs('#route-slots');bank.innerHTML='';slots.innerHTML='';
 routeState.order.forEach(id=>{if(!routeState.place[id])bank.appendChild(routeChip(routeItems.find(x=>x.id===id)))});
 for(let i=1;i<=8;i++){
   const s=document.createElement('div');s.className='route-slot';s.dataset.rank=i;s.innerHTML=`<strong>${i}</strong>`;
   const id=Object.keys(routeState.place).find(k=>routeState.place[k]===i);
   if(id)s.appendChild(routeChip(routeItems.find(x=>x.id===id)));
   s.addEventListener('click',e=>{if(e.target.closest('.route-chip'))return;if(routeState.selected){const occ=Object.keys(routeState.place).find(k=>routeState.place[k]===i);if(occ)routeState.place[occ]=null;routeState.place[routeState.selected]=i;routeState.selected=null;renderRoute()}});
   slots.appendChild(s);
 }
}
function checkRoute(){
 let all=true;
 routeItems.forEach(x=>{if(routeState.place[x.id]!==x.rank)all=false});
 qsa('.route-slot').forEach(s=>{s.classList.remove('correct','wrong');const r=+s.dataset.rank;const id=Object.keys(routeState.place).find(k=>routeState.place[k]===r);if(id){const it=routeItems.find(x=>x.id===id);s.classList.add(it.rank===r?'correct':'wrong');s.querySelector('.route-chip')?.classList.add(it.rank===r?'correct':'wrong')}else s.classList.add('wrong')});
 return all;
}

// ---------- Carte de mesure + distributeur de règles ----------
// Les longueurs sont calibrées pour la carte interactive : Paris → Madagascar ≈ 9 000 km.
const RULER_WIDTHS={1000:2.235,2000:4.470,4000:8.940};
const TARGET_MARKERS={
 madagascar:{label:'Madagascar',left:53.0,top:61.2},
 comores:{label:'Comores',left:54.0,top:58.3},
 maurice:{label:'Île Maurice',left:56.2,top:61.0}
};
let rulerCounter=0,lastMeasureTarget=null;
function clearRulers(){const layer=qs('#measure-rulers');if(layer)layer.innerHTML='';rulerCounter=0}
function updateMeasureWorkspace(){
 const box=qs('#measurement-workspace');const target=TARGET_MARKERS[islandSel.value];
 if(!box)return;
 if(!target){box.classList.add('is-hidden');clearRulers();lastMeasureTarget=null;return}
 box.classList.remove('is-hidden');
 const marker=qs('#measure-target');const label=qs('#measure-target-label');
 if(marker){marker.style.left=target.left+'%';marker.style.top=target.top+'%'}
 if(label)label.textContent=target.label;
 if(lastMeasureTarget!==islandSel.value){clearRulers();lastMeasureTarget=islandSel.value}
}
function addRuler(km){
 const layer=qs('#measure-rulers');if(!layer||!RULER_WIDTHS[km])return;
 const ruler=document.createElement('div');ruler.className='map-ruler';ruler.dataset.km=km;ruler.dataset.angle='0';
 ruler.style.setProperty('--ruler-width',RULER_WIDTHS[km]+'%');ruler.style.setProperty('--ruler-angle','0deg');ruler.style.setProperty('--counter-angle','0deg');
 const spawn=rulerCounter++%7;const spawnPos=[{l:7,t:8},{l:10,t:26},{l:13,t:44},{l:16,t:62},{l:19,t:80},{l:30,t:8},{l:33,t:26}][spawn];ruler.style.left=spawnPos.l+'%';ruler.style.top=spawnPos.t+'%';
 ruler.dataset.locked='0';
 ruler.innerHTML=`<div class="map-ruler__line"></div><span class="map-ruler__label">${Number(km).toLocaleString('fr-FR')} km</span><button type="button" class="map-ruler__handle" aria-label="Déplacer la règle">⋮⋮</button><div class="map-ruler__controls"><button type="button" data-turn="-15" aria-label="Tourner la règle vers la gauche">↶</button><button type="button" data-turn="15" aria-label="Tourner la règle vers la droite">↷</button><button type="button" data-lock aria-label="Fixer cette règle">🔒</button><button type="button" data-delete aria-label="Supprimer cette règle">×</button></div>`;
 layer.appendChild(ruler);bindRulerDrag(ruler);
 ruler.querySelectorAll('[data-turn]').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();if(ruler.dataset.locked==='1')return;const a=Number(ruler.dataset.angle||0)+Number(b.dataset.turn);ruler.dataset.angle=a;ruler.style.setProperty('--ruler-angle',a+'deg');ruler.style.setProperty('--counter-angle',(-a)+'deg')});
 ruler.querySelector('[data-delete]').onclick=e=>{e.preventDefault();e.stopPropagation();ruler.remove()};
 const lockButton=ruler.querySelector('[data-lock]');
 lockButton.onclick=e=>{e.preventDefault();e.stopPropagation();setRulerLocked(ruler,true)};
}
function setRulerLocked(ruler,locked){
 ruler.dataset.locked=locked?'1':'0';
 ruler.classList.toggle('is-fixed',locked);
 ruler.setAttribute('aria-label',locked?'Règle fixée.':'Règle modifiable.');
 ruler.title=locked?'Règle fixée':'';
}
function bindRulerDrag(ruler){
 const handle=ruler.querySelector('.map-ruler__handle');let dragging=false,pid=null,startX=0,startY=0,startLeft=0,startTop=0;
 handle.addEventListener('pointerdown',e=>{if(ruler.dataset.locked==='1')return;e.preventDefault();e.stopPropagation();dragging=true;pid=e.pointerId;handle.setPointerCapture?.(pid);ruler.classList.add('is-dragging');const layer=qs('#measure-rulers');const lr=layer.getBoundingClientRect();startX=e.clientX;startY=e.clientY;startLeft=(parseFloat(ruler.style.left)||0)/100*lr.width;startTop=(parseFloat(ruler.style.top)||0)/100*lr.height});
 handle.addEventListener('pointermove',e=>{if(!dragging||e.pointerId!==pid)return;e.preventDefault();const layer=qs('#measure-rulers');const lr=layer.getBoundingClientRect();const x=Math.max(8,Math.min(lr.width-12,startLeft+(e.clientX-startX)));const y=Math.max(8,Math.min(lr.height-12,startTop+(e.clientY-startY)));ruler.style.left=(x/lr.width*100)+'%';ruler.style.top=(y/lr.height*100)+'%'});
 const end=e=>{if(!dragging||e.pointerId!==pid)return;dragging=false;ruler.classList.remove('is-dragging');try{handle.releasePointerCapture?.(pid)}catch{}pid=null};
 handle.addEventListener('pointerup',end);handle.addEventListener('pointercancel',end);
}
qsa('.ruler-add').forEach(b=>b.addEventListener('click',()=>addRuler(Number(b.dataset.km))));
qs('#unlock-rulers')?.addEventListener('click',()=>qsa('.map-ruler.is-fixed',qs('#measure-rulers')).forEach(r=>setRulerLocked(r,false)));
qs('#clear-rulers')?.addEventListener('click',clearRulers);

function reset7(){
 state[7].hadError=false;clearFeedback(7);routeState=makeSortState(routeItems.map(x=>x.id));islandSel.value=null;renderRoute();renderChoices('#island-choices',islandOptions,islandSel,()=>updateMeasureWorkspace());
 const distance=qs('#distance-7');if(distance){distance.value='';distance.classList.remove('correct','wrong')}
 clearRulers();lastMeasureTarget=null;qs('#measurement-workspace')?.classList.add('is-hidden');
}
qs('#reset-7').onclick=reset7;
qs('#check-7').onclick=()=>{
 const a=checkRoute();
 const b=markChoice('#island-choices','madagascar',islandSel.value);
 const distanceEl=qs('#distance-7');
 const numeric=Number(String(distanceEl?.value||'').replace(/[^0-9]/g,''));
 const c=numeric===9000;
 if(distanceEl){distanceEl.classList.remove('correct','wrong');distanceEl.classList.add(c?'correct':'wrong')}
 if(!(a&&b&&c)){
   state[7].hadError=true;
   let hint='Le trajet, la destination ou la distance contient encore une erreur. Relis les indices et utilise les deux planisphères.';
   if(a&&b&&!c) hint='La destination est correcte. Utilise maintenant le distributeur de règles pour mesurer Paris → Madagascar, puis arrondis au millier de kilomètres le plus proche.';
   setFeedback(7,'bad',hint);return
 }
 if(stageSuccess(7,'Destination finale : Madagascar. Le dernier ingrédient secret est la VANILLE. La distance Paris–Madagascar est d’environ 9 000 km : retiens bien ce nombre pour le cadenas.')){
   revealSolvedEnvelope(7,'Madagascar + vanille');
   qs('[data-open-stage="8"]').disabled=false;
 }
};

// ---------- Cadenas final ----------
const recipeItems=[
 {id:'farine',label:'farine'},
 {id:'sucre-blanc',label:'sucre blanc'},
 {id:'cassonade',label:'cassonade'},
 {id:'vanille',label:'vanille'},
 {id:'chocolat',label:'pépites de chocolat'}
];
const recipeExpected=[
 {label:'308 g de',answer:'farine'},
 {label:'150 g de',answer:'sucre-blanc'},
 {label:'150 g de',answer:'cassonade'},
 {label:'1 c. à café de',answer:'vanille'},
 {label:'200 g de',answer:'chocolat'}
];
let recipeOrder=[],recipePlace={},recipeSelected=null;
function recipeWord(item){
 const d=document.createElement('div');d.className='recipe-word'+(recipeSelected===item.id?' is-selected':'');d.dataset.id=item.id;d.tabIndex=0;d.setAttribute('role','button');
 d.innerHTML=`<span>${item.label}</span>${speakerHTML(item.label)}`;
 const act=e=>{if(e?.target?.closest('.speaker'))return;const slot=Object.keys(recipePlace).find(k=>recipePlace[k]===item.id);if(slot){recipePlace[slot]=null;recipeSelected=null;renderRecipe();return}recipeSelected=recipeSelected===item.id?null:item.id;renderRecipe()};
 d.addEventListener('click',act);d.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act()}});
 return d;
}
function renderRecipe(){
 const lines=qs('#recipe-lines'),bank=qs('#recipe-bank');lines.innerHTML='';bank.innerHTML='';
 recipeExpected.forEach((r,i)=>{
   const row=document.createElement('div');row.className='recipe-line';
   const slot=document.createElement('div');slot.className='recipe-slot'+(recipePlace[i]?' filled':'');slot.dataset.slot=i;
   const val=recipePlace[i];slot.textContent=val?recipeItems.find(x=>x.id===val).label:'…';
   slot.onclick=()=>{if(recipeSelected){const old=Object.keys(recipePlace).find(k=>recipePlace[k]===recipeSelected);if(old!==undefined)recipePlace[old]=null;recipePlace[i]=recipeSelected;recipeSelected=null;renderRecipe()}else if(recipePlace[i]){recipePlace[i]=null;renderRecipe()}};
   row.innerHTML=`<strong>${r.label}</strong>`;row.appendChild(slot);lines.appendChild(row);
 });
 recipeOrder.forEach(id=>{if(!Object.values(recipePlace).includes(id))bank.appendChild(recipeWord(recipeItems.find(x=>x.id===id)))});
}
function reset8(){
 state[8].hadError=false;clearFeedback(8);recipeSelected=null;recipePlace={};recipeExpected.forEach((_,i)=>recipePlace[i]=null);recipeOrder=shuffleDifferent(recipeItems.map(x=>x.id),recipeOrder);renderRecipe();
 ['#code-1','#code-2','#code-3'].forEach(s=>{qs(s).value='';qs(s).classList.remove('correct','wrong')});
}
qs('#reset-8').onclick=reset8;
qs('#check-8').onclick=()=>{
 let recipeOK=true;
 recipeExpected.forEach((r,i)=>{const slot=qs(`.recipe-slot[data-slot="${i}"]`);const ok=recipePlace[i]===r.answer;slot.classList.remove('correct','wrong');slot.classList.add(ok?'correct':'wrong');if(!ok)recipeOK=false});
 const vals=[qs('#code-1').value,qs('#code-2').value,qs('#code-3').value];
 const expected=['9','3','8'];let codeOK=true;
 vals.forEach((v,i)=>{const el=qs(`#code-${i+1}`);const ok=v===expected[i];el.classList.remove('correct','wrong');el.classList.add(ok?'correct':'wrong');if(!ok)codeOK=false});
 if(!(recipeOK&&codeOK)){state[8].hadError=true;setFeedback(8,'bad','La recette ou le code du cadenas contient encore une erreur. Les éléments incorrects apparaissent en rouge.');return}
 if(!stageSuccess(8,'Recette complète et code 9-3-8 corrects !')) return;
 qs('#victory').classList.remove('is-hidden');qs('#travel-book').classList.remove('is-hidden');
 qs('[data-open-stage="8"]').classList.add('is-done');
 window.scrollTo({top:document.body.scrollHeight,behavior:'smooth'});
};

// ---------- Transcriptions audio des documents ----------
const documentSpeeches={
 'lettre-intro.webp':`Cher apprenti. Je suis tellement heureuse de pouvoir te transmettre tout mon savoir concernant ma fameuse recette de cookies. Pour réussir ces délicieux cookies, tu dois d’abord réunir les ingrédients suivants : 308 grammes de mot manquant, une cuillère à café de sel, une cuillère à café de levure chimique, 227 grammes de beurre ramolli, 150 grammes de mot manquant, 150 grammes de mot manquant, une cuillère à café de mot manquant, deux œufs, 200 grammes de mot manquant. Ah ah, tu croyais vraiment que j’allais te donner tous mes secrets aussi facilement ? Détrompe-toi. Cette recette se mérite : pour l’obtenir, tu devras suivre les traces de mes voyages et résoudre les énigmes.`,
 'labyrinthe.webp':`Je suis allée voir mon très cher ami Monsieur Meunier, dans le village d’à côté, pour récupérer le premier ingrédient de ma recette. J’en ai même profité pour prendre trois œufs bien frais. Mais son exploitation est si immense que je m’y suis perdue : on aurait dit un véritable labyrinthe. Aide-moi à retrouver la sortie pour découvrir ce premier secret.`,
 'lettre2.webp':`Tu as découvert que le premier ingrédient était la farine. Pour la suite de mon voyage, j’ai suivi la première lettre du produit agricole qui permet d’obtenir la farine. Cette lettre m’a menée vers deux nouvelles étapes. D’abord, je suis allée dans le nord de la France, au milieu de grands champs, pour observer un produit agricole qui commence lui aussi par cette même lettre. Puis je suis partie vers une seconde destination : un grand pays dont le nom commence également par cette lettre. C’est un pays d’Amérique du Sud. Le nord-ouest de ce pays est recouvert par une immense forêt très célèbre.`,
 'etapes-sucre.webp':`Bravo. Tu as découvert que je suis allée dans les champs du nord de la France à Saint-Quentin admirer la betterave sucrière, puis jusqu’au Brésil pour poursuivre mon voyage. Dans ces deux lieux, j’ai observé la fabrication d’un même ingrédient avec des produits agricoles différents. Remets ces étapes dans l’ordre et découvre ce secret.`,
 'lettre-sel.webp':`Une fois mon sucre rangé dans mes valises, je suis partie vers l’ouest de la France pour acheter mon sel, dans une ville située près de l’océan. Là-bas, l’eau de mer remplit de grands bassins où les sauniers récoltent ce trésor blanc. Pour savoir dans quelle ville exactement je me suis procuré ce sel exceptionnel, il suffit de lire son nom juste ici : H V F S B O E F. Tu n’arrives pas à lire ? C’est parce qu’il y a un code, un alphabet particulier. Petit indice : dans cet alphabet, le mot sel s’écrit T F M. J’en ai profité pour acheter ma levure chimique dans le premier magasin que j’ai trouvé.`,
 'ticket-cacao.webp':`Depuis le lieu où j’ai récolté mon sel, j’ai repris la route vers une terre bien plus lointaine. Cette destination se trouve à environ 4300 kilomètres de mon étape précédente. C’est un pays d’Afrique situé sur la côte Ouest. Le climat sur cette côte est chaud et humide. Son nom évoque un éléphant. Trouve ce pays et ce que j’y ai acheté. Choisis bien les bonnes fèves, elles te serviront pour la prochaine étape.`,
 'belgique.webp':`Les fèves de cacao que j’avais rapportées ont traversé la mer jusqu’à un pays européen réputé pour ses chocolats et le savoir-faire de ses chocolatiers. Dans ce pays, j’ai découvert que fabriquer du chocolat demande plusieurs transformations avant d’obtenir une tablette prête à être dégustée ou de créer des pépites de chocolat. Les fèves que tu as trouvées dans l’enveloppe précédente correspondent à la première étape. À présent, remets les autres étapes dans le bon ordre. Les lettres cachées te révéleront le pays où je me trouve.`,
 'vanille.webp':`Mes chocolats étaient enfin prêts, mais il manquait encore la touche finale. J’ai donc repris la route et pris l’avion depuis Paris. Peu après le décollage, nous avons survolé un pays voisin de la France connu pour ses hautes montagnes communes avec notre territoire. Nous avons ensuite poursuivi notre route au-dessus d’un pays dont la forme rappelle un objet que l’on porte aux pieds. Puis nous avons atteint un pays du nord-est de l’Afrique traversé par un très long fleuve. Notre avion poursuit sa route vers le sud en entrant dans un immense pays africain situé juste sous l’étape précédente. Nous avons ensuite survolé un pays montagneux d’Afrique de l’Est, sans accès à la mer et voisin de la Somalie à l’est. Après cela, nous avons traversé une immense étendue d’eau située à l’est du continent africain.`,
 'lettre-fin.webp':`Bravo, mon apprenti. Grâce à ta curiosité et à tes recherches, tu as réussi à retrouver tous les ingrédients de ma recette secrète et à suivre leur voyage à travers le monde. Voici maintenant ma recette complète. Complète les ingrédients manquants grâce à tout ce que tu as découvert. La boîte est protégée par un cadenas. Chiffre 1 : le nombre de milliers de kilomètres parcourus par la vanille. Chiffre 2 : la place dans l’alphabet de la première lettre du pays producteur de cacao. Chiffre 3 : le nombre de lettres de la ville productrice de sel.`
};
qsa('.document img').forEach(img=>{
 const src=(img.getAttribute('src')||'').split('/').pop();
 const text=documentSpeeches[src];
 if(!text)return;
 const fig=img.closest('.document');fig.style.position='relative';
 const b=document.createElement('button');b.type='button';b.className='speaker document-speaker';b.dataset.speak=text;b.setAttribute('aria-label','Lire le document');b.textContent='🔊';
 fig.appendChild(b);
});

// init
reset1();reset2();reset3();reset4();reset5();reset6();reset7();reset8();
showStage(0);
