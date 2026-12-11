// Seance du programme : la duree enregistree est celle annoncee par le bouton (11/12/2026, video de Liam :
// « Ajouter · 8 min · ~52 kcal », enregistre « Cardio · 30 min · 196 kcal »)
const {sb,docEl}=require('./sb.js');
const vm=require('vm');
let pass=0,fail=0;const tests=[];
function t(n,f){tests.push([n,f]);}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
const X=c=>vm.runInContext(c,sb);
X("S.weights=[{d:'2026-09-20',w:98}];S.programme=[{id:'cardio',nom:'Cardio',min:30,met:5,exos:'Marche inclinée'}];");
const ajouter=v=>{X('_burnActs.length=0;renderProgramme()');docEl('burn-prog-sel').value='cardio';X('renderProgramme()');
  docEl('burn-prog-min').value=v;X('renderProgrammeApercu()');
  const bouton=docEl('burn-prog-apercu').innerHTML;X('ajouterSeanceProgramme()');return {bouton,a:X('_burnActs[0]')};};

console.log('\n=== XCIX. Seance du programme : duree du bouton = duree enregistree ===');
t('*** 8 min : enregistree 8 min, memes kcal que le bouton ***',()=>{
  const r=ajouter('8');eq(r.a.min,8);
  const k=r.bouton.match(/Ajouter · (\d+) min · ~(\d+) kcal/);if(!k)throw new Error(r.bouton);
  eq(k[1],8);eq(r.a.kcal,+k[2],'kcal du bouton / enregistrees :');eq(r.a.kcal,Math.round(4*98*8/60));
});
t('1 min et 300 min acceptees, 301 ou vide : duree prevue (30 min)',()=>{
  eq(ajouter('1').a.min,1);eq(ajouter('300').a.min,300);eq(ajouter('301').a.min,30);eq(ajouter('').a.min,30);eq(ajouter('0').a.min,30);
});
t('duree hors bornes : le bouton annonce aussi la duree prevue',()=>{
  const r=ajouter('500');if(r.bouton.indexOf('Ajouter · 30 min')<0)throw new Error(r.bouton);eq(r.a.min,30);
});

(async()=>{for(const [n,f] of tests){try{await f();pass++;console.log('  ok  '+n);}catch(e){fail++;console.log('  KO  '+n+' -> '+e.message);}}
console.log('---- '+pass+' ok, '+fail+' KO');})();
