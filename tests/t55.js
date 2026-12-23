const {sb,docEl}=require('./sb.js');
const vm=require('vm');const fs=require('fs');
let pass=0,fail=0;
const tests=[];
function t(n,f){tests.push([n,f]);}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
const X=c=>vm.runInContext(c,sb);
const src=fs.readFileSync('index.html','utf8');
const J=d=>X('shiftDate(S.today,'+d+')');
const repas=(nom,k,p,slot)=>({rid:'x_'+nom,name:nom,slot:slot||null,macros:{kcal:k,prot:p,gluc:10,lip:5}});
function prepa(){
  X("_loaded=true;S.mainTab='accueil';S.displayDate=S.today;S.pendingFreeMeal=null;S.dayMeals={};");
  X("S.inv={frigo:[{id:'p',name:'Poulet',qty:500,unit:'g'}],congelateur:[],placards:[],epices:[]};");
}

console.log('\n=== VA. Bouton + et volet d\'ajout ===');
t('*** le + : un seul bouton, au milieu de la barre du bas (refonte 12/2026) ***',()=>{
  X('_bnavPose=false;');X('renderBnav()');
  const h=docEl('bnav').innerHTML;
  eq((h.match(/class="bnav-b/g)||[]).length,4,'quatre onglets');
  const src=require('fs').readFileSync('index.html','utf8');
  if(!/<button id="fab-ajout" onclick="ouvrirMenuAjout\(\)"/.test(src))throw new Error('bouton absent');
  if(!/#fab-ajout \{[^}]*left: 50%/.test(src))throw new Error('pas centre');
  if(!/<svg viewBox="0 0 24 24"[^>]*><path d="M12 5v14M5 12h14"/.test(src))throw new Error('+ non dessine en SVG');
});
t('le contenu garde de la place sous le bouton +',()=>{
  const src=require('fs').readFileSync('index.html','utf8');
  if(!/^\.container \{[^}]*padding-bottom: calc\(1\d\dpx/m.test(src))throw new Error('marge basse');
});
t('*** Jour -> recette : plein ecran, en haut ; le retour rend l\'onglet tel quel ***',()=>{
  prepa();const id=X('RCP.find(function(r){return r.used&&r.used.length}).id');
  X("_ouvrirRecette('"+id+"')");eq(X('S.openRec'),id);eq(X('S.mainTab'),'accueil');
  if(docEl('root').innerHTML.indexOf('id="recette-plein"')<0)throw new Error('pas de plein ecran');
  X("S.openRec=null;render()");if(docEl('root').innerHTML.indexOf('id="recette-plein"')>=0)throw new Error('reste ouverte');
});
t('barre Reste cachee = retiree du rendu, sans flou d\'arriere-plan',()=>{
  const src=require('fs').readFileSync('index.html','utf8');
  const c=src.slice(src.indexOf('#barre-reste {'),src.indexOf('#barre-reste.vis'));
  if(/backdrop-filter/.test(c))throw new Error('flou present');
  if(!/#barre-reste:not\(\.vis\) \{ display: none; \}/.test(src))throw new Error('pas retiree');
});
t('*** le volet : decrire tout de suite, et les autres parcours ***',()=>{
  prepa();const _gk=X('getApiKey');X("getApiKey=function(){return 'gsk_test'}");try{X('ouvrirMenuAjout()');}finally{sb.getApiKey=_gk;}
  const h=docEl('menu-ajout-corps').innerHTML;
  if(!/<textarea id="ma-texte"/.test(h)||h.indexOf('_menuAnalyser()')<0)throw new Error('champ de description');
  if(h.indexOf('ouvrirPreparerPlat()')<0)throw new Error('plat maison');
  ['manuel','photo','code','inventaire','activite','pesee'].forEach(a=>{if(h.indexOf("menuAjoutAction('"+a+"')")<0)throw new Error('manque '+a);});
  eq(docEl('menu-ajout').style.display,'flex');
});
t('*** jour vise : celui affiche dans Jour, aujourd\'hui ailleurs ***',()=>{
  prepa();X("S.displayDate=shiftDate(S.today,-2);");
  eq(X('_jourAjout()'),J(-2),'jour');
  X("S.mainTab='recipes';");eq(X('_jourAjout()'),X('S.today'),'recettes');
});
t('un autre jour que aujourd\'hui est annonce dans le volet',()=>{
  prepa();X("S.displayDate=shiftDate(S.today,-1);");X('ouvrirMenuAjout()');
  if(!/Ajouter <span[^>]*>hier<\/span>/.test(docEl('menu-ajout-corps').innerHTML))throw new Error('pas d\'annonce');
});
t('Pas et activites ouvre la fiche du bon jour ; Pesee s\'ouvre sur place, sans changer d\'onglet',()=>{
  prepa();let jour=null;const vrai=sb.openBurnLog;sb.openBurnLog=d=>{jour=d;};
  try{X("menuAjoutAction('activite')");}finally{sb.openBurnLog=vrai;}
  eq(jour,X('S.today'));
  let ouvert=0;const v2=sb.ouvrirPesee;sb.ouvrirPesee=()=>{ouvert++;};
  try{X("menuAjoutAction('pesee')");}finally{sb.ouvrirPesee=v2;}
  eq(ouvert,1);eq(X('S.mainTab'),'accueil');
});
t('Code-barres et Inventaire passent par la fenetre d\'ajout existante',()=>{
  prepa();const appels=[];const s={o:sb.openAddMeal,c:sb.openScanner,i:sb.invAddMeal};
  sb.openAddMeal=t=>appels.push('add:'+t);sb.openScanner=m=>appels.push('scan:'+m);sb.invAddMeal=()=>appels.push('inv');
  try{X("menuAjoutAction('code')");X("menuAjoutAction('inventaire')");X("menuAjoutAction('photo')");}
  finally{sb.openAddMeal=s.o;sb.openScanner=s.c;sb.invAddMeal=s.i;}
  eq(appels.join(),'add:text,scan:meal,add:text,inv,add:photo');
});

console.log('\n=== VB. Repas habituels ===');
t('*** classes par frequence puis par recence, sur 30 jours ***',()=>{
  prepa();
  X("S.dayMeals[shiftDate(S.today,-1)]=["+JSON.stringify(repas('Porridge',450,30,'breakfast'))+","+JSON.stringify(repas('Bol poulet',600,50))+"];");
  X("S.dayMeals[shiftDate(S.today,-2)]=["+JSON.stringify(repas('Porridge',452,30,'breakfast'))+"];");
  X("S.dayMeals[shiftDate(S.today,-3)]=["+JSON.stringify(repas('Porridge',448,30,'breakfast'))+","+JSON.stringify(repas('Omelette',300,20))+"];");
  X("S.dayMeals[shiftDate(S.today,-40)]=["+JSON.stringify(repas('Vieux plat',700,40))+","+JSON.stringify(repas('Vieux plat',700,40))+"];");
  const h=X('_repasHabituels(6)');
  eq(h.map(x=>x.nom+'×'+x.nb).join(','),'Porridge×3,Bol poulet×1,Omelette×1');
  eq(h[0].jour,J(-1),'modele = saisie la plus recente');
});
t('les dates mal formees ou futures sont ignorees',()=>{
  prepa();
  X("S.dayMeals[\"2026-01-01');alert(1);//\"]=["+JSON.stringify(repas('Piege',500,20))+"];");
  X("S.dayMeals[shiftDate(S.today,1)]=["+JSON.stringify(repas('Demain',500,20))+"];");
  eq(X('_repasHabituels(6)').length,0);
});
t('*** refaire un repas l\'ajoute au jour vise et deduit le stock ***',()=>{
  prepa();
  const m=repas('Poulet riz',650,55,'lunch');m.ings=[{id:'p',qty:200}];
  X("S.dayMeals[shiftDate(S.today,-1)]=["+JSON.stringify(m)+"];");
  X("refaireRepas(shiftDate(S.today,-1),0)");
  eq(X('(S.dayMeals[S.today]||[]).length'),1);
  eq(X('S.dayMeals[S.today][0].slot'),'lunch','moment d\'origine garde');
  eq(X("S.inv.frigo[0].qty"),300,'stock');
  eq(X('S.dayMeals[shiftDate(S.today,-1)].length'),1,'modele intact');
});
t('garde nocturne : la question hier/aujourd\'hui s\'affiche dans Jour',()=>{
  prepa();X("S.dayMeals[shiftDate(S.today,-1)]=["+JSON.stringify(repas('Tard',400,20))+"];");
  const vrai=sb.heureProfil;sb.heureProfil=()=>2;
  try{X("refaireRepas(shiftDate(S.today,-1),0)");}finally{sb.heureProfil=vrai;}
  /* depuis le 16/11/2026 : range tout de suite dans aujourd'hui, marque « nuit », jamais hors de l'etat */
  eq(X('S.dayMeals[S.today].length'),1);eq(X('S.dayMeals[S.today][0].name'),'Tard');eq(X('S.dayMeals[S.today][0].nuit'),1);
  eq(X('S.mainTab'),'accueil');
  if(X('renderFreeMealNightModal()').indexOf('Tard')<0)throw new Error('question absente');
});
t('un repas libre en attente de nuit bascule aussi sur Jour',()=>{
  const i=src.indexOf('_poserRepasNuit(_meal);');if(i<0)throw new Error('garde nocturne absente');
  if(!/S\.mainTab='accueil'/.test(src.slice(i,i+80)))throw new Error('onglet non force');
});

console.log('\n=== VC. Appliquer la cible conseillee ===');
t('*** une etape ne depasse pas 300 kcal ***',()=>{
  X("TARGETS={kcal:2300,prot:170,gluc:230,lip:70};");
  eq(X('_etapeCible(1610)'),2000);eq(X('_etapeCible(2150)'),2150);eq(X('_etapeCible(2800)'),2600);
  eq(X('_etapeCible(2280)'),null,'ecart < 50');eq(X('_etapeCible(1100)'),null,'sous 1200');
});
t('*** proteines et lipides gardes, glucides ajustes ***',()=>{
  prepa();X("S.profil={prenom:'L',cibles:{kcal:2300,prot:170,gluc:230,lip:70}};TARGETS=_ciblesProfil();");
  X('appliquerCibleConseillee(2000)');
  eq(JSON.stringify(X('S.profil.cibles')),JSON.stringify({kcal:2000,prot:170,gluc:155,lip:70}));
  eq(X('TARGETS.kcal'),2000);eq(X('S.profil.prenom'),'L','profil ecrase');
});
t('refuser la confirmation ne change rien',()=>{
  prepa();X("S.profil={cibles:{kcal:2300,prot:170,gluc:230,lip:70}};TARGETS=_ciblesProfil();");
  const vrai=sb.confirm;sb.confirm=()=>false;
  try{X('appliquerCibleConseillee(2000)');}finally{sb.confirm=vrai;}
  eq(X('TARGETS.kcal'),2300);
});
t('le bouton n\'apparait qu\'en seche, quand la perte ralentit',()=>{
  X("TARGETS={kcal:2300,prot:170,gluc:230,lip:70};");
  const bloc=pw=>X('renderTDEEBlock')({ok:true,tdee:2161,perWeek:pw,days:28,avgCal:2154,logs:29});
  if(!/appliquer-cible/.test(bloc(0)))throw new Error('absent en stagnation');
  if(/appliquer-cible/.test(bloc(0.4)))throw new Error('present alors que le rythme est bon');
  const vrai=sb._objectif;
  try{
    sb._objectif=()=>'prise';if(/appliquer-cible/.test(bloc(0)))throw new Error('present en prise de masse');
    sb._objectif=()=>'maintien';if(/appliquer-cible/.test(bloc(0)))throw new Error('present en maintien');
  }finally{sb._objectif=vrai;}
});

t('*** stagnation : un seul chiffre vise, TDEE − 550, annonce avec la depense ***',()=>{
  X("TARGETS={kcal:2300,prot:170,gluc:230,lip:70};");
  const h=X('renderTDEEBlock')({ok:true,tdee:2161,perWeek:0,days:28,avgCal:2154,logs:29});
  if(/200 kcal/.test(h))throw new Error('ancien chiffre contradictoire');
  if(h.indexOf('autour de 2161 kcal/j')<0||h.indexOf('vise ~1610 kcal/j, par étapes')<0)throw new Error('texte');
});
t('cible deja sous TDEE − 550 : ni hausse proposee, ni chiffre plus haut',()=>{
  X("TARGETS={kcal:1500,prot:170,gluc:120,lip:60};");
  [0,0.15,-0.3].forEach(pw=>{
    const h=X('renderTDEEBlock')({ok:true,tdee:2161,perWeek:pw,days:28,avgCal:2154,logs:29});
    if(/appliquer-cible/.test(h))throw new Error('bouton de hausse ('+pw+')');
    if(/vise ~1610/.test(h))throw new Error('vise plus haut que la cible ('+pw+')');
    if(h.indexOf('1500 kcal')<0)throw new Error('cible non rappelee ('+pw+')');
  });
});

console.log('\n=== VD. Barre « Reste » ===');
t('*** presente dans Jour seulement ***',()=>{
  prepa();X("S.mainTab='recipes';TARGETS={kcal:2300,prot:170,gluc:230,lip:70};S.dayMeals[S.today]=["+JSON.stringify(repas('A',1200,80))+"];");
  eq(X('_htmlBarreReste()'),'','hors Jour');
  X("S.mainTab='accueil';");
  const h=X('_htmlBarreReste()').replace(/\u202f|\u00a0/g,' ');
  if(h.indexOf('>1 100</b> kcal restantes')<0||h.indexOf('90 g prot.')<0)throw new Error(h);
  if(!/data-action="remonter-tracker"/.test(h))throw new Error('pas de retour en haut');
});
t('depassement et proteines atteintes',()=>{
  prepa();X("TARGETS={kcal:2300,prot:170,gluc:230,lip:70};S.dayMeals[S.today]=["+JSON.stringify(repas('A',2500,180))+"];");
  const h=X('_htmlBarreReste()');
  if(h.indexOf('>200</b> kcal au-dessus')<0||/prot\./.test(h))throw new Error(h);
});
t('un autre jour affiche est nomme',()=>{
  prepa();X("S.displayDate=shiftDate(S.today,-1);");
  if(X('_htmlBarreReste()').indexOf('Hier')<0)throw new Error('jour absent');
});
t('la barre est posee a chaque rendu, montree quand l\'etal est sorti de l\'ecran',()=>{
  if(!/ROOT\.innerHTML=`<div>\$\{_htmlBarreReste\(\)\}/.test(src))throw new Error('absente du rendu');
  if(!/_majBarreReste\(\);\}catch\(e\)\{_noterErreur\('js','decor/.test(src))throw new Error('pas de mise a jour apres rendu');
  if(!/hero\.getBoundingClientRect\(\)\.bottom<70/.test(src))throw new Error('seuil');
});

(async()=>{
  for(const [n,f] of tests){
    try{await f();pass++;console.log('  ok  '+n);}
    catch(e){fail++;console.log('  KO  '+n+' : '+e.message);}
  }
  console.log('---- '+pass+' ok, '+fail+' KO');
})();
