const {sb,reg,docEl}=require('./sb.js');
const fs=require('fs');
let pass=0,fail=0;
function t(n,f){try{f();console.log('  ok  '+n);pass++;}catch(e){console.log('  KO  '+n+' -> '+e.message);fail++;}}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
const S=sb.S,G=n=>sb[n]||sb.window[n];
const src=fs.readFileSync('index.html','utf8');
const INV=require('./data/inv.json');

function stock(){
  const c={frigo:[],placards:[],congelateur:[],epices:[]};
  Object.keys(INV).forEach(function(k){
    const it=INV[k];const o={id:it.id,name:it.n,unit:it.u,qty:(it.q===-1?null:it.q)};
    if(it.piece)o.macPiece={kcal:it.piece[0],prot:it.piece[1],gluc:it.piece[2],lip:it.piece[3]};
    else o.mac100={kcal:it.m[0],prot:it.m[1],gluc:it.m[2],lip:it.m[3]};
    if(it.pieceG)o.pieceG=it.pieceG;
    c.placards.push(o);
  });
  S.inv=c;S.dayMeals[S.today]=[];
}
function repas(slot,kcal,prot){
  S.dayMeals[S.today].push({rid:'r'+slot,name:slot,mult:1,slot:slot,
    macros:{kcal:kcal,prot:prot,gluc:40,lip:15}});
}

const aHeure=(h,f)=>{const v=sb.heureProfil;sb.heureProfil=()=>h;try{return f();}finally{sb.heureProfil=v;}};   /* le bac a sable est fige a midi : apres 11 h, le petit-dej n'est plus propose */
console.log('\n=== FD. Ordre des repas ===');
t('*** journee vierge : on commence par le petit-dejeuner ***',()=>{
  stock();
  eq(aHeure(9,()=>G('prochainMoment')(S.today)).id,'breakfast');
});
t('*** petit-dejeuner pris : on passe au dejeuner ***',()=>{
  stock();repas('breakfast',460,35);
  eq(G('prochainMoment')(S.today).id,'lunch');
});
t('*** un diner deja loggé ne fait pas sauter le dejeuner ***',()=>{
  stock();repas('breakfast',460,35);repas('dinner',800,60);
  eq(G('prochainMoment')(S.today).id,'lunch','doit revenir au dejeuner manquant');
});
t('*** la collation ne vient qu\'en dernier ***',()=>{
  stock();repas('breakfast',400,30);repas('lunch',700,60);repas('dinner',700,60);
  eq(G('prochainMoment')(S.today).id,'snack');
});
t('un petit-dejeuner pas encore pris revient en premier, tant que c\'est l\'heure',()=>{
  stock();repas('lunch',700,60);repas('dinner',700,60);
  eq(aHeure(9,()=>G('prochainMoment')(S.today)).id,'breakfast');
  eq(aHeure(11,()=>G('prochainMoment')(S.today)).id,'snack','apres 11 h');
});
t('*** un repas saute n\'est plus propose une fois son heure passee (accord de Liam : « Petit-dej » a 19 h) ***',()=>{
  const p=h=>aHeure(h,()=>{const m=G('prochainMoment')(S.today);return m?m.id:null;});
  stock();[[4,'breakfast'],[10,'breakfast'],[11,'lunch'],[15,'lunch'],[16,'dinner'],[19,'dinner'],[23,'dinner']].forEach(([h,m])=>eq(p(h),m,'rien de note, '+h+' h'));
  stock();repas('lunch',700,60);eq(p(19),'dinner','petit-dej saute');
  stock();repas('breakfast',400,30);eq(p(19),'dinner','dejeuner saute');
  stock();repas('dinner',700,60);eq(p(21),'snack','diner pris');
  stock();repas('dinner',700,60);repas('snack',100,10);eq(p(21),null,'plus rien a venir');
  aHeure(21,()=>{const s=G('suggestionsAccueil')(S.today,3);eq(s.moment,null);eq(s.recettes.length,0,'aucune idee de petit-dej le soir');});
});
t('un autre jour, aucun moment n\'est passe : completer hier ou preparer demain',()=>{
  [-1,1].forEach(n=>{const j=sb.shiftDate(S.today,n);S.dayMeals[j]=[];eq(aHeure(20,()=>G('prochainMoment')(j)).id,'breakfast');delete S.dayMeals[j];});
});
t('les quatre moments couverts : plus rien a proposer',()=>{
  stock();['breakfast','lunch','dinner','snack'].forEach(function(s){repas(s,400,30);});
  eq(G('prochainMoment')(S.today),null);
});
t('un repas sans moment ne compte pour aucun',()=>{
  stock();
  S.dayMeals[S.today].push({rid:'x',name:'Sans moment',mult:1,macros:{kcal:500,prot:30,gluc:40,lip:15}});
  eq(aHeure(9,()=>G('prochainMoment')(S.today)).id,'breakfast');
});

console.log('\n=== FE. Ce qu\'il reste ===');
t('*** journee vierge : tout reste a couvrir ***',()=>{
  stock();
  const r=G('resteDuJour')(S.today);
  eq(r.kcal,sb.TARGETS.kcal);eq(r.prot,sb.TARGETS.prot);
});
t('le reste diminue avec les repas',()=>{
  stock();repas('breakfast',460,35);
  const r=G('resteDuJour')(S.today);
  eq(r.kcal,sb.TARGETS.kcal-460);eq(r.prot,sb.TARGETS.prot-35);
});
t('*** un depassement ne donne jamais de reste negatif ***',()=>{
  stock();repas('breakfast',5000,300);
  const r=G('resteDuJour')(S.today);
  eq(r.kcal,0);eq(r.prot,0);
});

console.log('\n=== FF. Suggestions ===');
t('*** les recettes proposees correspondent au moment ***',()=>{
  [[9,'breakfast'],[13,'lunch'],[19,'dinner']].forEach(function(c){
    stock();const s=aHeure(c[0],function(){return G('suggestionsAccueil')(S.today,3);});
    eq(s.moment.id,c[1],c[0]+' h');if(!s.recettes.length)throw new Error('aucune suggestion a '+c[0]+' h');
    s.recettes.forEach(function(x){if(x.r.slots.indexOf(c[1])<0)throw new Error(x.r.name+' n\'est pas pour '+c[1]);});
  });
});
t('*** apres le petit-dejeuner, ce sont des plats ***',()=>{
  stock();repas('breakfast',460,35);
  const s=G('suggestionsAccueil')(S.today,3);
  s.recettes.forEach(function(x){
    if(x.r.slots.indexOf('lunch')<0)throw new Error(x.r.name+' n\'est pas un dejeuner');
  });
});
t('*** rien qui fasse exploser le budget ***',()=>{
  stock();repas('breakfast',400,30);repas('lunch',700,60);repas('dinner',900,70);
  const s=G('suggestionsAccueil')(S.today,3);
  const r=G('resteDuJour')(S.today);
  if(s.recettes.length){
    const pire=Math.max.apply(null,s.recettes.map(function(x){return x.m.kcal;}));
    if(pire>r.kcal+400)throw new Error('propose '+pire+' kcal pour '+r.kcal+' restantes');
  }
});
t('seules les recettes realisables sont proposees',()=>{
  S.inv={frigo:[],placards:[],congelateur:[],epices:[]};S.dayMeals[S.today]=[];
  eq(G('suggestionsAccueil')(S.today,3).recettes.length,0,'stock vide : rien ne doit etre propose');
});
t('au plus le nombre demande',()=>{
  stock();
  eq(G('suggestionsAccueil')(S.today,2).recettes.length<=2,true);
});
t('aucune suggestion quand tout est couvert',()=>{
  stock();['breakfast','lunch','dinner','snack'].forEach(function(s){repas(s,400,30);});
  const s=G('suggestionsAccueil')(S.today,3);
  eq(s.moment,null);eq(s.recettes.length,0);
});

console.log('\n=== FG. Rendu de la page ===');
t('*** la page s\'affiche sans erreur ***',()=>{
  stock();
  const h=G('renderAccueil')();
  if(!h||h.length<400)throw new Error('rendu trop court');
  if(/NaN|undefined/.test(h))throw new Error(h.slice(0,200));
});
t('le bloc macros du jour est present',()=>{
  const h=G('renderAccueil')();
  ['id="acc-objectif"','Protéines','Glucides','Lipides','Fibres'].forEach(function(x){
    if(h.indexOf(x)<0)throw new Error(x+' absent');
  });
});
t('*** les macros affichees sont celles du jour seul ***',()=>{
  stock();repas('breakfast',460,35);
  const h=G('renderAccueil')();
  if(h.indexOf('<b class="k-n">35</b> sur '+sb.TARGETS.prot+' g')<0)throw new Error('proteines du jour absentes');
});
t('*** les recettes proposees sont celles du prochain repas ***',()=>{
  stock();
  const h=aHeure(9,()=>G('renderAccueil')());
  if(!/<h2>Pour le petit déjeuner<\/h2>/.test(h))throw new Error('bloc absent');
  stock();if(!/<h2>Pour le dîner<\/h2>/.test(aHeure(19,()=>G('renderAccueil')())))throw new Error('19 h : le diner');
  if(!/data-action="go-recipe"/.test(h))throw new Error('aucune recette');
});
t('les suggestions sont cliquables',()=>{
  stock();
  const h=G('renderAccueil')();
  if(!/data-action="go-recipe"/.test(h))throw new Error('non cliquables');
});
t('*** l\'activite du jour est proposee ***',()=>{
  const h=G('renderAccueil')();
  if(h.indexOf('data-action="log-burn" data-day="'+S.today+'"')<0)throw new Error('bouton absent');
});
const feuille=()=>{let h='';const v=sb._feuille;sb._feuille=(id,t,c,p)=>{h=t+c+(p||'');};try{sb.ouvrirJournee();}finally{sb._feuille=v;}return h;};
t('la depense s\'affiche une fois enregistree',()=>{
  stock();
  G('__setBurn')({[S.today]:{steps:12000,activities:[{kcal:300,n:'Muscu'}]}});
  const h=feuille();
  if(!/Activité du jour/.test(h))throw new Error('section absente');
  if(!/12\s?000 pas/.test(h.replace(/\u202f|\u00a0/g,' ')))throw new Error('pas non affiches');
  if(!/Muscu/.test(h))throw new Error('activite non listee');
  G('__setBurn')({});
});
t('aucune ligne de depense si rien n\'est enregistre',()=>{
  stock();G('__setBurn')({});
  if(/dépensés/.test(G('renderAccueil')()))throw new Error('ligne affichee a tort');
});

console.log('\n=== FH. Integration ===');
t('*** Jour est le premier onglet ***',()=>{
  const i=src.indexOf("const _BNAV=[");
  const b=src.slice(i,i+400);
  if(i<0||b.indexOf("'accueil'")<0||b.indexOf("'accueil'")>b.indexOf("'recipes'"))throw new Error('Jour n\'est pas en premier');
});
t('on arrive sur l\'accueil au choix du profil',()=>{
  if(!/S\.mainTab='accueil'/.test(src))throw new Error('arrivee ailleurs');
});
t('l\'ordre de navigation inclut l\'accueil',()=>{
  if(!/_NAVORDER=\['accueil'/.test(src))throw new Error('absent de l\'ordre');
});
t('*** l\'icone de l\'inventaire est un frigo dessine ***',()=>{
  if(!/ICONE_FRIGO/.test(src))throw new Error('icone absente');
  if(!/<rect x="5.5" y="2.5"/.test(src))throw new Error('trace absent');
  if(!/fill="#8FA8B8"/.test(src))throw new Error('frigo non colore');
  if(/'inventory','\\ud83e\\uddca'/.test(src))throw new Error('glacon encore utilise');
});
t('*** ouvrir une suggestion ouvre la recette en plein ecran, sans quitter Jour ***',()=>{
  const id=sb.RCP.find(r=>r.id&&r.name&&r.used).id;S.mainTab='accueil';
  sb._onActionClick({target:{closest:()=>({dataset:{action:'go-recipe',val:id},querySelector(){return null;}})}});
  eq(S.openRec,id);eq(S.mainTab,'accueil');
  if(docEl('root').innerHTML.indexOf('id="recette-plein"')<0)throw new Error('recette non affichee');
  sb._onActionClick({target:{closest:()=>({dataset:{action:'fermer-recette'},querySelector(){return null;}})}});
  eq(S.openRec,null);
});
console.log('\n---- '+pass+' ok, '+fail+' KO ----');

console.log('\n=== FM. Pas de clignotement au demarrage ===');
t('*** l\'etat par defaut pointe deja sur l\'accueil ***',()=>{
  if(!/mainTab:'accueil'/.test(src))
    throw new Error('un premier rendu aurait lieu sur un autre onglet');
  if(/mainTab:'recipes'/.test(src))throw new Error('valeur par defaut encore sur les recettes');
});
t('le choix de profil confirme l\'accueil',()=>{
  const i=src.indexOf('function selectProfile');
  if(!/S\.mainTab='accueil'/.test(src.slice(i,i+700)))throw new Error('selectProfile pointe ailleurs');
});
t('l\'onglet initial du bac a sable est bien l\'accueil',()=>{
  eq(sb.S.mainTab,'accueil');
});
console.log('\n---- total '+pass+' ok, '+fail+' KO ----');

console.log('\n=== FM. Arrivee sur l\'accueil, sans clignotement ===');
t('*** l\'accueil est rendu avant que le calque ne se leve ***',()=>{
  const i=src.indexOf('function selectProfile');
  const b=src.slice(i,i+700);
  const iRender=b.indexOf('render();');
  const iCalque=b.indexOf("profile-screen').style.display='none'");
  if(iRender<0)throw new Error('aucun rendu avant');
  if(iCalque<0)throw new Error('calque introuvable');
  if(iRender>iCalque)throw new Error('le calque se leve avant le rendu : l\'onglet precedent se voit');
});
t('l\'onglet vise est bien l\'accueil',()=>{
  const i=src.indexOf('function selectProfile');
  const b=src.slice(i,i+700);
  if(b.indexOf("S.mainTab='accueil'")<0)throw new Error('mainTab non pose');
  if(b.indexOf("S.mainTab='accueil'")>b.indexOf('render();'))
    throw new Error('rendu avant que l\'onglet soit choisi');
});
t('*** aucune animation de transition a l\'arrivee ***',()=>{
  const i=src.indexOf('function selectProfile');
  if(!/_lastMainTab='';_lastMealTab='';_lastDay='';/.test(src.slice(i,i+700)))
    throw new Error('les reperes d\'animation ne sont pas remis a zero');
});
t('le rendu final suit le chargement des donnees',()=>{
  const i=src.indexOf('function selectProfile');
  /* depuis le 13/12/2026, l'ecran de chargement se ferme juste avant ce rendu */
  if(!/loadState\(\)\.then\(\(\)=>\{?(_fermerChargement\(\);)?render\(\)/.test(src.slice(i,i+1100)))
    throw new Error('pas de rendu apres chargement');
});
t('*** un seul onglet est rendu, l\'accueil ***',()=>{
  const vus=[];
  const vrai=sb.window.render;
  sb.window.render=function(){vus.push(S.mainTab);return vrai.apply(null,arguments);};
  S.inv={frigo:[],placards:[],congelateur:[],epices:[]};
  try{G('selectProfile')('liam');}finally{sb.window.render=vrai;}
  if(!vus.length)throw new Error('aucun rendu');
  const autres=vus.filter(function(x){return x!=='accueil';});
  if(autres.length)throw new Error('onglets intermediaires : '+autres.join(', '));
});
console.log('\n---- total '+pass+' ok, '+fail+' KO ----');

console.log('\n=== FR. Activite detaillee sur l\'accueil ===');
function poseJour(kcal,steps,acts){
  S.inv={frigo:[],placards:[],congelateur:[],epices:[]};
  S.dayMeals[S.today]=kcal?[{rid:'x',name:'Repas',mult:1,slot:'lunch',
    macros:{kcal:kcal,prot:60,gluc:100,lip:30}}]:[];
  G('__setBurn')(steps||acts?{[S.today]:{steps:steps||0,activities:acts||[]}}:{});
}
t('*** les pas sont affiches avec leur apport ***',()=>{
  poseJour(2226,12400,[]);
  const h=feuille();
  if(!/12\s?400 pas/.test(h.replace(/\u202f|\u00a0/g,' ')))throw new Error('pas absents');
  if(!/Activité du jour/.test(h))throw new Error('section absente');
});
t('*** chaque activite est listee par son nom ***',()=>{
  poseJour(2226,8000,[{kcal:300,n:'Muscu'},{kcal:180,n:'Vélo'}]);
  const h=feuille();
  if(!/Muscu/.test(h))throw new Error('Muscu absente');
  if(!/Vélo/.test(h))throw new Error('Vélo absente');
  if(!/300 kcal/.test(h))throw new Error('calories de l\'activite absentes');
});
t('une activite sans nom reste lisible',()=>{
  poseJour(2000,0,[{kcal:250}]);
  const h=feuille();
  if(/undefined/.test(h))throw new Error('nom manquant mal gere');
  if(!/Activité<\/span>/.test(h))throw new Error('libelle de repli absent');
});
t('aucune section sans activite enregistree',()=>{
  poseJour(2000,0,[]);
  const h=G('renderAccueil')();
  if(/Activité du jour/.test(h))throw new Error('section affichee a tort');
});

console.log('\n=== FS. Marge avec l\'activite ===');
// Decision du 25/09/2026 : en seche, l'activite ne s'ajoute pas a la cible
// (elle creuse le deficit) ; en maintien et en prise, elle est a compenser.
// 12/10/2026 (demande de Liam) : la marge (reste + activite) s'affiche aussi
// en seche, sans toucher a la cible : vert, orange (deficit serre) ou rouge.
t('*** seche : la marge s\'affiche (reste + activite), la cible ne bouge pas ***',()=>{
  S.profil={objectif:'perte'};poseJour(2000,12400,[{kcal:300,n:'Muscu'}]);
  const b=sb.getBurn(S.today),reste=Math.round(sb.TARGETS.kcal-2000);
  const h=G('renderAccueil')();
  if(h.indexOf('Marge du jour')<0)throw new Error('marge absente en seche');
  if(h.indexOf((reste+b.total)+' kcal')<0)throw new Error('marge attendue '+(reste+b.total));
  if(h.indexOf(reste+' restantes + '+b.total+' d\'activité')<0)throw new Error('calcul non detaille');
  if(!/Pour l'instant, belle marge/.test(h))throw new Error('etat bleu clair');
  if(/Activité à compenser/.test(h))throw new Error('« a compenser » en seche');
  eq(G('_cibleDuJour')(S.today),sb.TARGETS.kcal,'cible du jour inchangee en seche');
});
t('*** maintien : la marge vaut cible plus depense moins consomme ***',()=>{
  S.profil={objectif:'maintien'};poseJour(2226,12400,[{kcal:300,n:'Muscu'}]);
  const b=sb.getBurn(S.today);
  const attendu=Math.round(sb.TARGETS.kcal+b.total-2226);
  const h=G('renderAccueil')();
  if(h.indexOf(attendu+' kcal')<0)throw new Error('marge attendue '+attendu+' absente du rendu');
  if(!/d'activité à compenser/.test(h))throw new Error('maintien : a compenser');
});
t('*** un depassement est annonce comme tel, avec son montant ***',()=>{
  S.profil={objectif:'prise'};poseJour(4000,0,[{kcal:100,n:'Marche'}]);
  const h=G('renderAccueil')();
  const d=Math.round(4000-sb.TARGETS.kcal-100);
  if(h.indexOf('+'+d+' kcal')<0||!/Trop : \d+ kcal au-dessus de ta cible et de ton activité/.test(h))throw new Error('depassement non signale ('+d+')');
});
t('*** le tracker n\'affiche plus de « Balance » ***',()=>{
  if(/Balance : /.test(src))throw new Error('l\'ancienne balance subsiste');
});
t('*** la marge du jour affiche est sous les barres, une seule fois, quel que soit l\'objectif ***',()=>{
  poseJour(1200,12000,[]);
  ['perte','maintien','prise'].forEach(o=>{S.profil={objectif:o};
    const h=G('renderAccueil')();
    eq((h.match(/class="marge-jour"/g)||[]).length,1,o);
    if(h.indexOf('class="marge-jour"')<h.indexOf('id="acc-objectif"'))throw new Error('au-dessus des barres');});
  S.profil=null;
  if(/_ligneDeficitJour/.test(src))throw new Error('ancienne ligne de seche encore la');
});
t('la marge de Jour, de la feuille du coach, du message et de la barre passent par le meme calcul',()=>{
  ["+_htmlMarge(dd)\n",'var g=_margeJour(jour);','var g=_margeJour(day);','g=_margeJour(dd);'].forEach(function(s){if(src.indexOf(s)<0)throw new Error(s+' absent');});
  eq((src.match(/\+_htmlMarge\(dd\)/g)||[]).length,2,'Jour et feuille');
  S.profil=null;
});
t('rien ne s\'affiche sans depense',()=>{
  poseJour(2000,0,[]);
  eq(G('_margeJour')(S.today),null,'marge sans activite');
  if(G('renderAccueil')().indexOf('Marge du jour')>=0)throw new Error('encadre a vide');
});
console.log('\n---- total '+pass+' ok, '+fail+' KO ----');
