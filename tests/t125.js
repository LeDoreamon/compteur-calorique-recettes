// Garde nocturne en plein jour (07/12/2026, rapport de Liam : « Il est tard : c'était pour hier ou pour aujourd'hui ? » a 16h46)
const {sb}=require('./sb.js');
const vm=require('vm');
let pass=0,fail=0;const tests=[];
function t(n,f){tests.push([n,f]);}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
const X=c=>vm.runInContext(c,sb);
const repas=(nom,nuit)=>{const m={rid:'_free_x',mult:1,dessert:null,customDessert:null,name:nom,slot:'breakfast',macros:{kcal:400,prot:30,gluc:40,lip:10}};if(nuit)m.nuit=1;return JSON.stringify(m);};
const prepa=()=>X(`_loaded=true;S.mainTab='recipes';S.dayMeals={};S.inv={frigo:[],congelateur:[],placards:[],epices:[]};`);
const nuit=f=>{X('var __hp=heureProfil;heureProfil=function(){return 2;}');try{return f();}finally{X('heureProfil=__hp');}};
const texte=()=>X('renderFreeMealNightModal()').replace(/<[^>]+>/g,' ');

console.log('\n=== XCVIII. Garde nocturne : jamais « il est tard » en plein jour ===');
t('*** copier une journee entiere ne recopie pas la marque « nuit » ***',()=>{
  prepa();X("S.displayDate=shiftDate(S.today,-1);S.dayMeals[S.displayDate]=["+repas('Flocons d\\\'avoine',1)+","+repas('Omelette')+"]");
  X('copyDayTo(S.today)');
  eq(X('S.dayMeals[S.today].length'),2);
  eq(X('S.dayMeals[S.today].some(function(m){return m.nuit;})'),false,'marque recopiee :');
  eq(X('renderFreeMealNightModal()'),'','question affichee apres une copie :');
});
t('*** reponse oubliee, vue apres 4 h : la question reste, sans heure ni « il est tard » ***',()=>{
  prepa();X("S.dayMeals[S.today]=["+repas('Flocons',1)+"]");
  const s=texte();
  if(/Il est tard|\d\dh\d\d/.test(s))throw new Error(s);
  if(s.indexOf('entre minuit et 4 h')<0||s.indexOf('Flocons')<0||s.indexOf('en attendant ta réponse')<0)throw new Error(s);
});
t('la nuit, la question garde l\'heure et « Il est tard »',()=>{
  prepa();X("S.dayMeals[S.today]=["+repas('Flocons',1)+"]");
  const s=nuit(texte);
  if(s.indexOf('Il est tard')<0||!/\d\dh\d\d/.test(s))throw new Error(s);
});

(async()=>{for(const [n,f] of tests){try{await f();pass++;console.log('  ok  '+n);}catch(e){fail++;console.log('  KO  '+n+' -> '+e.message);}}
console.log('---- '+pass+' ok, '+fail+' KO');})();
