// Jamais rendre au stock ce qui n'a pas ete pris (14/12/2026, rapport de Liam) : un repas copie pour le
// lendemain avec un yaourt alors qu'il n'en restait plus ; retirer le yaourt de la copie le remettait en stock
const {sb,docEl}=require('./sb.js');
const vm=require('vm');
let pass=0,fail=0;
function t(n,f){try{f();console.log('  ok  '+n);pass++;}catch(e){console.log('  KO  '+n+' -> '+e.message);fail++;}}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
const X=c=>vm.runInContext(c,sb);
const S=sb.S;
const J=X('S.today'),J1=X("shiftDate(S.today,1)");
const prepa=(yaourts,lignes)=>{
  S.inv={frigo:[{id:'poulet',name:'Blanc de poulet',qty:1000,unit:'g',mac100:{kcal:120,prot:23,gluc:0,lip:2}},
      {id:'yaourt',name:'Yaourt nature',qty:yaourts,unit:'pcs',macPiece:{kcal:60,prot:5,gluc:6,lip:1}},
      {id:'chili',name:'Chili maison',qty:2.667,unit:'parts',plat:{creeLe:'2026-12-10',parts:3,poidsEstime:900,ings:[]},macPiece:{kcal:520,prot:40,gluc:45,lip:15},pieceG:300}],
    placards:[{id:'riz',name:'Riz',qty:500,unit:'g',mac100:{kcal:350,prot:7,gluc:78,lip:1}}],congelateur:[],epices:[]};
  S.dayMeals={};S.displayDate=J;
  S.dayMeals[J]=[{rid:'x_soir',name:'Poulet riz',slot:'dinner',macros:{kcal:700,prot:55,gluc:70,lip:10},
    ings:lignes||[{id:'poulet',n:'Blanc de poulet',name:'Blanc de poulet',qty:200,unit:'g'},{id:'yaourt',n:'Yaourt nature',name:'Yaourt nature',qty:1,unit:'pcs'}]}];
};
const q=id=>{let r;Object.values(S.inv).forEach(a=>a.forEach(i=>{if(i.id===id)r=i.qty;}));return r;};
const copie=()=>{X("copyMealTo(S.today,0,'"+J1+"')");return S.dayMeals[J1][0];};
const modifier=(f)=>{X("openEditMeal('"+J1+"',0)");f();X("_emMoment='lunch';saveEditMeal()");};
const ligne=(nom)=>X('_emRows').findIndex(r=>r.name===nom);

console.log('\n=== LXXXIX. Jamais rendre au stock ce qui n\'a pas ete pris ===');
t('*** cas de Liam : plus de yaourt, copie pour demain, yaourt retire de la copie : il ne revient pas ***',()=>{
  prepa(0);const c=copie();eq(q('yaourt'),0,'apres la copie');eq(JSON.stringify(c.manque),'[{"id":"yaourt","q":1}]','manque note');
  modifier(()=>X('emRemoveIng('+ligne('Yaourt nature')+')'));
  eq(q('yaourt'),0,'yaourt fantome');eq(S.dayMeals[J1][0].manque,undefined,'manque solde');eq(q('poulet'),800,'poulet de la copie toujours retire');
});
t('stock suffisant : la copie retire, le retrait rend (inchange)',()=>{
  prepa(3);copie();eq(q('yaourt'),2);eq(S.dayMeals[J1][0].manque,undefined,'rien ne manque');
  modifier(()=>X('emRemoveIng('+ligne('Yaourt nature')+')'));eq(q('yaourt'),3);
});
t('*** stock partiel : 2 demandes, 1 en stock ; supprimer la copie ne rend que le yaourt pris ***',()=>{
  prepa(1,[{id:'yaourt',n:'Yaourt nature',name:'Yaourt nature',qty:2,unit:'pcs'}]);
  const c=copie();eq(q('yaourt'),0);eq(JSON.stringify(c.manque),'[{"id":"yaourt","q":1}]');
  X("_mealStock(S.dayMeals['"+J1+"'][0],1)");eq(q('yaourt'),1,'un seul rendu');
});
t('reduire une ligne : le manque part d\'abord, puis le stock revient',()=>{
  prepa(1,[{id:'yaourt',n:'Yaourt nature',name:'Yaourt nature',qty:2,unit:'pcs'}]);copie();
  modifier(()=>{docEl('em-ing-'+ligne('Yaourt nature')).value='1';});eq(q('yaourt'),0,'2 -> 1 : le yaourt jamais pris');
  eq(S.dayMeals[J1][0].manque,undefined);
  modifier(()=>X('emRemoveIng(0)'));eq(q('yaourt'),1,'1 -> 0 : le yaourt pris revient');
});
t('*** augmenter au-dela du stock : seul ce qui reste est pris, le reste est note ***',()=>{
  prepa(1);copie();eq(q('yaourt'),0);
  S.inv.frigo[1].qty=1;   /* un yaourt rachete entre-temps */
  modifier(()=>{docEl('em-ing-'+ligne('Yaourt nature')).value='3';});eq(q('yaourt'),0,'2 de plus, 1 seul disponible');
  eq(JSON.stringify(S.dayMeals[J1][0].manque),'[{"id":"yaourt","q":1}]');
  X("_mealStock(S.dayMeals['"+J1+"'][0],1)");eq(q('yaourt'),2,'les deux pris reviennent, pas le troisieme');
});
t('une copie de copie ne garde pas le manque de l\'original',()=>{
  prepa(0);copie();S.inv.frigo[1].qty=5;
  X("copyMealTo('"+J1+"',0,'"+X("shiftDate(S.today,2)")+"')");
  eq(q('yaourt'),4,'pris sur le nouveau stock');eq(S.dayMeals[X("shiftDate(S.today,2)")][0].manque,undefined);
});
t('un repas d\'avant la correction (sans manque) : tout est rendu, comme avant',()=>{
  prepa(0);X("_mealStock(S.dayMeals[S.today][0],1)");eq(q('yaourt'),1);eq(q('poulet'),1200);
});
t('*** modifier un repas retrouve l\'article recree depuis (par son nom), comme la copie ***',()=>{
  prepa(3,[{id:'poulet_ancien',n:'Blanc de poulet',name:'Blanc de poulet',qty:200,unit:'g'}]);copie();eq(q('poulet'),800,'copie');
  modifier(()=>X('emRemoveIng(0)'));eq(q('poulet'),1000,'rendu au poulet recree');
});
t('stock illimite et article disparu : rien ne casse',()=>{
  prepa(null,[{id:'yaourt',n:'Yaourt nature',name:'Yaourt nature',qty:1,unit:'pcs'},{id:'truffe',n:'Truffe',name:'Truffe',qty:5,unit:'g'}]);
  const c=copie();eq(q('yaourt'),null);eq(JSON.stringify(c.manque),'[{"id":"truffe","q":5}]','article disparu : rien pris');
  X("_mealStock(S.dayMeals['"+J1+"'][0],1)");eq(q('yaourt'),null);
});
t('parts de plat maison : precision au millieme',()=>{
  prepa(3,[{id:'chili',n:'Chili maison',name:'Chili maison',qty:1,unit:'parts'}]);copie();eq(q('chili'),1.667);
  X("_mealStock(S.dayMeals['"+J1+"'][0],1)");eq(q('chili'),2.667);
});
t('*** cuisson pour 2 avec plus que le stock : chaque portion ne rend que sa part prise ***',()=>{
  prepa(3);S.inv.placards[0].qty=150;
  X("for(var i=RCP.length-1;i>=0;i--)if(RCP[i].id==='test_manque')RCP.splice(i,1)");
  X('RCP').push({id:'test_manque',name:'Riz poulet',slots:['lunch'],time:10,used:[{id:'riz',qty:100},{id:'poulet',qty:150}]});
  S.dayMeals={};X("openConfirmCook('test_manque',2,S.today,false)");
  X('_cc').ings.forEach((g,i)=>{docEl('cc-'+i).value=String(g.qty);});
  X('executeCook()');eq(q('riz'),0,'150 pris sur 200');
  const p1=S.dayMeals[J][0],p2=S.dayMeals[J1][0];
  eq(JSON.stringify(p2.manque),'[{"id":"riz","q":25}]','25 g manquent par portion');
  X("_mealStock(S.dayMeals['"+J1+"'][0],1)");eq(q('riz'),75,'portion du lendemain : 100 - 25');
  eq(JSON.stringify(p1.manque),'[{"id":"riz","q":25}]');
});
t('*** ajout depuis l\'inventaire avec plus que le stock : la suppression ne rend que ce qui a ete pris ***',()=>{
  prepa(1);S.dayMeals={};X("openAddMeal('text')");X("_addMealInvMode=true");
  X('_addMealInvSuggestions='+JSON.stringify([{id:'yaourt',name:'Yaourt nature',qty:2,unit:'pcs',src:'pick'}]));
  docEl('inv-cb-0').checked=true;docEl('inv-qty-0').value='2';
  docEl('addmeal-name').value='Yaourts';docEl('addmeal-kcal').value='120';X("_amSlot='snack';_addMealDay=S.today");
  X('confirmAddMealFinal()');const m=(S.dayMeals[J]||[])[0];if(!m)throw new Error('repas non ajoute');
  eq(q('yaourt'),0);eq(JSON.stringify(m.manque),'[{"id":"yaourt","q":1}]');
  X("_mealStock(S.dayMeals[S.today][0],1)");eq(q('yaourt'),1,'un seul rendu');
});

console.log('---- '+pass+' ok, '+fail+' KO');
