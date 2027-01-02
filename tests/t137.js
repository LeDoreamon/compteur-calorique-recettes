// Audit du 02/01/2027 (1) : calculs, stock et parcours que les sabotages des tests laissaient passer, et defauts corriges ce jour-la
const {sb,reg,docEl}=require('./sb.js');
const vm=require('vm');
let pass=0,fail=0;const tests=[];
function t(n,f){tests.push([n,f]);}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
function ok(c,m){if(!c)throw new Error(m);}
const X=c=>vm.runInContext(c,sb),S=sb.S;
const J=X('S.today'),D=n=>X('shiftDate(S.today,'+n+')');
const LS={};sb.localStorage={getItem:k=>(k in LS?LS[k]:null),setItem:(k,v)=>{LS[k]=String(v);},removeItem:k=>{delete LS[k];}};
const V=(id,v)=>{docEl(id).value=v;};
const inv=(o)=>{S.inv=Object.assign({frigo:[],congelateur:[],placards:[],epices:[]},o);};
const q=id=>{let r;Object.values(S.inv).forEach(a=>a.forEach(i=>{if(i.id===id)r=i.qty;}));return r;};
/* compte les enregistrements pendant f */
const enreg=f=>{sb.__n=0;X('__svs=saveState;saveState=function(){__n++;return Promise.resolve();}');try{f();return sb.__n;}finally{X('saveState=__svs');}};
const poulet=()=>({id:'poulet',name:'Blanc de poulet',qty:1000,unit:'g',mac100:{kcal:120,prot:23,gluc:0,lip:2}});
const yaourt=(n)=>({id:'yaourt',name:'Yaourt nature',qty:n,unit:'pcs',macPiece:{kcal:60,prot:5,gluc:6,lip:1},pieceG:125});

console.log('\n=== CXVI. Audit : calculs, stock, parcours ===');

/* ── envoi et relecture de l'etat ── */
t('*** aller-retour de l\'etat : favoris, « À ranger », corbeille, epices retirees, stock illimite ***',()=>{
  inv({placards:[{id:'sel',name:'Sel',qty:null,unit:'g'},{id:'riz',name:'Riz',qty:0,unit:'g'}]});
  S.favs=['r1'];S.waiting=[{id:'wt1',name:'Lait',rayon:'frais'}];S.deletedItems=[{item:{id:'x1',name:'Beurre',qty:1,unit:'g'},cat:'frigo',deletedAt:sb.Date.now()}];S.removedSpices=['cumin'];
  const e=JSON.parse(JSON.stringify(X('_etatPourEnvoi(3)')));
  eq(e.favs.join(),'r1');eq(e.waiting[0].name,'Lait');eq(e.deletedItems[0].item.name,'Beurre');eq(e.removedSpices.join(),'cumin');
  eq(e.inv.placards.find(i=>i.id==='sel').qty,-1,'illimite');eq(e.inv.placards.find(i=>i.id==='riz').qty,0,'zero');
  S.favs=[];S.waiting=[];S.deletedItems=[];S.removedSpices=[];inv({});
  sb.__e=e;X('_applyState(__e)');
  eq(S.favs.join(),'r1','favoris');eq(S.waiting[0].name,'Lait','a ranger');eq(S.removedSpices.join(),'cumin','epices');eq(S.deletedItems.length,1,'corbeille');
  eq(q('sel'),null,'illimite relu');
});
t('*** l\'empreinte voit un changement dans les courses, les favoris et les mensurations ***',()=>{
  S.shop={list:[],graveyard:[]};S.favs=[];S.mesures=[];const e=()=>JSON.stringify(X('_empreinteEtat()'));
  let a=e();S.shop.list.push({id:'c1',name:'Lait',rayon:'frais'});let b=e();ok(a!==b,'courses');
  S.favs.push('r9');a=e();ok(a!==b,'favoris');S.mesures.push({d:J,taille:80});b=e();ok(a!==b,'mensurations');S.shop.list=[];S.favs=[];S.mesures=[];
});

/* ── journee ── */
t('*** un repas garde ses macros enregistrees, meme si sa recette a change depuis ***',()=>{
  const r=X('RCP.find(r=>r.kcal>0&&r.used&&r.used.length)');S.dayMeals={};S.dayMeals[J]=[{rid:r.id,mult:1,name:'X',macros:{kcal:111,prot:22,gluc:3,lip:1},slot:'lunch'}];
  const m=X('getDayMacros(S.today)');eq(m.kcal,111);eq(m.prot,22);
});
t('macros incoherentes de l\'IA : on garde la plus haute des deux valeurs, jamais la plus basse',()=>{
  eq(X('_reconcileMacros({kcal:600,prot:10,gluc:10,lip:10})').kcal,600,'kcal annoncees');eq(X('_reconcileMacros({kcal:100,prot:40,gluc:40,lip:20})').kcal,500,'recalculees');
  eq(X('_reconcileMacros({kcal:0,prot:10,gluc:10,lip:10})').kcal,170,'absentes');
});
t('*** entre minuit et 4 h, la journee qui commence n\'est pas « finie » (avant : « journee tres basse » a 1 h) ***',()=>{
  const vh=sb.heureProfil;try{[0,1,3].forEach(h=>{sb.heureProfil=()=>h;eq(X('_phaseJournee(S.today)'),'debut',h+' h');});sb.heureProfil=()=>22;eq(X('_phaseJournee(S.today)'),'fin');}finally{sb.heureProfil=vh;}
});
t('*** moyennes : hier et avant, jamais aujourd\'hui ; proteines de la semaine sur les jours complets seulement ***',()=>{
  const cib=X('TARGETS.kcal');S.dayMeals={};
  [[0,cib*2,10],[-1,cib,150],[-2,cib,100]].forEach(([n,k,p])=>{S.dayMeals[D(n)]=[{rid:'x',name:'A',macros:{kcal:k,prot:p,gluc:0,lip:0},slot:'lunch'}];});
  const a=X('avgMacrosOverDays(7)');eq(a.days,2);eq(Math.round(a.kcal),cib);eq(a.prot,125);
  const s=X('_statsSemaine(shiftDate(S.today,-7))');eq(s.complets,2);eq(s.prot,125);
});
t('*** marge de la semaine : l\'activite y compte ***',()=>{
  const lundi=X('_lundiDe(shiftDate(S.today,-7))'),cib=X('TARGETS.kcal');S.dayMeals={};
  S.dayMeals[lundi]=[{rid:'x',name:'A',macros:{kcal:cib-100,prot:100,gluc:0,lip:0},slot:'lunch'}];
  sb.__setBurn({});const sans=X("_margeSemaine('"+lundi+"')").somme;
  const b={};b[lundi]={steps:0,activities:[{name:'Vélo',min:60,kcal:300}]};sb.__setBurn(b);
  const avec=X("_margeSemaine('"+lundi+"')").somme;sb.__setBurn({});eq(avec-sans,300);
});
t('poids du jour : la pesee de ce jour-la compte ; photo de progression : une pesee a 3 jours pres, sinon rien',()=>{
  S.weights=[{d:D(-30),w:95},{d:J,w:90}];eq(X('_poidsDuJour(S.today)'),90);eq(X('_poidsDuJour(shiftDate(S.today,-1))'),95);
  eq(X('_poidsAu(shiftDate(S.today,-28))'),95);eq(X('_poidsAu(shiftDate(S.today,-15))'),null);
});
t('tendance : en kilos par semaine, pas par jour',()=>{
  S.weights=[];for(let i=28;i>=0;i--)S.weights.push({d:D(-i),w:+(90+i*0.1).toFixed(2)});   /* -0,1 kg par jour */
  const p=X('weightTrendPerWeek()').perWeek;ok(Math.abs(p+0.7)<0.05,'obtenu '+p);S.weights=[];
});
t('*** date limite aujourd\'hui : encore bonne (« 0j »), expiree le lendemain ***',()=>{
  ok(/^0j/.test(X('getDlcStatus(getToday())').label),X('getDlcStatus(getToday())').label);eq(X('getDlcStatus(shiftDate(getToday(),-1))').label,'Expiré');
});

/* ── stock ── */
t('*** supprimer un repas rend aussi ses extras ; le dessert d\'un article en grammes rend un pot, pas 1 g ***',()=>{
  inv({frigo:[poulet(),{id:'fb',name:'Fromage blanc',qty:500,unit:'g',pieceG:100,mac100:{kcal:80,prot:8,gluc:4,lip:3},dessert:true}]});
  const d=X("allDesserts().find(x=>x.inv==='fb')")||null;
  const m={rid:'zz',name:'P',macros:{kcal:1,prot:1,gluc:1,lip:1},ings:[{id:'poulet',n:'Blanc de poulet',qty:200,unit:'g'}],extras:[{id:'poulet',name:'Blanc de poulet',qty:50,unit:'g'}]};
  if(d)m.dessert=d.id;sb.__m=m;X('_mealStock(__m,-1)');eq(q('poulet'),750);if(d)eq(q('fb'),500-100*(d.qty||1),'pot');
  X('_mealStock(__m,1)');eq(q('poulet'),1000);if(d)eq(q('fb'),500);
});
t('*** cuisson pour deux avec un extra : tout sort du stock, chaque portion n\'en compte que la moitie ***',()=>{
  S.dayMeals={};inv({frigo:[poulet()],placards:[{id:'riz',name:'Riz',qty:500,unit:'g',mac100:{kcal:350,prot:7,gluc:78,lip:1}}]});
  X("RCP.push({id:'t_cuis',name:'Poulet simple',slots:['lunch'],kcal:240,prot:46,gluc:0,lip:4,used:[{id:'poulet',qty:200,n:'Blanc de poulet'}],steps:['x']})");
  const v=sb.document.querySelectorAll;sb.document.querySelectorAll=s=>s.indexOf('#cc-extras')===0?[{id:'cc-exrow-9'}]:[];
  try{X("_cc={rid:'t_cuis',mult:2,day:S.today,ings:[{id:'poulet',n:'Blanc de poulet',qty:400}]};_ccMoment='lunch'");V('cc-0','400');V('cc-exsel-9','riz');V('cc-exqty-9','100');X('executeCook()');
  }finally{sb.document.querySelectorAll=v;X("RCP.splice(RCP.findIndex(r=>r.id==='t_cuis'),1)");}
  eq(q('poulet'),600);eq(q('riz'),400,'extra');eq(S.dayMeals[J][0].extras[0].qty,50);eq(S.dayMeals[D(1)][0].extras?S.dayMeals[D(1)][0].extras[0].qty:50,50);
});
t('plat maison cree : enregistre tout de suite',()=>{
  inv({frigo:[poulet()]});X("ouvrirPreparerPlat();_plat.nom='Chili';_plat.parts=2;_plat.ings=[{id:'poulet',name:'Blanc de poulet',qty:300}]");V('plat-nom','Chili');V('plat-dlc','');
  sb.__n=0;X('__svs=saveState;saveState=function(){__n++;return Promise.resolve();}');return X('creerPlat()').then(()=>{X('saveState=__svs');ok(sb.__n>=1,'pas enregistre');eq(q('poulet'),700);},e=>{X('saveState=__svs');throw e;});
});
t('*** dessert garde quand le repas est corrige : rendu une seule fois a la suppression ***',()=>{
  inv({frigo:[poulet(),Object.assign(yaourt(5),{dessert:true})]});const d=X("allDesserts().find(x=>x.inv==='yaourt')");ok(d,'yaourt absent des desserts');
  sb.__m={rid:'zz',name:'P',macros:{kcal:1,prot:1,gluc:1,lip:1},dessert:d.id,ings:[{id:'poulet',n:'Blanc de poulet',qty:200,unit:'g'}]};X('_mealStock(__m,-1)');eq(q('yaourt'),4);
  X('_figerPris(__m,true)');sb.__m.ings=[];eq(sb.__m.pris.map(x=>x.id).join(),'poulet');X('_mealStock(__m,1)');eq(q('yaourt'),5,'rendu une fois');eq(q('poulet'),1000);
});
t('deux lignes du meme article : la modification ne bouge le stock que de la difference totale',()=>{
  inv({frigo:[poulet()]});sb.__m={rid:'z'};
  X("_emApplyStockDelta([{id:'poulet',n:'Blanc de poulet',oq:100,unit:'g'},{id:'poulet',n:'Blanc de poulet',oq:50,unit:'g'}],[{id:'poulet',name:'Blanc de poulet',qty:200,unit:'g'}],__m)");eq(q('poulet'),950);
});
t('*** article supprime : recuperable 24 h, epice supprimee qui ne revient pas, restauration enregistree ***',()=>{
  inv({frigo:[poulet()],epices:[{id:'cumin',name:'Cumin',qty:null,unit:'g'}]});S.deletedItems=[];S.removedSpices=[];
  eq(enreg(()=>{X("deleteInvItem('epices','cumin');deleteInvItem('frigo','poulet')");}),2);eq(S.removedSpices.join(),'cumin');eq(q('poulet'),undefined);
  S.deletedItems[1].deletedAt=sb.Date.now()-20*36e5;S.deletedItems[0].deletedAt=sb.Date.now()-25*36e5;
  eq(X('getDeletedItems().length'),1,'20 h garde, 25 h oublie');eq(enreg(()=>X('restoreDeletedItem(0)')),1,'enregistre');eq(q('poulet'),1000);
});
t('*** fusion des doublons : 0,5 kg + 300 g = 800 g ; 2 + 3 pieces = 5 ; zero reste zero ***',()=>{
  inv({placards:[{id:'a',name:'Riz',qty:0.5,unit:'kg'},{id:'cx_1',name:'riz',qty:300,unit:'g'},{id:'e',name:'Lentilles',qty:0,unit:'pcs'},{id:'cx_3',name:'lentilles',qty:0,unit:'pcs'}],frigo:[yaourt(2),Object.assign(yaourt(3),{id:'cx_2',name:'yaourt nature'})]});
  X('mergeDuplicates()');const r=S.inv.placards.find(i=>i.id==='a');ok(Math.abs((r.unit==='kg'?r.qty*1000:r.qty)-800)<1,'riz '+r.qty+' '+r.unit);
  eq(q('yaourt'),5);eq(S.inv.frigo.length,1);eq(q('e'),0);
});
t('courses : un acheté deja coche n\'est pas range une deuxieme fois ; une suggestion decochee n\'est pas ajoutee',()=>{
  S.waiting=[];S.shop={list:[{id:'1',name:'Lait',rayon:'frais',checked:true},{id:'2',name:'Beurre',rayon:'frais',checked:true,achete:D(-3)}],graveyard:[]};
  X('validateCourses()');eq(S.waiting.map(w=>w.name).join(),'Lait');
  inv({frigo:[Object.assign(yaourt(0),{}),Object.assign(poulet(),{qty:0})]});S.shop.list=[];
  const s=X('shopSuggestions()');eq(s.length,2);docEl('sa-0').checked=false;docEl('sa-1').checked=true;X('applyShopSuggestions()');eq(S.shop.list.map(x=>x.name).join(),s[1].name);
});
t('anciens repas libres : nom, macros et fibres recopies dans le repas',()=>{
  S.customRecipes=[{id:'_free_1',name:'Buffet',kcal:900,prot:40,gluc:80,lip:40,fib:7}];S.dayMeals={};S.dayMeals[J]=[{rid:'_free_1'}];X('_migrerRepasLibres()');
  const m=S.dayMeals[J][0];eq(m.name,'Buffet');eq(m.macros.kcal,900);eq(m.macros.fib,7);eq(S.customRecipes.length,0);
});

/* ── ajout d'un repas ── */
const ouvrir=()=>{X("openAddMeal('text','lunch')");['name','kcal','prot','gluc','lip','fib'].forEach(k=>V('addmeal-'+k,''));};
t('*** les aliments estimes d\'un repas abandonne ne passent pas dans le suivant (defaut grave, 02/01/2027) ***',()=>{
  S.dayMeals={};inv({frigo:[poulet()]});ouvrir();sb.__setFree([{n:'Pizza',qty:400,unit:'g',m:{kcal:1000,prot:40,gluc:120,lip:36}}]);X('closeAddMeal()');
  ouvrir();eq(sb.__getFree().length,0,'a l\'ouverture');V('addmeal-name','Pomme');V('addmeal-kcal','80');X('confirmAddMealFinal()');
  const m=S.dayMeals[J][0];eq(m.macros.kcal,80);ok(!m.ings||!m.ings.length,'pizza rangee avec la pomme');
  sb.__setFree([{n:'Pizza',qty:400,unit:'g',m:{kcal:1000}}]);X("addScannedToMeal('Coca',{kcal:42,prot:0,gluc:10.6,lip:0},'330 ml')");eq(sb.__getFree().length,0,'produit scanne');X('closeAddMeal()');
});
t('*** repas vide refuse ; valeur negative ramenee a 0 ; virgule arrondie, pas coupee ***',()=>{
  S.dayMeals={};const dits=[];const va=sb._alerte;X('__va=_alerte');sb.__d=x=>{dits.push(x);return Promise.resolve();};X('_alerte=__d');
  try{ouvrir();X('confirmAddMealFinal()');eq((S.dayMeals[J]||[]).length,0);ok(/vide/.test(dits[0]),dits.join());
    V('addmeal-name','Soupe');V('addmeal-kcal','210,6');V('addmeal-prot','-5');X('confirmAddMealFinal()');const m=S.dayMeals[J][0].macros;eq(m.kcal,211);eq(m.prot,0);
    ouvrir();V('addmeal-name','Eau');X('confirmAddMealFinal()');eq(S.dayMeals[J].length,2,'un nom suffit');
  }finally{X('_alerte=__va');}
});
t('ligne estimee : ses fibres suivent la quantite',()=>{
  S.dayMeals={};ouvrir();sb.__setFree([{n:'Pain',qty:200,unit:'g',m:{kcal:250,prot:8,gluc:50,lip:1,fib:5},pu:{kcal:2.5,prot:0.08,gluc:0.5,lip:0.01,fib:0.05}}]);
  V('addmeal-name','Pain');V('addmeal-kcal','500');X('confirmAddMealFinal()');eq(S.dayMeals[J][0].ings[0].fib,10);
});
t('*** unite impossible a convertir : comptee, jamais retiree du stock, rien a rendre ensuite ***',()=>{
  S.dayMeals={};inv({frigo:[{id:'bloc',name:'Bloc de tofu',qty:3,unit:'pcs',mac100:{kcal:120,prot:12,gluc:2,lip:7}}]});ouvrir();X('setInvMode(true)');
  sb.__setSugg([{id:'bloc',name:'Bloc de tofu',qty:150,unit:'g'}]);docEl('inv-cb-0').checked=true;V('inv-qty-0','150');V('addmeal-name','Tofu');V('addmeal-kcal','180');X('confirmAddMealFinal()');
  eq(q('bloc'),3);sb.__m=S.dayMeals[J][0];X('_mealStock(__m,1)');eq(q('bloc'),3);
});
t('« Retirer du stock ? » : la coche suit le choix',()=>{
  X('setInvMode(true)');eq(docEl('inv-yes-btn').textContent,'Oui ✓');eq(docEl('inv-no-btn').textContent,'Non');X('setInvMode(false)');eq(docEl('inv-yes-btn').textContent,'Oui');eq(docEl('inv-no-btn').textContent,'Non ✓');
});
t('*** les lignes ajoutees a la main restent quand une ligne est recalculee : toujours la meme liste est redessinee ***',()=>{
  const s=require('fs').readFileSync('index.html','utf8');eq((s.match(/renderInvSuggestions\(\[\]\)/g)||[]).length,0);
});

/* ── activite et profil ── */
t('*** Dépense du jour : enregistrer envoie ; une journee avec une activite sans pas est gardee ***',()=>{
  X('__vf=_burnFile;__envoye=[];_burnFile=function(d){__envoye.push(d);return Promise.resolve();}');
  try{sb.__setBurn({});X("openBurnLog()");V('burn-date',J);V('burn-steps','');X("_burnActs.push({name:'Vélo',min:30,kcal:200})");X('saveBurnLog()');
    eq(X('__envoye.join()'),J);eq(X("JSON.stringify(_burnData[S.today].activities.map(a=>a.kcal))"),'[200]');
  }finally{X('_burnFile=__vf');sb.__setBurn({});}
});
t('*** fermer « Dépense du jour » avec une activite non enregistree demande d\'abord ; sans rien de neuf, ferme tout de suite ***',()=>{
  const dits=[];X('__vc=_confirmer');sb.__c=m=>{dits.push(m);return {then(f){f(false);}};};X('_confirmer=__c');
  try{V('burn-steps','');X('openBurnLog()');X('quitterBurnLog()');eq(dits.length,0,'rien de neuf');eq(docEl('burn-overlay').style.display,'none');
    X("openBurnLog();_burnActs.push({name:'Vélo',min:30,kcal:200});quitterBurnLog()");eq(dits.length,1);ok(/sans enregistrer/.test(dits[0]),dits[0]);eq(docEl('burn-overlay').style.display,'flex','reste ouverte');
    V('burn-date',D(-1));X('burnDateChanged()');eq(dits.length,2,'changer de jour');eq(docEl('burn-date').value,J,'le jour revient');X('closeBurnLog()');
  }finally{X('_confirmer=__vc');}
});
t('*** profil : une cible vide est refusee et montree, elle ne remplace plus les quatre en silence ***',()=>{
  const s=require('fs').readFileSync('index.html','utf8'),i=s.indexOf('if(!_ciblesValides(c)){');ok(i>0,'absent');const b=s.slice(i,i+700);
  ok(/pf-cibles-err/.test(b)&&/focus\(\)/.test(b)&&/return;/.test(b),b);eq(s.indexOf('_ciblesValides(c)?c:(calculerCibles(p)'),-1);
});
t('tutoriel : l\'exemple des courses ne montre pas le vrai stock',()=>{
  inv({frigo:[Object.assign(yaourt(0),{name:'Article secret'})]});const h=X('_tutoDemoCourses()');eq(h.indexOf('Article secret'),-1);eq(S.inv.frigo.length,1,'stock remis');
});
t('clavier : le menu + se ferme avec Échap, le mode cuisine aussi',()=>{
  const s=require('fs').readFileSync('index.html','utf8');ok(s.indexOf('#cuisine-plein,#menu-ajout')>0,'menu +');ok(s.indexOf('[aria-label^="Fermer"]')>0,'mode cuisine');
  ok(s.indexOf('e.stopImmediatePropagation();fermer(o.echap===undefined?!o.annuler:o.echap);return;')>0,'Échap dans une question fermait aussi la fenetre dessous');
});
t('*** ingredients surlignes en theme clair : 4,5:1 au moins sur leur propre teinte, sur les trois fonds ***',()=>{
  const s=require('fs').readFileSync('index.html','utf8'),jet=x=>{const i=s.indexOf(x),a=s.lastIndexOf('{',i),o={};s.slice(a,s.indexOf('}',a)).replace(/(--[\w-]+):\s*(#[0-9A-Fa-f]{6})/g,(_,k,v)=>{o[k]=v;});return o;};
  const sombre=jet('--blue: #7cc4e4'),clair=Object.assign({},sombre,jet('--accent2: #9a2a45')),rvb=h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16));
  const mix=(a,b,p)=>rvb(a).map((x,i)=>x*p+rvb(b)[i]*(1-p)),hex=v=>'#'+v.map(x=>Math.round(x).toString(16).padStart(2,'0')).join(''),lum=h=>{const v=rvb(h).map(x=>{x/=255;return x<=0.03928?x/12.92:Math.pow((x+0.055)/1.055,2.4);});return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2];};
  const ct=(a,b)=>{const l=[lum(a),lum(b)].sort((x,y)=>y-x);return (l[0]+0.05)/(l[1]+0.05);};
  [['frigo','--blue'],['congelateur','--congel'],['placards','--gold'],['epices','--green']].forEach(([n,j])=>{
    const m=s.match(new RegExp(':root\\[data-theme="clair"\\] \\.ing-hl\\.ing-'+n+' \\{ color: color-mix\\(in srgb, var\\('+j+'\\) (\\d+)%'));ok(m,n);
    ['--bg','--bg2','--bg3'].forEach(b=>{const f=hex(mix(clair[j],clair[b],0.2)),c=ct(hex(mix(clair[j],clair['--text'],m[1]/100)),f),d=ct(sombre[j],hex(mix(sombre[j],sombre[b],0.2)));ok(c>=4.5,n+' clair '+b+' '+c.toFixed(2));ok(d>=4.5,n+' sombre '+b+' '+d.toFixed(2));});});
});
t('sans cle Groq mais avec une cle Gemini : aucun « Sans clé d\'IA »',()=>{
  delete LS.anthropic_key;LS.gemini_key='AIzaSyDummyDummyDummyDummyDummyDummy123';ok(X('!!_iaPrevue(false)'),'gemini');
  eq(/Configurer/.test(X('_btnReglages()')),false);delete LS.gemini_key;
});

(async()=>{for(const [n,f] of tests){try{await f();console.log('  ok  '+n);pass++;}catch(e){console.log('  KO  '+n+' : '+e.message);fail++;}}
console.log('\n---- '+pass+' ok, '+fail+' KO ----');})();
