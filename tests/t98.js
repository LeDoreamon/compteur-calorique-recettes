// Revoir le point du coach depuis le suivi ; duree d'affichage selon la longueur (15/10/2026, demande de Liam)
const {sb}=require('./sb.js');
const vm=require('vm');
let pass=0,fail=0;
function t(n,f){try{f();console.log('  ok  '+n);pass++;}catch(e){console.log('  KO  '+n+' -> '+e.message);fail++;}}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
const X=c=>vm.runInContext(c,sb);
const S=sb.S;
X('heureProfil=function(){return 15;}');
function jour(d,kcal,act){
  X("TARGETS={kcal:2300,prot:170,gluc:230,lip:70};S.profil={prenom:'T',objectif:'perte'};");
  S.inv={frigo:[],placards:[],congelateur:[],epices:[]};
  S.dayMeals={};if(kcal)S.dayMeals[d]=[{rid:'x',name:'Repas',mult:1,slot:'lunch',macros:{kcal:kcal,prot:60,gluc:100,lip:30}}];
  X('__setBurn')(act?{[d]:{steps:0,activities:[{name:'Muscu',min:60,kcal:act}]}}:{});
}

console.log('\n=== LXVIII. Revoir le point du coach ===');
t('*** le dernier point est retenu (jour et source) ***',()=>{
  jour(S.today,1500,400);
  X("showCoachToast(S.today,'activite')");eq(X('_dernierCoach.day'),S.today);eq(X('_dernierCoach.source'),'activite');
  X('showCoachToast(S.today)');eq(X('_dernierCoach.source'),undefined,'repas');
});
const bulle=()=>X('_htmlBulle(S.displayDate)');
t('*** la bulle garde le message d\'activite tant que c\'est le dernier ***',()=>{
  jour(S.today,1500,400);X("showCoachToast(S.today,'activite')");
  if(!/Activité enregistrée/.test(bulle()))throw new Error(bulle().slice(0,120));
  if(!/Activité enregistrée/.test(bulle()))throw new Error('perdu au rendu suivant');
});
t('*** la bulle est recalculee avec les donnees du moment ***',()=>{
  jour(S.today,1500,0);X('showCoachToast(S.today)');const avant=bulle();
  S.dayMeals[S.today].push({rid:'y',name:'Encas',mult:1,slot:'snack',macros:{kcal:200,prot:20,gluc:10,lip:5}});
  const apres=bulle();
  if(/Activité enregistrée/.test(apres))throw new Error('pas le point repas : '+apres.slice(0,120));
  if(avant===apres)throw new Error('non recalcule');
});
t('un autre jour que le dernier : point repas de ce jour-la',()=>{
  const hier=X('shiftDate(S.today,-1)');jour(hier,2100,0);X("_dernierCoach={day:S.today,source:'activite',a:{titre:'Activité enregistrée',corps:'x'}};S.displayDate='"+hier+"'");
  if(/Activité enregistrée/.test(bulle()))throw new Error('rejoue l\'activite d\'un autre jour');
  X('S.displayDate=S.today');
});
t('*** la bulle est toujours la, meme sans repas, et ouvre le detail (refonte 12/2026) ***',()=>{
  [[1500,0],[0,300],[0,0]].forEach(p=>{jour(S.today,p[0],p[1]);X('_dernierCoach=null');const h=X('renderAccueil()');
    if(!/<button class="k-bulle[^"]*" onclick="ouvrirJournee\(\)"><small>Le point du coach<\/small><b class="t">[^<]+<\/b>[^<]+/.test(h))throw new Error(p.join()+' : '+h.slice(h.indexOf('k-bulle'),h.indexOf('k-bulle')+300));});
});
t('apres un ajout : retour en haut de Jour, bulle animee une seule fois',()=>{
  jour(S.today,1500,0);X("S.mainTab='recipes';S.openRec='x';");
  let anime=0;const v=X('render');X('render=function(){}');sb.render=()=>{if(/k-bulle neuf/.test(X('_htmlBulle(S.today)')))anime++;};
  try{X('showCoachToast(S.today)');}finally{sb.render=v;}
  eq(X('S.mainTab'),'accueil');eq(X('S.openRec'),null);eq(anime,1);if(/k-bulle neuf/.test(X('_htmlBulle(S.today)')))throw new Error('rejouee');
});
t('*** message d\'information : 7 s au moins, 20 s au plus, selon la longueur ***',()=>{
  eq(X("_dureeToast('Ok','Court.')"),7000);
  eq(X("_dureeToast('T','"+'x'.repeat(149)+"')"),12000,'150 caracteres');
  eq(X("_dureeToast('T','"+'x'.repeat(900)+"')"),20000);
  if(!/_coachTid=setTimeout\(hideCoachToast,_dureeToast\(titre,corps\)\);/.test(require('fs').readFileSync('index.html','utf8')))throw new Error('non branche');
});
console.log('---- '+pass+' ok, '+fail+' KO');
