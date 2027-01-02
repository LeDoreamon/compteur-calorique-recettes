// 02/01/2027 : le bilan du lundi juge comme la marge, Recettes s'ouvre sur le prochain repas, « Qu'as-tu utilisé ? » dit ce
// qu'il reste pour ce repas et pour la journee
const {sb,docEl}=require('./sb.js');
const vm=require('vm');
let pass=0,fail=0;
function t(n,f){try{f();console.log('  ok  '+n);pass++;}catch(e){console.log('  KO  '+n+' : '+e.message);fail++;}}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
function ok(c,m){if(!c)throw new Error(m);}
const X=c=>vm.runInContext(c,sb),S=sb.S,AUJ=X('S.today');
const plat=h=>String(h).replace(/<[^>]*>/g,' ').replace(/[\u00a0\u202f]/g,' ').replace(/\s+/g,' ').trim();
const J=n=>X('shiftDate(S.today,'+n+')');
const repas=(kcal,prot,slot)=>({rid:'x',name:'Repas',mult:1,slot:slot||'lunch',macros:{kcal,prot:prot===undefined?100:prot,gluc:100,lip:50}});
function decor(obj,cible,today){
  X('_loaded=true;_burnData={};');X('TARGETS={kcal:'+(cible||2300)+',prot:150,gluc:230,lip:70};');S.today=today||AUJ;S.displayDate=S.today;
  S.profil={prenom:'T',objectif:obj,repartition:null};S.dayMeals={};S.weights=[];S.mesures=[];S.bilanVu=null;S.repartLiam=true;
}
const bouge=(d,k)=>X("_burnData['"+d+"']={steps:0,stepKcal:0,actKcal:"+k+",total:"+k+",activities:[{name:'Vélo',kcal:"+k+"}]}");

console.log('\n=== CXXIII. Bilan du lundi : les memes jours que la marge ===');
const LUNDI='2026-08-31';
const semaine=(obj,cible,l)=>{decor(obj,cible,LUNDI);l.forEach((x,i)=>{if(!x)return;const d=J(i-7);S.dayMeals[d]=[repas(x[0])];if(x[1])bouge(d,x[1]);});return plat(X('renderBilanSemaine()'));};
t('*** la semaine de Liam du 21 au 27/12 : cinq jours dans la marge = « Semaine solide », plus « dents de scie » ***',()=>{
  const h=semaine('perte',2310,[[2019,0],[2207,0],[2590,970],[1552,450],null,null,[2233,120]]);
  ok(/Semaine solide 5 jours sur 5 dans ta marge : c’est exactement ce qui fait avancer\./.test(h),h);ok(/Jours dans ta marge 5 \/ 5/.test(h),'ligne '+h);ok(!/dents de scie|dans la cible/.test(h),h);
});
t('*** bilan et carte de la semaine comptent pareil, quel que soit l\'objectif ***',()=>{
  const l=[[1400,0],[2000,0],[2290,0],[2380,0],[2600,500],[3100,0],[2500,0]];
  for(const o of['perte','maintien','prise']){const h=semaine(o,2300,l),b=+(/ta (?:marge|cible) (\d) \/ 7/.exec(h)||[])[1];
    S.today=J(-1);const c=plat(X('renderMargeSemaine()'));const auj=c.match(/^(\d) jours? sur (\d)/);ok(auj,c.slice(0,80));
    S.today='2026-08-30';S.dayMeals['2026-08-30']=[repas(2500)];const sem=X("_joursTenus(_margeSemaine('2026-08-24'))");S.today=LUNDI;eq(b,X("_joursTenus(_margeSemaine('2026-08-24'))"),o);ok(sem<=b,o);
    eq(b,[0,1,2,3,4,5,6].filter(i=>/^(large|ok|juste|atteinte)$/.test(X("_margeJour('"+J(i-7)+"').etat"))).length,o+' : jour par jour');}
});
t('*** cinq jours bons mais un enorme ecart : pas « solide », et le texte dit pourquoi ***',()=>{
  let h=semaine('perte',2300,[[2200],[2200],[2200],[2200],[2200],[2200],[4500]].map(x=>[x[0],0]));ok(/Bonne base, à consolider 6 jours sur 7 dans ta marge, mais l’autre fait finir la semaine au-dessus\./.test(h),h);
  h=semaine('maintien',2300,[2300,2300,2300,2300,2300,1200,1200].map(k=>[k,0]));ok(/Bonne base, à consolider 5 jours sur 7 dans ta cible, mais les autres font finir la semaine un peu en dessous\./.test(h),h);
  h=semaine('perte',2300,[2300,2300,2300,2300,2300,2350,2350].map(k=>[k,0]));ok(/mais les autres font finir la semaine un peu au-dessus\./.test(h),h);
});
t('seuils : 3 sur 7 = bonne base, 2 sur 7 = dents de scie',()=>{
  const s=n=>semaine('perte',2300,[0,1,2,3,4,5,6].map(i=>[i<n?1700:2390,0]));
  ok(/Bonne base, à consolider 3 jours sur 7 dans ta marge\. Vise/.test(s(3)),s(3));ok(/Semaine en dents de scie 2 jours sur 7/.test(s(2)),s(2));ok(/Semaine solide 5 jours sur 7/.test(s(5)),s(5));ok(/Bonne base/.test(s(4)),s(4));
});
t('*** un ou deux jours saisis : aucun jugement ; trois ou quatre : juge, avec la reserve ***',()=>{
  let h=semaine('perte',2300,[[3500,0]]);ok(/Semaine peu notée Un seul jour saisi en entier sur 7 : trop peu pour juger la semaine\./.test(h)&&!/dents de scie/.test(h),h);
  h=semaine('perte',2300,[[3500,0],[2000,0]]);ok(/Semaine peu notée 2 jours saisis en entier/.test(h),h);
  h=semaine('perte',2300,[[2000,0],[2000,0],[2000,0]]);ok(/Semaine solide 3 jours sur 3 dans ta marge.*\(3 jours saisis en entier sur 7/.test(h),h);
  h=semaine('perte',2300,[2000,2000,2000,2000].map(k=>[k,0]));ok(/\(4 jours saisis en entier sur 7/.test(h),h);h=semaine('perte',2300,[2000,2000,2000,2000,2000].map(k=>[k,0]));ok(!/saisis en entier/.test(h),h);
});
t('une semaine tres basse ne passe pas pour une reussite',()=>{
  const h=semaine('perte',2300,[1160,1160,1160,1160,1160,1160,1250].map(k=>[k,0]));ok(/Semaine très basse En moyenne sous 1200 kcal par jour/.test(h),h);
});
t('*** sept jours reguliers un peu au-dessus ne sont pas « en dents de scie » : le titre dit le sens ***',()=>{
  const s=(o,k,a)=>semaine(o,2300,Array.from({length:7},()=>[k,a||0]));
  let h=s('perte',2390);ok(/Semaine un peu au-dessus de ta marge 0 jour sur 7 dans ta marge\. Choisis un repas de la journée à caler/.test(h),h);
  h=s('perte',2800);ok(/Semaine au-dessus de ta marge 0 jour/.test(h),h);
  h=s('maintien',2300,500);ok(/Semaine un peu en dessous de ta cible 0 jour sur 7 dans ta cible\. Choisis un repas de la journée à étoffer/.test(h),h);
  ok(/2300 kcal \(cible 2800, activité comprise\)/.test(h),'cible de la moyenne '+h);ok(/2390 kcal \(cible 2300\)/.test(s('perte',2390,700)),'seche : cible seule');
});
t('*** la semaine en cours : un ou deux jours ne font pas une « Excellente semaine » ***',()=>{
  const c=n=>{decor('perte',2300,LUNDI);S.today=J(n);for(let i=1;i<=n;i++)S.dayMeals[J(-i)]=[repas(1700)];return plat(X('renderMargeSemaine()'));};
  ok(/Pour l’instant, bien sous ta cible\. \(≈ 600 kcal/.test(c(1))&&!/Excellente/.test(c(1)),c(1));ok(/Pour l’instant, bien/.test(c(2)),c(2));ok(/Excellente semaine : ton déficit/.test(c(3)),c(3));
});
t('« Ta perte ralentit » n\'apparait que si la carte propose vraiment une cible',()=>{
  const f=(mange,cible)=>{decor('perte',cible,LUNDI);for(let i=1;i<=40;i++){S.dayMeals[J(-i)]=[repas(mange)];S.weights.push({d:J(-i),w:90});}S.weights.reverse();return [/Ta perte ralentit/.test(plat(X('renderBilanSemaine()'))),/appliquer-cible/.test(X('renderTDEEBlock(estimateTDEE())'))].join();};
  eq(f(2300,2300),'true,true');eq(f(2300,1700),'false,false');
});

console.log('\n=== CXXIV. Recettes : l\'onglet du prochain repas ===');
const H=X('heureProfil'),heure=h=>{sb.__h=h;X('heureProfil=function(){return __h;}');};
const va=v=>X("_onActionClick({target:{closest:function(){return {dataset:{action:'main-tab',val:'"+v+"'}};}}})");
const puce=v=>X("_onActionClick({target:{closest:function(){return {dataset:{action:'meal-tab',val:'"+v+"'}};}}})");
const neuf=()=>{decor('perte');X("_recMoment='';S.mealTab='breakfast';S.mainTab='accueil';S.openRec=null;");};
t('*** ouvert a 8 h, 12 h 30, 19 h 30 : petit-dej, dejeuner, diner ***',()=>{
  for(const[h,m]of[[8,'breakfast'],[12,'lunch'],[17,'dinner'],[19,'dinner']]){neuf();heure(h);va('recipes');eq(S.mealTab,m,h+' h');eq(S.mainTab,'recipes');}
});
t('*** un onglet choisi a la main reste quand on revient d\'un autre ecran ***',()=>{
  neuf();heure(12);va('recipes');puce('favs');va('inventory');va('recipes');eq(S.mealTab,'favs');puce('breakfast');va('weight');va('accueil');va('recipes');eq(S.mealTab,'breakfast');
});
t('*** le repas note, ou le lendemain : l\'onglet suit le nouveau prochain repas ***',()=>{
  neuf();heure(12);va('recipes');puce('favs');va('accueil');S.dayMeals[S.today]=[repas(600,40,'lunch')];va('recipes');eq(S.mealTab,'dinner');
  puce('favs');va('accueil');S.today=J(1);va('recipes');eq(S.mealTab,'lunch','lendemain');S.today=AUJ;
  neuf();heure(19);va('recipes');puce('favs');va('accueil');S.today=J(1);va('recipes');eq(S.mealTab,'dinner','meme repas, un autre jour');S.today=AUJ;
});
t('« Tout voir » d\'un autre moment n\'est pas ecrase au retour ; toucher Recettes depuis Recettes ne change rien',()=>{
  neuf();heure(12);X("voirRecettes('snack')");eq(S.mealTab,'snack');eq(S.mainTab,'recipes');va('accueil');va('recipes');eq(S.mealTab,'snack');
  neuf();va('recipes');puce('urgent');va('recipes');eq(S.mealTab,'urgent');
});
t('changement de compte : on repart du prochain repas',()=>{ok(/S\.mealTab='breakfast';_recMoment='';S\.mainTab='accueil'/.test(require('fs').readFileSync('index.html','utf8')),'remise a zero absente');});
sb.__H=H;X('heureProfil=__H');

console.log('\n=== CXXV. « Qu\'as-tu utilisé ? » : ce qu\'il reste ===');
const reste=()=>plat(docEl('invpick-reste').innerHTML);
function ouvrir(obj,slot,l){
  decor(obj);S.inv={frigo:[{id:'p1',name:'Poulet',qty:900,unit:'g',mac100:{kcal:120,prot:25,gluc:0,lip:2}}],congelateur:[],placards:[{id:'r1',name:'Riz',qty:900,unit:'g',mac100:{kcal:350,prot:7,gluc:78,lip:1}}],epices:[]};
  S.dayMeals[S.today]=l||[];X("openAddMeal('text','"+slot+"')");X('invAddMeal()');
}
t('*** avant de choisir, puis a chaque quantite : part du diner (30 %) et journee ***',()=>{
  ouvrir('perte','dinner',[repas(1200,60)]);eq(reste(),'Reste pour le dîner 690 kcal 45 g de protéines Reste pour la journée 1 100 kcal 90 g de protéines');
  X("invPickQty('p1','200')");eq(reste(),'Reste pour le dîner 450 kcal Protéines : c’est bon Reste pour la journée 860 kcal 40 g de protéines');
  X("invPickQty('p1','0')");ok(/^Reste pour le dîner 690 kcal/.test(reste()),reste());
});
t('ce qui est deja note au meme moment est deduit',()=>{ouvrir('perte','dinner',[repas(1200,60),repas(300,20,'dinner')]);ok(/^Reste pour le dîner 390 kcal 25 g de protéines Reste pour la journée 800 kcal 70 g/.test(reste()),reste());});
t('*** au-dessus : dit en cuivre, jamais en rouge ; jusqu\'a 5 % au-dessus de la part : « Complet » ***',()=>{
  ouvrir('perte','dinner',[repas(1200,60)]);X("invPickQty('r1','200')");ok(/^Reste pour le dîner Complet 31 g/.test(reste()),reste());   /* 700 pour 690 */
  X("invPickQty('r1','220')");ok(/^Au-dessus pour le dîner 80 kcal .*Reste pour la journée 330 kcal/.test(reste()),reste());ok(/class="haut"/.test(docEl('invpick-reste').innerHTML)&&!/--red/.test(docEl('invpick-reste').innerHTML),'couleur');
  X("invPickQty('r1','320')");ok(/Au-dessus pour la journée 20 kcal encore 68 g de protéines/.test(reste()),reste());
});
t('*** activite : comptee en maintien, pas en seche ; le reste du jour est le chiffre de l\'etal ***',()=>{
  for(const[o,k]of[['perte',1100],['maintien',1600],['prise',1600]]){ouvrir(o,'dinner',[repas(1200,60)]);bouge(S.today,500);X('renderInvPick()');ok(reste().indexOf('Reste pour la journée '+X('_nb('+k+')').replace(/[\u00a0\u202f]/g,' ')+' kcal')>0,o+' '+reste());eq(X('_resteAffiche(S.today).r'),k,o);}
});
t('*** lignes estimees hors inventaire et autre jour pris en compte ***',()=>{
  ouvrir('perte','dinner',[repas(1200,60)]);X("_addMealFreeItems=[{n:'Pain',qty:2,unit:'pc',pu:{kcal:100,prot:4,gluc:20,lip:1}},{n:'Sauce',m:{kcal:50,prot:0,gluc:5,lip:3}}];renderInvPick()");
  ok(/^Reste pour le dîner 440 kcal 37 g de protéines Reste pour la journée 850 kcal 82 g/.test(reste()),reste());
  X('_addMealFreeItems=[];_addMealBase={kcal:90,prot:5,gluc:0,lip:0};renderInvPick()');ok(/^Reste pour le dîner 600 kcal 40 g de protéines Reste pour la journée 1 010 kcal 85 g/.test(reste()),'produit scanne ou estimation sans detail : '+reste());X('_addMealBase={kcal:0,prot:0,gluc:0,lip:0}');
  X('_addMealFreeItems=[]');S.dayMeals[J(-1)]=[repas(2000,140)];X('_addMealDay=shiftDate(S.today,-1);renderInvPick()');ok(/Reste pour la journée 300 kcal 10 g/.test(reste()),reste());
});
t('part a 0 % pour ce moment : seule la journee est dite',()=>{
  ouvrir('perte','snack',[]);S.profil.repartition={breakfast:30,lunch:35,dinner:35,snack:0};X('renderInvPick()');eq(reste(),'Reste pour la journée 2 300 kcal 150 g de protéines');
});
t('*** les lignes « + Ajouter manuellement » deja saisies sont reprises dans le selecteur (elles disparaissaient) ***',()=>{
  ouvrir('perte','dinner',[]);X('closeInvPick()');const qa=sb.document.querySelectorAll;
  const el=(id,o)=>Object.assign(docEl(id),o);el('inv-cb-c1',{checked:true});el('inv-sel-c1',{value:'r1'});el('inv-qty-c1',{value:'100'});el('inv-cb-c2',{checked:false});el('inv-sel-c2',{value:'p1'});el('inv-qty-c2',{value:'50'});el('inv-cb-c3',{checked:true});el('inv-sel-c3',{value:'r1'});el('inv-qty-c3',{value:'20'});el('inv-cb-c4',{checked:true});el('inv-sel-c4',{value:'p1'});el('inv-qty-c4',{value:''});
  sb.document.querySelectorAll=q=>/inv-custom-items/.test(q)?['c1','c2','c3','c4'].map(i=>({id:'inv-row-'+i})):[];
  try{X('openInvPick()');eq(JSON.stringify(X('_invPick')),'{"r1":120}');}finally{sb.document.querySelectorAll=qa;}
});

t('*** quantite proposee par l\'IA en grammes pour un article a la piece : convertie (110 g d\'œufs = 2 œufs, pas 110) ***',()=>{
  ouvrir('perte','dinner',[]);X('closeInvPick()');S.inv.frigo.push({id:'o1',name:'Œufs',qty:6,unit:'pcs',pieceG:55,macPiece:{kcal:78,prot:6.5,gluc:0.6,lip:5.3}},{id:'z1',name:'Pizza',qty:2,unit:'pcs',macPiece:{kcal:900,prot:30,gluc:100,lip:30}});
  const f=l=>{X('_addMealInvSuggestions='+JSON.stringify(l)+';_addMealBase={kcal:0,prot:0,gluc:0,lip:0};');l.forEach((x,i)=>{Object.assign(docEl('inv-cb-'+i),{checked:true});Object.assign(docEl('inv-qty-'+i),{value:String(x.qty)});});X('openInvPick()');return JSON.stringify(X('_invPick'));};
  eq(f([{id:'o1',qty:110,unit:'g'},{id:'p1',qty:150,unit:'g'}]),'{"o1":2,"p1":150}');ok(/2 ingrédients 336 kcal/.test(plat(docEl('invpick-sum').innerHTML)),plat(docEl('invpick-sum').innerHTML));
  eq(f([{id:'o1',qty:100,unit:'g'}]),'{"o1":2}','arrondi a la demie');eq(f([{id:'z1',qty:300,unit:'g'}]),'{"z1":1}','poids de la piece inconnu');eq(f([{id:'o1',qty:3,unit:'pcs'}]),'{"o1":3}','deja en pieces');eq(f([{id:'p1',qty:0,unit:'g'}]),'{}','ligne a 0');
});

console.log('\n=== CXXVI. Le coach de la semaine dit la meme chose que la marge ===');
const coach=(o,k,a)=>{decor(o,2300);for(let i=1;i<=7;i++){S.dayMeals[J(-i)]=[repas(k,150)];if(a)bouge(J(-i),a);}return plat(X('renderCoachSummary()'));};
const tuile=()=>X("(function(){var a=avgMacrosOverDays(7);return _moyenneDansCible(a.kcal,_objectif(),a.act);})()");
t('*** seche : un depassement couvert par l\'activite n\'est plus « Resserre un peu » ***',()=>{
  let h=coach('perte',2700,600);ok(/moyenne de 2700 kcal : 400 au-dessus de ta cible, mais ton activité couvre \(≈ 600 kcal par jour\)\. Tu restes dans ta marge\./.test(h)&&!/Resserre/.test(h),h);eq(tuile(),true);eq(X('_joursTenus(_margeSemaine(shiftDate(_lundiDe(S.today),-7)))>0'),true);
  h=coach('perte',2700,400);ok(/mais ton activité couvre/.test(h),h);
  h=coach('perte',2700,300);ok(/couvre presque tout \(≈ 300 kcal par jour\)\. Protéines/.test(h),h);eq(tuile(),true,'5 % de tolerance, comme sans activite');
  h=coach('perte',2700,280);ok(/400 au-dessus de ta cible chaque jour, et ton activité n'en couvre que 280\. Resserre un peu\./.test(h),h);eq(tuile(),false);
  h=coach('perte',2700,0);ok(/400 au-dessus de ta cible chaque jour \(≈ 2800 kcal sur une semaine\)\. Resserre un peu\./.test(h),h);eq(tuile(),false);
  h=coach('perte',2000,600);ok(/300 sous ta cible\./.test(h),h);
});
t('*** maintien et prise : l\'activite est a compenser, comme chaque jour ***',()=>{
  let h=coach('maintien',2800,500);ok(/: dans ta cible \(activité comprise\)\./.test(h),h);eq(tuile(),true);h=coach('maintien',2300,500);ok(/500 sous ta cible \(activité comprise\)\. Pour un maintien/.test(h),h);eq(tuile(),false);
  h=coach('prise',2300,500);ok(/500 sous ta cible \(activité comprise\)\. Sur la semaine/.test(h),h);eq(tuile(),false);h=coach('prise',2800,500);ok(/Tu tiens ton surplus/.test(h),h);eq(tuile(),true);
  h=coach('maintien',3200,500);ok(/400 au-dessus de ta cible \(activité comprise\) chaque jour/.test(h),h);
});

t('*** moyenne sous le plancher : ni vert, ni « le déficit est là » ***',()=>{
  let h=coach('perte',1180,0);ok(/moyenne de 1180 kcal : très bas, sous 1200\. Si ce sont des oublis de saisie/.test(h)&&!/Le déficit est là/.test(h),h);eq(tuile(),false);
  h=coach('perte',1250,0);ok(/Le déficit est là/.test(h),h);eq(tuile(),true);
});

console.log('\n=== CXXVII. Le reste du repas ne depasse jamais celui de la journee ; Recettes laissee ouverte la nuit ===');
t('*** 2 000 kcal deja notees, diner vide : 300 pour le diner aussi (la part disait 690) ***',()=>{
  ouvrir('perte','dinner',[repas(2000,140)]);eq(reste(),'Reste pour le dîner 300 kcal 10 g de protéines Reste pour la journée 300 kcal 10 g de protéines');
});
t('*** journee deja depassee, repas vide : seule la journee est dite ***',()=>{
  ouvrir('perte','dinner',[repas(2600,100)]);eq(reste(),'Au-dessus pour la journée 300 kcal encore 50 g de protéines');
  ouvrir('perte','dinner',[repas(1000,100),repas(1500,100,'dinner')]);ok(/^Au-dessus pour le dîner 810 kcal .*Au-dessus pour la journée 200 kcal/.test(reste()),'le diner lui-meme depasse : les deux '+reste());
});
t('*** Recettes ouverte toute la nuit : le lendemain matin, « Petit-déj », pas « Dîner » ***',()=>{
  const nuit=ouverte=>{neuf();heure(19);va('recipes');eq(S.mealTab,'dinner');S.openRec=ouverte;heure(8);X("getToday=(function(o){return function(){return '"+J(1)+"';};})(getToday)");eq(X('_refreshToday()'),true);const r=S.mealTab;S.today=AUJ;S.displayDate=AUJ;S.openRec=null;return r;};
  const g=X('getToday');
  try{eq(nuit(null),'breakfast');sb.getToday=g;eq(nuit('x'),'dinner','recette ouverte : rien ne bouge');}finally{sb.getToday=g;}
});

console.log('\n---- '+pass+' ok, '+fail+' KO');process.exit(fail?1:0);
