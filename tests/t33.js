const {sb,reg,docEl}=require('./sb.js');
const fs=require('fs');
let pass=0,fail=0;
function t(n,f){try{f();console.log('  ok  '+n);pass++;}catch(e){console.log('  KO  '+n+' -> '+e.message);fail++;}}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
const S=sb.S,G=n=>sb[n]||sb.window[n];
const src=fs.readFileSync('index.html','utf8');

console.log('\n=== DV. Modaux : hauteur et zones sures ===');
const MODAUX=['item-overlay','wait-overlay','shopitem-overlay'];
t('*** chaque modal a une hauteur max et defile ***',()=>{
  MODAUX.forEach(function(id){
    const i=src.indexOf('id="'+id+'"');
    const j=src.indexOf('<div style="',i+10);
    const inn=src.slice(j,j+520);
    if(!/max-height:/.test(inn))throw new Error(id+' sans hauteur max');
    if(!/overflow-y:auto/.test(inn))throw new Error(id+' sans defilement');
  });
});
t('*** la marge haute tient compte de l\'encoche ***',()=>{
  MODAUX.forEach(function(id){
    const i=src.indexOf('id="'+id+'"');
    const ov=src.slice(i,i+430);
    if(!/env\(safe-area-inset-top/.test(ov))throw new Error(id+' sans marge haute');
  });
});
t('la marge basse aussi',()=>{
  MODAUX.forEach(function(id){
    const i=src.indexOf('id="'+id+'"');
    if(!/env\(safe-area-inset-bottom/.test(src.slice(i,i+430)))throw new Error(id+' sans marge basse');
  });
});
t('la hauteur max deduit les zones sures',()=>{
  const i=src.indexOf('id="item-overlay"');
  const j=src.indexOf('<div style="',i+10);
  if(!/max-height:calc\(100vh - 40px - env\(safe-area-inset-top/.test(src.slice(j,j+520)))
    throw new Error('calcul incomplet');
});
t('aucun modal centre ne reste sans defilement',()=>{
  const re=/id="([a-z0-9-]*overlay)"([^>]*)>\s*<div style="([^"]*)"/g;let m,ko=[];
  while((m=re.exec(src))){
    if(m.group===undefined){}
    const nom=m[1],inn=m[3];
    if(nom==='scan-overlay')continue;
    if(!/max-height/.test(inn)||!/overflow-y|flex-direction:column/.test(inn))ko.push(nom);
  }
  if(ko.length)throw new Error(ko.join(', '));
});
t('la croix de fermeture reste dans la zone sure',()=>{
  const i=src.indexOf('id="item-overlay"');
  const bloc=src.slice(i,i+1400);
  if(!/closeItemDetail/.test(bloc))throw new Error('bouton de fermeture introuvable');
  const iPad=bloc.indexOf('safe-area-inset-top');
  const iBtn=bloc.indexOf('closeItemDetail',bloc.indexOf('<div style="'));
  if(iPad<0||iPad>iBtn)throw new Error('marge posee apres le bouton');
});

console.log('\n=== DW. Ajouter un article depuis le haut ===');
t('*** le bouton apparait en mode edition ***',()=>{
  S.inv={frigo:[],placards:[],congelateur:[],epices:[]};
  S.editMode=true;S.mainTab='inventory';
  const h=G('renderInv')();
  if(!/Ajouter un article/.test(h))throw new Error('bouton absent');
});
t('*** il est place avant la liste des categories ***',()=>{
  S.editMode=true;
  const h=G('renderInv')();
  const iBtn=h.indexOf('Ajouter un article');
  const iList=h.indexOf('id="inv-list"');
  if(iBtn<0||iList<0)throw new Error('reperes introuvables');
  if(iBtn>iList)throw new Error('le bouton est sous la liste');
});
t('*** « Ajouter un article » en haut du Stock, en mode Modifier ou non (demande de Liam, 23/12/2026) ***',()=>{
  S.inv={frigo:[{id:'a',name:'Lait',qty:1,unit:'l'}],placards:[],congelateur:[],epices:[]};
  [true,false].forEach(function(m){
    S.editMode=m;const h=G('renderInv')();
    const i=h.indexOf('Ajouter un article'),j=h.indexOf('inv-onglets');
    if(i<0||j<0||i>j)throw new Error('mode Modifier='+m+' : '+i+' '+j);
  });
  S.editMode=true;
});
t('un seul bouton d\'ajout, qui vise l\'onglet ouvert',()=>{
  const h=G('renderInv')();
  eq((h.match(/openAddItem\(/g)||[]).length,1);
});

console.log('\n=== DX. Choix de la destination ===');
t('*** un seul mecanisme de choix de categorie ***',()=>{
  if(/id="ai-cat"/.test(src))throw new Error('le selecteur fait doublon avec les boutons');
  const n=(src.match(/setAICat\('/g)||[]).length;
  if(n<4)throw new Error('les quatre boutons de categorie sont attendus, trouve '+n);
});
t('les quatre categories restent proposees',()=>{
  ['frigo','congelateur','placards','epices'].forEach(function(c){
    if(!new RegExp("setAICat\\('"+c+"'\\)").test(src))throw new Error(c+' absent');
  });
});
t('*** ouvrir depuis une categorie la selectionne visuellement ***',()=>{
  G('openAddItem')('placards');
  eq(docEl('aicat-placards').style.borderColor,'var(--blue)','bouton non surligne');
  eq(docEl('aicat-frigo').style.borderColor,'color-mix(in srgb,var(--text) 12%,transparent)','autre bouton surligne a tort');
});
t('la destination interne suit le bouton',()=>{
  G('openAddItem')('epices');
  G('setAICat')('congelateur');
  eq(docEl('aicat-congelateur').style.borderColor,'var(--blue)');
});
t('*** les epices masquent la quantite ***',()=>{
  G('openAddItem')('epices');
  eq(docEl('ai-qtyrow').style.display,'none','la quantite devrait etre masquee');
  G('openAddItem')('frigo');
  eq(docEl('ai-qtyrow').style.display,'grid','la quantite devrait revenir');
});
t('*** emballage : la case reste en place, une seule rangee alterne ***',()=>{
  G('openAddItem')('frigo');
  const src=require('fs').readFileSync('index.html','utf8');
  const i=src.indexOf('id="ai-pkg-wrap"'),q=src.indexOf('id="ai-qtyfields"'),k=src.indexOf('id="ai-pkg-fields"');
  if(!(i>0&&i<q&&q<k))throw new Error('ordre case / rangees');
  docEl('ai-pkg-on').checked=true;G('toggleAIPkg')();
  eq(docEl('ai-pkg-fields').style.display,'grid');eq(docEl('ai-qtyfields').style.display,'none');eq(docEl('ai-qtyrow').style.display,'grid','bloc masque a tort');
  docEl('ai-pkg-on').checked=false;G('toggleAIPkg')();
  eq(docEl('ai-pkg-fields').style.display,'none');eq(docEl('ai-qtyfields').style.display,'grid');
});
t('ouvrir sans categorie retombe sur le frigo',()=>{
  G('openAddItem')();
  eq(docEl('aicat-frigo').style.borderColor,'var(--blue)');
});
t('le scan reste accessible depuis le formulaire',()=>{
  const i=src.indexOf('id="ai-overlay"');
  if(!/openScanner\(\)/.test(src.slice(i,i+1400)))throw new Error('bouton scanner perdu');
});
console.log('\n---- '+pass+' ok, '+fail+' KO ----');
