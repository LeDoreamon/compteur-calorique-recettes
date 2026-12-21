// Audit du 21/12/2026 : stock exact apres correction manuelle d'un repas, lignes estimees intactes a la
// modification, recette perso sans ligne estimee, refus du cloud explique, poids du profil, 👁 memorise, graphiques lisibles
const {sb,docEl}=require('./sb.js');
const vm=require('vm'),fs=require('fs');
let pass=0,fail=0;const tests=[];
function t(n,f){tests.push([n,f]);}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
const X=c=>vm.runInContext(c,sb);
const S=sb.S,src=fs.readFileSync('index.html','utf8');
const LS={};sb.localStorage={getItem:k=>(k in LS?LS[k]:null),setItem:(k,v)=>{LS[k]=String(v);},removeItem:k=>{delete LS[k];}};
const J=X('S.today'),J2=X("shiftDate(S.today,2)");
const clone=o=>JSON.parse(JSON.stringify(o));
const prepa=()=>{
  S.inv={frigo:[{id:'oeufs',name:'Oeufs',qty:12,unit:'pcs',macPiece:{kcal:72,prot:6,gluc:0,lip:5}},
      {id:'yaourts',name:'Yaourts',qty:6,unit:'pcs',dessert:true,macPiece:{kcal:50,prot:5,gluc:6,lip:0}}],
    congelateur:[{id:'karaage',name:'Poulet Karaage',qty:1000,unit:'g',mac100:{kcal:199,prot:17,gluc:12,lip:9}}],
    placards:[{id:'riz',name:'Riz',qty:1000,unit:'g',mac100:{kcal:350,prot:7,gluc:78,lip:1}}],epices:[]};
  S.dayMeals={};S.displayDate=J;S.recipeDesserts={};
  X("for(var i=RCP.length-1;i>=0;i--)if(RCP[i].id==='test_audit')RCP.splice(i,1)");
  X('RCP').push({id:'test_audit',name:'Riz aux œufs',slots:['lunch'],time:10,kcal:494,prot:19,gluc:78,lip:11,used:[{id:'riz',n:'Riz',qty:100},{id:'oeufs',n:'Oeufs',qty:2}]});
};
const stock=()=>{const r={};Object.values(S.inv).forEach(a=>a.forEach(i=>r[i.id]=i.qty));return JSON.stringify(r);};
const cuire=(k)=>{X("openConfirmCook('test_audit',1,S.today,false)");X('_cc').ings.forEach((g,i)=>{docEl('cc-'+i).value=String(g.qty*(k||1));});X('executeCook()');};
const vals=()=>X('_emRows').forEach((r,q)=>{docEl('em-ing-'+q).value=String(r.qty);});
const ouvrir=(j)=>{for(let q=0;q<20;q++)docEl('em-ing-'+q).value='';X("openEditMeal('"+(j||J)+"',0)");vals();};
const garder=()=>X("_emMoment='lunch';saveEditMeal()");
const supprimer=(j)=>{sb.__m=S.dayMeals[j||J][0];X('_mealStock(__m,1)');S.dayMeals[j||J].splice(0,1);};

console.log('\n=== XCII. Audit du 21/12/2026 ===');
t('*** total saisi a la main puis repas supprime : exactement ce qui avait ete pris revient (dessert compris) ***',()=>{
  prepa();const a=stock();S.recipeDesserts.test_audit='yaourt';cuire(2);eq(S.inv.placards[0].qty,800);
  ouvrir();X("setEditMealMode('macros')");docEl('em-kcal').value='900';garder();
  const m=S.dayMeals[J][0];eq(m.macros.kcal,900);eq(m.ings,undefined);if(!m.pris.length)throw new Error('trace perdue');
  supprimer();eq(stock(),a);
});
t('*** repas compose depuis l\'inventaire, total a la main : le stock revient aussi (avant : perdu) ***',()=>{
  prepa();const a=stock();S.dayMeals[J]=[{rid:'_free_1',name:'Libre',slot:'lunch',macros:{kcal:144,prot:12,gluc:0,lip:10},ings:[{id:'oeufs',n:'Oeufs',name:'Oeufs',qty:2,unit:'pcs',kcal:144,prot:12,gluc:0,lip:10}]}];
  sb.__m=S.dayMeals[J][0];X('_mealStock(__m,-1)');ouvrir();X("setEditMealMode('macros')");docEl('em-kcal').value='200';garder();supprimer();eq(stock(),a);
});
t('*** tous les ingredients retires puis repas supprime : la recette n\'est pas rendue une 2e fois ***',()=>{
  prepa();const a=stock();cuire();ouvrir();while(X('_emRows').length){X('emRemoveIng(0)');vals();}garder();eq(stock(),a,'rendus au retrait');
  const m=S.dayMeals[J][0];delete m.ings;   /* Firebase ne garde pas un tableau vide */
  supprimer();eq(stock(),a,'fantomes a la suppression');
});
t('*** base detaillee (stock non modifie) puis supprime : rien d\'invente, la recette d\'origine revient ***',()=>{
  prepa();const a=stock();S.dayMeals[J]=[{rid:'_free_2',name:'Resto',slot:'lunch',macros:{kcal:700,prot:30,gluc:70,lip:20}}];
  const detailler=()=>{ouvrir();X("setEditMealMode('ings')");X('emDetailBase()');X('emAddIngredient()');docEl('em-ing-sel').value='oeufs';docEl('em-ing-newqty').value='3';X('emConfirmAdd()');vals();garder();};
  detailler();eq(stock(),a,'stock intact');eq(S.dayMeals[J][0].macros.kcal,216);supprimer();eq(stock(),a,'3 œufs fantomes');
  S.dayMeals[J]=[{rid:'test_audit',name:'Riz aux œufs',slot:'lunch',macros:{kcal:494,prot:19,gluc:78,lip:11}}];sb.__m=S.dayMeals[J][0];X('_mealStock(__m,-1)');
  detailler();supprimer();eq(stock(),a,'recette sans detail');
});
t('copie d\'un repas au total saisi a la main : reprend le meme stock, dans sa limite, et le rend',()=>{
  prepa();cuire();ouvrir();X("setEditMealMode('macros')");docEl('em-kcal').value='450';garder();S.inv.placards[0].qty=60;const a=stock();
  X("copyMealTo(S.today,0,'"+J2+"')");eq(S.inv.placards[0].qty,0);eq(S.inv.frigo[0].qty,8);supprimer(J2);eq(stock(),a);
  eq(X('_repasRefaisable(S.dayMeals[S.today][0])'),false,'60 g de riz pour 100 : pas propose');S.inv.placards[0].qty=100;eq(X('_repasRefaisable(S.dayMeals[S.today][0])'),true);
});
t('*** suite d\'actions au hasard puis tout supprimer : stock de depart retrouve ***',()=>{
  let g=11;const rnd=k=>{g=(g*1103515245+12345)&0x7fffffff;return (g>>8)%k;};
  for(let tour=0;tour<60;tour++){prepa();const a=stock();for(let k=0;k<8;k++){const js=Object.keys(S.dayMeals).filter(j=>S.dayMeals[j].length),c=js.length?rnd(6):0;
      if(c===0){if(rnd(2))S.recipeDesserts.test_audit='yaourt';cuire(rnd(3)?1:9);continue;}
      const j=js[rnd(js.length)];S.displayDate=j;
      if(c===1){if(j!==J2)X("copyMealTo('"+j+"',0,'"+J2+"')");}else if(c===2)supprimer(j);
      else{ouvrir(j);if(c===3){X("setEditMealMode('macros')");docEl('em-kcal').value=String(100+rnd(800));}else{X("setEditMealMode('ings')");vals();const n=X('_emRows').length;if(n&&c===4){X('emRemoveIng('+rnd(n)+')');vals();}else if(n)docEl('em-ing-'+rnd(n)).value=String(rnd(4)*50);}garder();}
      S.dayMeals=clone(S.dayMeals);}
    Object.keys(S.dayMeals).forEach(j=>{while(S.dayMeals[j].length)supprimer(j);});eq(stock(),a,'tour '+tour);}
});
t('*** ligne estimee : garde ses calories meme si un article porte le meme nom (avant : 5 pieces lues 5 g) ***',()=>{
  prepa();S.dayMeals[J]=[{rid:'_free_3',name:'Resto',slot:'dinner',macros:{kcal:750,prot:40,gluc:80,lip:28,fib:6},ings:[{id:null,n:'Poulet Karaage',name:'Poulet Karaage',qty:5,unit:'pc',src:'ia',kcal:250,prot:20,gluc:15,lip:12,fib:1},
    {id:null,n:'Ramen',name:'Ramen',qty:1,unit:'pc',src:'ia',kcal:500,prot:20,gluc:65,lip:16}]}];
  ouvrir();garder();const m=S.dayMeals[J][0];eq(m.macros.kcal,750);eq(m.macros.fib,6,'fibres du repas gardees');eq(S.inv.congelateur[0].qty,1000);
  const k=()=>S.dayMeals[J][0].ings.find(g=>g.name==='Poulet Karaage');eq(k().src,'ia','marque ◇');eq(k().fib,1,'fibres de la ligne');
  ouvrir();docEl('em-ing-'+X('_emRows').findIndex(r=>r.name==='Poulet Karaage')).value='10';garder();eq(k().kcal,500,'2e modification');eq(k().fib,2);eq(S.dayMeals[J][0].macros.fib,undefined,'quantites changees : recompte');
});
t('ligne estimee ayant perdu sa marque (modifiee avant ce jour) : reconnue a son absence d\'identifiant',()=>{
  prepa();sb.__g={name:'Poulet Karaage',qty:2,unit:'pc',kcal:360};const r=X('_emMkRow(__g)');eq(r.src,'ia');sb.__r=r;eq(X('_emRowMacros(__r,2)').kcal,360);
});
t('*** recette perso depuis un repas : lignes estimees laissees de cote et dites ***',()=>{
  prepa();const vu=[];const av=sb.alert;sb.alert=m=>{vu.push(m);};
  S.dayMeals[J]=[{rid:'_free_4',name:'Mixte',slot:'lunch',macros:{kcal:234,prot:13,gluc:2,lip:19},ings:[{id:'oeufs',name:'Oeufs',qty:2,unit:'pcs',kcal:144},{id:null,n:'Sauce maison',name:'Sauce maison',qty:30,unit:'g',src:'ia',kcal:90}]}];
  ouvrir();X('emSaveAsRecipe()');eq(X('_cr').rows.map(r=>r.name).join(),'Oeufs');if(!vu.some(m=>/Sauce maison/.test(m)))throw new Error('non signale : '+vu);
  X('closeCustRec()');vu.length=0;S.dayMeals[J][0].ings.shift();ouvrir();X('emSaveAsRecipe()');eq(X('_cr'),null,'aucun article : pas de recette');if(!vu.length)throw new Error('silence');sb.alert=av;X('closeEditMeal()');
});
t('cloud qui refuse la lecture (401, 500) : message clair et note au journal',async()=>{
  const vrai=sb.fetch;sb.fetch=async()=>({ok:false,status:401,headers:{get:()=>null},json:async()=>({error:'x'})});
  try{X("fbUrl=async function(p){return 'https://x/'+p;}");await X('loadState()');eq(X('_lastSyncErr'),'Lecture — HTTP 401');}finally{sb.fetch=vrai;}
  if(!X('_lireJournal()').some(e=>/HTTP 401/.test(e.m)))throw new Error('pas au journal');
  const m=X("_libErreurSynchro('Lecture — HTTP 401')");if(!/erreur 401/.test(m)||!/ne te déconnecte pas/.test(m)||!/gardé ici/.test(m))throw new Error(m);   /* se deconnecter effacerait les saisies pas encore parties */
});
t('*** « Modifier le profil » : poids de la derniere pesee, pas celui de l\'inscription ***',()=>{
  S.profil={prenom:'T',sexe:'H',taille:172,poids:105,poidsVise:85,objectif:'perte',activite:'3',naissance:'1999-03-09'};S.weights=[{d:'2026-08-01',w:101},{d:'2026-08-20',w:97}];
  X('ouvrirEditionProfil()');const h=docEl('profil-overlay').innerHTML+docEl('profil-corps').innerHTML+docEl('pf-box').innerHTML;eq(X('_pCibles').poids,97);eq(S.profil.poids,105,'rien d\'enregistre sans valider');
  S.weights=[];X('ouvrirEditionProfil()');eq(X('_pCibles').poids,105,'sans pesee : celui du profil');
});
t('👁 detail des macros : retenu sur l\'appareil, sans envoi au cloud',()=>{
  S.voirMacrosIng=false;let n=0;const vrai=X('saveState');sb.__n=()=>n++;X('saveState=function(){__n();}');X('_emRows=[]');X('toggleEmMacros()');eq(LS.dz_voir_macros,'1');X('toggleEmMacros()');eq(LS.dz_voir_macros,'0');eq(n,0,'envois');sb.__v=vrai;X('saveState=__v');
});
t('graphiques du Bilan : etiquettes d\'au moins 11 ; champ de pesee qui ne pousse plus le bouton hors de la carte',()=>{
  const p=(src.match(/font-size="([\d.]+)"/g)||[]).map(s=>+s.match(/[\d.]+/)[0]).filter(v=>v<11);eq(p.join(),'','trop petit :');
  if(!/id="weight-input"[^>]*flex:1;min-width:0;/.test(src))throw new Error('min-width');
});

(async()=>{for(const [n,f] of tests){try{await f();pass++;console.log('  ok  '+n);}catch(e){fail++;console.log('  KO  '+n+' -> '+e.message);}}
console.log('---- '+pass+' ok, '+fail+' KO');})();
