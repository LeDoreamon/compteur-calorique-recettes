// 02/01/2027 : le grand chiffre de Jour suit la marge en maintien et en prise (activite a compenser), et plusieurs
// versions mises de cote au lieu d'une seule place (users/<uid>/filets/<date>)
const {sb,docEl}=require('./sb.js');
const {monde,Appareil,attendre,repas}=require('./banc.js');
const vm=require('vm');
let pass=0,fail=0;const tests=[];
function t(n,f){tests.push([n,f]);}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
function ok(c,m){if(!c)throw new Error(m);}
sb.performance={now:()=>Date.now()};
const X=c=>vm.runInContext(c,sb),S=sb.S,J=X('S.today'),HIER=X('shiftDate(S.today,-1)');
const plat=h=>String(h).replace(/<[^>]*>/g,' ').replace(/[\u00a0\u202f]/g,' ').replace(/\s+/g,' ').trim();
/* une journee : objectif, kcal mangees au dejeuner, activite, cible */
function jour(obj,k,act,cible,d){
  X('TARGETS.kcal='+(cible||2200)+';TARGETS.prot=150;');S.profil=Object.assign({},S.profil,{objectif:obj,repartition:null});S.repartLiam=true;
  S.dayMeals={};S.dayMeals[d||J]=[{rid:'x',name:'Repas',mult:1,slot:'lunch',macros:{kcal:k,prot:50,gluc:50,lip:20}}];S.displayDate=d||J;S.mainTab='accueil';
  X('_burnData={};');if(act)X("_burnData['"+(d||J)+"']={steps:0,stepKcal:0,actKcal:"+act+",total:"+act+",activities:[{name:'Vélo',kcal:"+act+"}]}");
  eq(X("_depenseDuJour('"+(d||J)+"')"),act||0,'activite du decor');
}
const etal=()=>{X('Etal.monter=function(){};_mouvementReduit=function(){return true;};');
  const b=docEl('etal-reste'),n={b:{},span:{}};b.querySelector=q=>n[q];docEl('etal-hero');X('_monterEtal()');return n.b.textContent.replace(/[\u00a0\u202f]/g,' ')+' '+n.span.textContent+(b.className?' ['+b.className+']':'');};

console.log('\n=== CXIX. Jour : le grand chiffre et la marge disent la meme chose ===');
t('*** maintien : 100 au-dessus de la cible avec 500 d\'activite = 400 kcal restantes, comme la marge ***',()=>{
  jour('maintien',2300,500);eq(etal(),'400 kcal restantes');eq(X('_margeJour(S.today).marge'),400);ok(/Encore 400 kcal à manger/.test(plat(X('_htmlMarge(S.today)'))),'marge');
});
t('*** prise de masse : idem ***',()=>{jour('prise',2900,350,2800);eq(etal(),'250 kcal restantes');});
t('*** seche : rien ne change, l\'activite ne s\'ajoute pas au chiffre ***',()=>{
  jour('perte',2300,500);eq(etal(),'100 kcal au-dessus [trop]');eq(X('_margeJour(S.today).marge'),400);jour('perte',2000,500);eq(etal(),'200 kcal restantes');jour('perte',2201,0);eq(etal(),'1 kcal au-dessus [trop]');
});
t('maintien et prise : orange a partir du meme seuil que la marge (±10 %)',()=>{
  for(const o of['maintien','prise'])for(const[k,a]of[[2200,0],[2420,0],[2421,0],[2970,500],[2971,500]]){jour(o,k,a);const e=X('_margeJour(S.today)'),tr=!!(e&&/^trop/.test(e.etat));eq(X('_resteAffiche(S.today).trop'),tr,o+' '+k+' '+a);}
});
t('jour passe et demain : memes mots qu\'avant, avec la bonne cible',()=>{
  jour('maintien',2300,500,2200,HIER);eq(etal(),'400 kcal sous la cible');jour('perte',1800,500,2200,HIER);eq(etal(),'400 kcal sous la cible');
  jour('maintien',500,0,2200,X('shiftDate(S.today,1)'));eq(etal(),'1 700 kcal à prévoir');
});
t('*** les parts des quatre repas font la cible du jour (activite comprise hors seche), sur l\'etal et dans « Au menu » ***',()=>{
  for(const[o,c]of[['maintien',2700],['prise',2700],['perte',2200]]){jour(o,2300,500);const p=X('_kcalParMoment(S.today)');let s=0;for(const k in p)s+=p[k].partK;ok(Math.abs(s-c)<=2,o+' : '+s);
    const h=plat(X("_carteMoment(MOMENTS[1],S.today,[{kcal:2300,prot:50,html:''}])"));ok(h.indexOf('2 300 sur '+X('_nb('+p.lunch.partK+')').replace(/[\u00a0\u202f]/g,' ')+' kcal')>=0,o+' : '+h);}
});
t('*** barre collee : un seul chiffre hors seche, marge a part en seche ***',()=>{
  jour('maintien',2300,500);let h=plat(X('_htmlBarreReste()'));ok(/400 kcal restantes/.test(h)&&!/marge/.test(h),h);
  jour('perte',2300,500);h=plat(X('_htmlBarreReste()'));ok(/100 kcal au-dessus · marge 400/.test(h),h);
});
t('detail de la journee : cible + activite − mangees = le chiffre affiche',()=>{
  let c='';sb.__feuille=x=>{c=x;};X('__f0=_feuille;_feuille=function(a,b,c){__feuille(c);}');
  try{jour('maintien',2300,500);X('ouvrirJournee()');ok(/2 200 cible \+500 activité 2 300 mangées 400 restantes/.test(plat(c)),plat(c).slice(0,300));
    jour('perte',2300,500);X('ouvrirJournee()');ok(/2 300 mangées 100 au-dessus/.test(plat(c)),plat(c).slice(0,300));
    jour('perte',1900,0,2200,HIER);X('ouvrirJournee()');ok(/300 en dessous/.test(plat(c)),plat(c).slice(0,300));}finally{X('_feuille=__f0');}
});
t('« D\'ou viennent ces calories ? » : meme reste, et l\'activite est nommee',()=>{
  const b=docEl('macroinfo-body');jour('maintien',2300,500);X("ouvrirInfoMacro('kcal')");let h=plat(b.innerHTML);ok(/2300 \/ 2700 kcal Reste 400 kcal/.test(h)&&/cible de 2200 kcal/.test(h)&&/500 kcal d’activité à compenser/.test(h),h);
  jour('perte',2300,500);X("ouvrirInfoMacro('kcal')");h=plat(b.innerHTML);ok(/2300 \/ 2200 kcal Dépassement de 100/.test(h)&&!/à compenser/.test(h),h);
});
t('*** maintien : le coach dit la meme chose que la marge, et ne reproche pas les glucides manges pour compenser l\'activite ***',()=>{
  const c=(o,k,act,g,p)=>{jour(o,k,act,2200,HIER);S.dayMeals[HIER][0].macros.gluc=g;S.dayMeals[HIER][0].macros.prot=p;const a=X("coachAdvice('"+HIER+"')");return a.titre+' # '+a.corps+' # '+a.humeur;};
  const G=()=>X('TARGETS.gluc'),P=()=>X('TARGETS.prot');
  let a=c('maintien',2300,500,G()*1.1,P());ok(/un peu courte/.test(a)&&/soit 400 sous ta cible \(activité comprise\)\. Protéines validées/.test(a)&&/gargouille/.test(a),a);
  a=c('maintien',1500,500,G()*0.5,20);ok(/bien trop courte/.test(a)&&/Il manquait \d+ g de protéines/.test(a)&&/assis_bas/.test(a),a);
  a=c('maintien',2700,500,G()*1.2,P());ok(!/glucides/.test(a)&&/bouclée, beau travail/.test(a),a);a=c('maintien',2700,500,G()*1.5,P());ok(/glucides/.test(a),a);a=c('maintien',2200,0,G()*1.2,P());ok(/glucides/.test(a),'sans activite, le repere reste '+a);
  a=c('perte',2200,500,G()*1.2,P());ok(/glucides/.test(a),'seche inchangee : '+a);
});
t('Bilan : en maintien, une journee pile avec son activite est verte dans le graphique des calories, comme le calendrier',()=>{
  jour('maintien',2700,500,2200,HIER);eq(X("_kcalColor(2700,'"+HIER+"')"),'var(--green)');eq(X("_etatJour('"+HIER+"').etat"),'cible');jour('perte',2700,500,2200,HIER);eq(X("_kcalColor(2700,'"+HIER+"')"),'var(--orange)');
  ok(/fill="var\(--green\)"/.test((jour('maintien',2700,500,2200,HIER),X("_mtChart([{d:'"+HIER+"',kcal:2700}],'kcal',2200,'',_kcalColor)"))),'graphique');
});

console.log('\n=== CXXI. « À ranger » : de A à Z, ou par rangement ===');
const LS={};sb.localStorage={getItem:k=>(k in LS?LS[k]:null),setItem:(k,v)=>{LS[k]=String(v);},removeItem:k=>{delete LS[k];}};
const art=(id,name,qty)=>({id,name,qty,unit:'g'}),aRanger=()=>plat(X('_htmlARanger()').replace(/<button class="k-pt"[^>]*>Ranger<\/button>/g,''));
const courses=()=>{S.inv={frigo:[art('a','Crème fraîche légère',0),art('g','Gnocchi',0)],congelateur:[art('p','Petits pois',200)],placards:[art('r','Riz',0)],epices:[]};S.deletedItems=[{item:art('b','Bananes',0),cat:'placards',deletedAt:1}];
  S.waiting=[['w1','Riz'],['w2','Pop-corn'],['w3','gnocchis'],['w4','Épinards'],['w5','Crème fraîche légère'],['w6','Petits pois'],['w7','Bananes'],['w8','avocats']].map(x=>({id:x[0],name:x[1],rayon:'x'}));};
t('*** de A a Z par defaut, sans tenir compte des majuscules ni des accents ***',()=>{
  courses();eq(aRanger(),'À ranger A à Z Par rangement avocats Bananes Crème fraîche légère Épinards gnocchis Petits pois Pop-corn Riz');eq(S.waiting[0].name,'Riz','la liste enregistree ne bouge pas');
});
t('*** par rangement : frigo, congelateur, placards (meme epuise ou supprime), et en bas ce qui n\'a jamais ete range ***',()=>{
  courses();sb.__r=0;X('__rr=render;render=function(){__r++;}');try{X("choisirTriRanger('lieu')");eq(sb.__r,1);}finally{X('render=__rr');}
  eq(aRanger(),'À ranger A à Z Par rangement Frigo Crème fraîche légère gnocchis Congélateur Petits pois Placards Bananes Riz Jamais rangé avocats Épinards Pop-corn');eq(LS.dz_ranger_tri,'lieu','retenu');ok(/data-val="lieu" class="rtri on" aria-pressed="true"/.test(X('_htmlARanger()')),'bouton');
  S.waiting=[{id:'w',name:'Nom change',invId:'p'}];eq(X('_lieuDe(S.waiting[0])'),'congelateur','par identifiant');S.inv.frigo.push(Object.assign(art('pl','Lasagnes',1),{plat:{parts:1}}));eq(X("_lieuDe({name:'Lasagnes'})"),'','un plat maison ne compte pas');eq(X("_lieuDe({name:''})"),'','sans nom');
  delete LS.dz_ranger_tri;
});
t('un seul article : pas de tri propose ; liste vide : rien',()=>{courses();S.waiting=S.waiting.slice(0,1);eq(aRanger(),'À ranger Riz');S.waiting=[];eq(X('_htmlARanger()'),'');});

console.log('\n=== CXXII. Bilan : une pesee isolee ne decide de rien ===');
/* 30 jours notes a 2 300 kcal, perte de 0,6 kg par semaine, puis une pesee seule apres 7 jours */
const bilan=(pes)=>{jour('perte',2000,0,2310);S.weightGoal=85;for(let i=1;i<=45;i++)S.dayMeals[X('shiftDate(S.today,-'+i+')')]=[{rid:'x',name:'J',mult:1,slot:'lunch',macros:{kcal:2300,prot:120,gluc:200,lip:80}}];
  S.weights=pes.map(p=>({d:X('shiftDate(S.today,'+p[0]+')'),w:p[1]}));};
const baisse=[];for(let j=-40;j<=-8;j+=2)baisse.push([j,Math.round((100-0.6*(j+40)/7)*100)/100]);
t('*** apres-fetes : une seule pesee, 2 kg plus haut, ne fait pas dire « ta perte stagne » ni proposer 300 kcal de moins ***',()=>{
  bilan(baisse);const avant=X('estimateTDEE()');bilan(baisse.concat([[-1,99.2]]));const e=X('estimateTDEE()');ok(Math.abs(e.tdee-avant.tdee)<=60,avant.tdee+' puis '+e.tdee);eq(e.isolee,X('shiftDate(S.today,-1)'));
  const h=plat(X('renderTDEEBlock(estimateTDEE())'));ok(/tiens le cap/.test(h)&&!/stagne|Passer la cible/.test(h)&&/est seule depuis 7 jours/.test(h),h);
  const g=plat(X('renderGoalBlock()'));ok(/À ton rythme \( ?−0,[56]\d kg\/sem/.test(g)&&/Tendance 99,2 kg/.test(g),g);
});
t('*** deux pesees qui le confirment : la hausse compte ***',()=>{
  bilan(baisse.concat([[-3,99.1],[-1,99.2]]));const e=X('estimateTDEE()');eq(e.isolee,'');ok(e.perWeek<0.15,e.perWeek);ok(/stagne|prends du poids|descend doucement/.test(plat(X('renderTDEEBlock(estimateTDEE())'))),'conseil');
});
t('une pesee par semaine, ou une isolee apres une longue pause : la derniere compte',()=>{
  bilan([-35,-28,-21,-14,-7,0].map((j,i)=>[j,100-i*0.5]));let e=X('estimateTDEE()');eq(e.isolee,'');ok(Math.abs(e.perWeek-0.5)<0.02,e.perWeek);
  bilan(baisse.filter(x=>x[0]<=-14).concat([[-1,96]]));eq(X('estimateTDEE().isolee'),'','pause de plus de 10 jours');
  bilan([[-20,100]]);eq(X('_wFin(S.weights)'),0);eq(X('_wFin([])'),-1);
});

console.log('\n=== CXX. Plusieurs versions mises de cote ===');
const D0='2027-05-05',lire=(s,...p)=>s.lire(['users','UA'].concat(p)),E=s=>lire(s,'state')||{};
const noms=o=>Object.values(o&&o.dayMeals&&o.dayMeals[D0]||{}).map(m=>m.name).join(','),ecran=a=>a.X('(S.dayMeals[S.today]||[]).map(m=>m.name).join()');
const pose=(a,n)=>a.X("S.dayMeals[S.today]=["+repas(n)+"];saveState()");
const tel=async(s,o)=>{const a=new Appareil(s,'tel','UA',o).demarrer();ok(await a.pret(),'pas chargee');await attendre(7);return a;};
const copies=s=>{const f=lire(s,'filets')||{};return Object.keys(f).sort().map(k=>f[k]);};
const cle=(j,h)=>'2027-05-0'+j+'T'+h+'-00-00-000Z-abc',copie=(at,n)=>({at,remplacePar:'import de sauvegarde',state:JSON.stringify({rev:1,_profile:'users/UA',inv:{},dayMeals:{[D0]:[JSON.parse(repas(n))]}})});
t('*** deux remplacements d\'affilee : les deux versions restent, la premiere n\'est plus perdue ***',async()=>{
  const s=monde(),a=await tel(s);pose(a,'UN');await attendre(3);eq(await a.X("_poserFilet('import de sauvegarde')"),true);pose(a,'DEUX');await attendre(3);eq(await a.X("_poserFilet('2027-05-01')"),true);await attendre(2);
  const c=copies(s);eq(c.map(f=>noms(JSON.parse(f.state))).join('|'),'UN|DEUX');eq(c[1].remplacePar,'2027-05-01');ok(/^2027-05-05T/.test(c[0].at),c[0].at);a.tuer();
});
t('*** au plus 6 : les plus anciennes partent, l\'ancienne place unique comprise, jamais celle qu\'on vient d\'ecrire ***',async()=>{
  const s=monde();s.ecrire(['users','UA','filet'],copie('2027-05-03T12:00:00.000Z','VIEILLE'));
  ['01','02','04','05'].forEach((h,i)=>s.ecrire(['users','UA','filets',cle(4,h)],copie('x','C'+i)));const a=await tel(s);
  eq(await a.X("_poserFilet('import de sauvegarde')"),true);await attendre(3);eq(copies(s).length,5);ok(lire(s,'filet'),'6 au total : l\'ancienne place reste');
  await a.X("_poserFilet('import de sauvegarde')");await attendre(3);eq(copies(s).length,6);ok(!lire(s,'filet'),'ancienne place : la plus vieille des 7');
  await a.X("_poserFilet('import de sauvegarde')");await attendre(3);eq(copies(s).length,6);ok(!lire(s,'filets',cle(4,'01')),'la plus ancienne');ok(lire(s,'filets',cle(4,'02')),'la suivante');
  /* horloge en retard : la copie neuve parait la plus vieille, elle reste quand meme */
  ['10','11','12','13','14','15'].forEach(h=>s.ecrire(['users','UA','filets',cle(9,h)],copie('x','F')));pose(a,'NEUVE');await attendre(3);await a.X("_poserFilet('import de sauvegarde')");await attendre(4);
  const c=copies(s);eq(c.length,6);ok(c.some(f=>noms(JSON.parse(f.state))==='NEUVE'),'copie neuve retiree');a.tuer();
});
t('ancienne place recente (autre appareil sur une vieille version) : gardee',async()=>{
  const s=monde();['01','02','03','04','05','06'].forEach((h,i)=>s.ecrire(['users','UA','filets',cle(4,h)],copie('x','C'+i)));s.ecrire(['users','UA','filet'],copie('2027-05-04T20:00:00.000Z','RECENTE'));const a=await tel(s);
  await a.X("_poserFilet('import de sauvegarde')");await attendre(4);ok(lire(s,'filet'),'retiree');eq(copies(s).length,5);a.tuer();
});
t('*** cloud qui refuse ou muet : false, et rien n\'est efface ***',async()=>{
  const s=monde();['01','02','03','04','05','06'].forEach((h,i)=>s.ecrire(['users','UA','filets',cle(4,h)],copie('x','C'+i)));const a=await tel(s);
  a.net.filtre=n=>/PUT filets/.test(n)?503:'';eq(await a.X("_poserFilet('x')"),false);a.net.filtre=n=>/PUT filets/.test(n)?'ko':'';eq(await a.X("_poserFilet('x')"),false);await attendre(3);eq(copies(s).length,6);
  a.net.filtre=null;eq(await a.X("_mettreDeCoteLocal('')"),false);eq(await a.X("_mettreDeCoteLocal('{}')"),false,'version vide');a.tuer();
});
t('*** « Revenir à cet état » : la version choisie, pas la derniere ; celle d\'avant est mise de cote a son tour ***',async()=>{
  const s=monde();s.ecrire(['users','UA','filets',cle(4,'08')],copie('2027-05-04T08:00:00.000Z','MATIN'));s.ecrire(['users','UA','filets',cle(4,'20')],copie('2027-05-04T20:00:00.000Z','SOIR'));
  const a=await tel(s,{reponse:true});pose(a,'ICI');await attendre(3);await a.X("annulerRestauration('/filets/"+cle(4,'08')+"')");await attendre(6);
  eq(ecran(a),'MATIN');eq(noms(E(s)),'MATIN','cloud');ok(a.conf.some(c=>/Revenir à la version mise de côté le 4 mai à \d\d:00/.test(c.m)),a.conf.map(c=>c.m).join());ok(copies(s).some(f=>noms(JSON.parse(f.state))==='ICI'),'version d\'avant perdue');eq(copies(s).length,3);
  /* copie impossible : on ne remplace rien */
  a.net.filtre=n=>/PUT filets/.test(n)?503:'';await a.X("annulerRestauration('/filets/"+cle(4,'20')+"')");await attendre(3);eq(ecran(a),'MATIN','remplace sans copie');a.net.filtre=null;
  const n=a.reqs.length;await a.X("annulerRestauration('/backups/../cles')");eq(a.reqs.length,n,'chemin inconnu');a.tuer();
});
t('une cle IA d\'un ancien etat ne part jamais dans une copie',async()=>{
  const s=monde(),a=await tel(s);eq(await a.X("_mettreDeCoteLocal(JSON.stringify({groqKey:'gsk_secret',geminiKey:'AQ.secret',note:'"+'n'.repeat(200)+"'}))"),true);const c=copies(s).pop();ok(!/secret|groqKey|geminiKey/.test(c.state)&&/nnn/.test(c.state),c.state.slice(0,80));a.tuer();
});
t('*** Réglages : toutes les versions sont proposees, meme sans sauvegarde du jour, ancienne place comprise ***',async()=>{
  const s=monde();s.ecrire(['users','UA','filets',cle(4,'08')],copie('x','A'));s.ecrire(['users','UA','filet'],Object.assign(copie('2027-05-03T12:00:00.000Z','B'),{remplacePar:'<img src=x>'}));const a=await tel(s);s.ecrire(['users','UA','backups'],null);
  a.X("document.getElementById('set-backups').innerHTML=''");await a.X('renderBackupList()');const h=a.reg['set-backups'].innerHTML;
  eq((h.match(/Revenir à cet état/g)||[]).length,2);ok(h.indexOf("annulerRestauration('/filets/"+cle(4,'08')+"')")>0&&h.indexOf("annulerRestauration('/filet')")>0,h);ok(/<b[^>]*>4 mai à \d\d:00<\/b>Avant l’import d’une sauvegarde/.test(h),h);ok(!/<img/.test(h),'non neutralise');ok(h.indexOf(cle(4,'08'))<h.indexOf("'/filet')"),'la plus recente d\'abord');ok(/Aucune sauvegarde/.test(h),'sauvegardes');a.tuer();
});
t('*** « Envoyer quand même » : la version du cloud est copiee avant ; copie refusee : rien n\'est ecrase ***',async()=>{
  const s=monde(),e=s.arbre.users.UA.state;e.dayMeals[D0]=[0,1,2,3,4,5].map(i=>JSON.parse(repas('CLOUD'+i)));const a=await tel(s);
  const gros=()=>{const x=s.arbre.users.UA.state;x.vol=500;};gros();a.reponse=false;a.net.filtre=n=>/PUT filets/.test(n)?503:'';pose(a,'ICI');await attendre(5);ok(a.conf.some(c=>/bien plus complètes/.test(c.m)),'question absente');ok(/CLOUD5/.test(noms(E(s))),'ecrase sans copie');eq(copies(s).length,0);eq(ecran(a),'ICI');
  ok(/Envoi remis à plus tard/.test(a.X('_libErreurSynchro(_lastSyncErr)')),'message : '+a.X('_lastSyncErr'));await attendre(70);const posee=()=>a.conf.filter(c=>/bien plus complètes/.test(c.m)).length;eq(posee(),1,'question reposee a chaque essai');ok(/CLOUD5/.test(noms(E(s))),'ecrase par un nouvel essai');
  a.net.filtre=null;a.X('saveState()');await attendre(6);eq(noms(E(s)),'ICI');ok(copies(s).some(f=>/CLOUD5/.test(noms(JSON.parse(f.state)))&&f.remplacePar==='écrasement volontaire'),'version du cloud non copiee');
  /* une autre fois : la question revient */
  eq(a.X('_envoiForce'),false);gros();pose(a,'ENCORE');await attendre(6);eq(posee(),2,'question suivante');a.tuer();
});
t('cette question : Échap recharge le cloud, il n\'envoie jamais',()=>{
  const src=require('fs').readFileSync('index.html','utf8');ok(src.indexOf("annuler:'Envoyer quand même',echap:true}")>0,'reponse a Échap');ok(src.indexOf('danger:!!o.danger,echap:o.echap});}')>0,'transmis');
});
(async()=>{for(const[n,f]of tests){try{await f();pass++;console.log('  ok  '+n);}catch(e){fail++;console.log('  KO  '+n+' : '+e.message);}}
console.log('---- '+pass+' ok, '+fail+' KO');process.exit(fail?1:0);})();
