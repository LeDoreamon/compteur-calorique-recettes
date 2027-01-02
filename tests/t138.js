// Audit du 02/01/2027 (2) : aucune saisie perdue. Deux appareils complets sur un faux Firebase (tests/banc.js) : appli fermee pendant
// l'envoi, revision illisible, reservation d'un autre appareil, activite et photos hors ligne, sauvegardes, archives
const {monde,Appareil,attendre,repas}=require('./banc.js');
let pass=0,fail=0;const tests=[];
function t(n,f){tests.push([n,f]);}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
function ok(c,m){if(!c)throw new Error(m);}
const J='2027-05-05',E=s=>s.lire(['users','UA','state'])||{};
const noms=o=>Object.values(o&&o.dayMeals&&o.dayMeals[J]||{}).map(m=>m.name).join(',');
const ecran=a=>a.X('(S.dayMeals[S.today]||[]).map(m=>m.name).join()');
const aj=(a,n)=>a.X("S.dayMeals[S.today]=(S.dayMeals[S.today]||[]).concat(["+repas(n)+"]);saveState()");
const tel=async(s,o)=>{const a=new Appareil(s,'tel','UA',o).demarrer();ok(await a.pret(),'pas chargee');await attendre(7);return a;};
const lire=(s,...p)=>s.lire(['users','UA'].concat(p));
/* derniere version mise de cote (users/<uid>/filets/<date>) */
const dernierFilet=s=>{const f=lire(s,'filets')||{},k=Object.keys(f).sort().pop();return f[k]||{state:'{}'};};
/* l'autre appareil ecrit : revision, contenu, date */
const pcEcrit=s=>{const e=s.arbre.users.UA.state;e.rev++;e.revOk=e.rev;e.savedAt='2027-05-05T11:30:00.000Z';e.dayMeals[J]={0:JSON.parse(repas('PC'))};};
const jusqua=async(f,sec)=>{for(let i=0;i<(sec||25)*4;i++){if(f())return true;await attendre(0.25);}return false;};

console.log('\n=== CXVII. Audit : aucune saisie perdue ===');
t('*** appli fermee avant meme le premier octet envoye : le repas est sur le telephone, il repart a la relance ***',async()=>{
  const s=monde(),a=await tel(s);a.net.lat=a.net.latMax=3;aj(a,'TEL');
  ok(/"TEL"/.test(a.ls['users/UA_st']),'pas garde tout de suite');ok(a.ls['users/UA_nonEnvoye'],'drapeau');a.tuer();
  const b=await tel(s,{ls:a.ls});eq(ecran(b),'TEL');ok(await jusqua(()=>noms(E(s))==='TEL'),'cloud : '+noms(E(s)));ok(b.toasts.some(x=>/Saisie récupérée/.test(x)),b.toasts.join());
  await attendre(3);eq(E(s).revOk,E(s).rev,'contenu arrive : revision confirmee');b.tuer();
});
t('*** envoi refuse : « pas envoye » reste marque, et un nouvel essai part tout seul ***',async()=>{
  const s=monde(),a=await tel(s);a.net.filtre=n=>/(PATCH|PUT) state$/.test(n)?'ko':'';aj(a,'TEL');await attendre(4);
  ok(a.X('_nonEnvoye')&&a.ls['users/UA_nonEnvoye'],'non marque');eq(noms(E(s)),'');a.net.filtre=null;ok(await jusqua(()=>noms(E(s))==='TEL',70),'jamais renvoye');a.tuer();
});
t('*** revision illisible (reseau) : rien n\'est ecrit a l\'aveugle par-dessus l\'autre appareil ***',async()=>{
  const s=monde(),a=await tel(s);pcEcrit(s);
  a.reponse=false;let k=0;a.net.filtre=n=>/GET state\/rev/.test(n)&&k++<1?'ko':'';aj(a,'TEL');await attendre(4);
  eq(noms(E(s)),'PC','ecrase');ok(a.X('_nonEnvoye'),'non marque');eq(ecran(a),'TEL','l\'ecran garde la saisie');a.tuer();
});
t('*** l\'autre appareil a reserve son numero mais son contenu n\'est pas encore la : on l\'attend, rien n\'est ecrase ***',async()=>{
  const s=monde(),a=await tel(s);const e=s.arbre.users.UA.state;e.rev++;   /* reservation sans contenu : rev > revOk */
  a.reponse=()=>false;aj(a,'TEL');await attendre(5);eq(noms(E(s)),'','trop tot');
  e.dayMeals[J]={0:JSON.parse(repas('PC'))};e.revOk=e.rev;e.savedAt='2027-05-05T11:30:00.000Z';await attendre(40);
  ok(/PC/.test(noms(E(s))),'contenu de l\'autre appareil perdu : '+noms(E(s)));a.tuer();
});
t('deux appareils en meme temps : les deux repas survivent (a l\'ecran, dans le cloud ou dans le filet)',async()=>{
  const s=monde(),a=await tel(s),b=new Appareil(s,'pc','UA').demarrer();await b.pret();await attendre(7);
  aj(a,'TEL');aj(b,'PC');await attendre(45);const tout=noms(E(s))+s.filets.map(f=>noms(JSON.parse(f.state))).join()+ecran(a)+ecran(b);ok(/TEL/.test(tout)&&/PC/.test(tout),tout);a.tuer();b.tuer();
});
t('*** « Recharger » : ce qui n\'etait qu\'ici est mis de cote avant ; filet refuse : rien n\'est remplace ***',async()=>{
  const s=monde(),a=await tel(s);a.net.coupe=true;aj(a,'TEL');await attendre(3);
  pcEcrit(s);
  a.net.coupe=false;a.net.filtre=n=>/PUT filets/.test(n)?503:'';await a.X('_reloadFromServer()');await attendre(2);eq(ecran(a),'TEL','remplace sans filet');eq(a.X('_syncStatus'),'conflict');
  a.net.filtre=null;await a.X('_reloadFromServer()');await attendre(2);eq(ecran(a),'PC');eq(noms(JSON.parse(dernierFilet(s).state)),'TEL');
  /* modification pas encore enregistree : mise de cote aussi */
  await attendre(4);s.filets.length=0;a.X("S.favs=['fav_ici']");await a.X('_reloadFromServer()');await attendre(2);ok(s.filets.length&&/fav_ici/.test(s.filets[0].state),'favori non enregistre perdu');a.tuer();
});
t('*** activite hors ligne : gardee sur le telephone, envoyee au retour, fusionnee avec celle de l\'autre appareil ***',async()=>{
  const s=monde();s.ecrire(['users','UA','burn',J],{steps:4000});let a=await tel(s);a.net.coupe=true;
  a.X("_burnData[S.today]={steps:4000,activities:[{name:'Vélo',min:30,kcal:200}]};_burnSave(S.today)");ok(/Vélo/.test(a.ls['users/UA_burn']||''),'pas gardee');a.tuer();
  s.ecrire(['users','UA','burn',J],{steps:9000});   /* l'autre appareil a note les pas */
  a=await tel(s,{ls:a.ls});ok(await jusqua(()=>/Vélo/.test(JSON.stringify(lire(s,'burn',J)||{}))),'jamais envoyee');const b=lire(s,'burn',J);eq(b.steps,9000,'pas de l\'autre appareil');eq(b.activities[0].kcal,200);a.tuer();
});
t('*** photo de recette ajoutee hors ligne : envoyee plus tard ; les photos du cloud sont lues en ligne aussi ***',async()=>{
  const IMG='data:image/jpeg;base64,AAAA';const s=monde();s.ecrire(['users','UA','photos','r1'],IMG);const a=await tel(s);ok(a.X("!!PHOTOS.r1"),'photo du cloud non lue');
  a.net.coupe=true;a.X("PHOTOS.r2='"+IMG+"';_photosAtt.r2=1;_photosGarder();_envoyerPhoto('r2')");await attendre(2);eq(lire(s,'photos','r2'),undefined);a.net.coupe=false;a.tuer();
  const b=await tel(s,{ls:a.ls});ok(await jusqua(()=>lire(s,'photos','r2')===IMG),'jamais envoyee');eq(lire(s,'photos','r1'),IMG);b.tuer();
});
t('*** compte supprime ailleurs : ce telephone demande avant de tout renvoyer ***',async()=>{
  const s=monde(),a=await tel(s);s.ecrire(['users','UA'],null);a.reponse=false;aj(a,'TEL');await attendre(4);ok(a.conf.some(c=>/ne sont plus en ligne/.test(c.m)),JSON.stringify(a.conf));eq(s.lire(['users','UA','state','inv']),undefined,'recree en silence');a.tuer();
});
t('*** stockage du telephone plein : l\'envoi continue ; plein et sans reseau, c\'est dit une seule fois ***',async()=>{
  const s=monde(),a=await tel(s);a.quota=Object.keys(a.ls).reduce((n,k)=>n+k.length+a.ls[k].length,0);aj(a,'TEL-'+'x'.repeat(400));ok(await jusqua(()=>/TEL/.test(noms(E(s)))),'pas envoye');eq(a.alertes.length,0,'rien a dire');
  a.net.coupe=true;aj(a,'SUITE-'+'y'.repeat(400));await attendre(4);aj(a,'FIN');await attendre(4);eq(a.alertes.filter(x=>/pas encore à l’abri/.test(x)).length,1,a.alertes.join());a.tuer();
});
t('*** sauvegarde quotidienne : une par jour, la plus ancienne part au-dela de 14, jamais la plus recente ***',async()=>{
  const s=monde();for(let i=1;i<=14;i++)s.ecrire(['users','UA','backups','2027-04-'+String(i+10)],{date:'x',state:'y'});const a=await tel(s);await attendre(6);
  const k=Object.keys(lire(s,'backups')).sort();eq(k.length,14);eq(k[0],'2027-04-12');eq(k[13],J);
  s.ecrire(['users','UA','backups',J,'state'],'BONNE');await a.X('S.lastBackup=null;autoBackup()');await attendre(2);eq(lire(s,'backups',J,'state'),'BONNE','refaite dans la journee');
  a.X("S.lastBackup='2027-05-04'");s.ecrire(['users','UA','backups',J],null);await a.X('autoBackup()');ok(lire(s,'backups',J,'state'),'le lendemain, une nouvelle');a.tuer();
});
t('*** restaurer une sauvegarde : l\'etat actuel est mis de cote, le resultat part au cloud ; import : activites comprises ***',async()=>{
  const s=monde(),a=await tel(s);aj(a,'AVANT');await attendre(4);const st=JSON.parse(a.X('JSON.stringify(_etatPourEnvoi(1))'));st.dayMeals[J]=[JSON.parse(repas('SAUVE'))];s.ecrire(['users','UA','backups','2027-05-01'],{date:'2027-05-01',state:JSON.stringify(st)});
  a.net.filtre=n=>/PUT filets/.test(n)?503:'';await a.X("restoreBackup('2027-05-01')");await attendre(3);eq(ecran(a),'AVANT','restauree sans filet');a.net.filtre=null;
  await a.X("restoreBackup('2027-05-01')");await attendre(6);eq(ecran(a),'SAUVE');eq(noms(E(s)),'SAUVE','pas envoye');eq(noms(JSON.parse(dernierFilet(s).state)),'AVANT','filet');
  a.sb.__A.f={state:st,burn:{'2027-05-02':{steps:12345}}};a.sb.__A.f=JSON.stringify(Object.assign({app:'dorayaki',format:2},a.sb.__A.f));a.X('_exportFile=function(n,m,c){__A.exp=c;}');
  a.X("_burnData={'2027-05-02':{steps:12345}}");await a.X('exportBackup()');const f=a.sb.__A.exp;a.X('_burnData={}');a.sb.__A.f=f;await a.X('_restaurerSauvegarde(_lireSauvegarde(__A.f))');await attendre(4);eq((lire(s,'burn','2027-05-02')||{}).steps,12345,'activite importee');a.tuer();
});
t('*** archives : lecture refusee = rien n\'est ecrase ; echec puis reseau = le mois se relit ; export incomplet = c\'est dit ***',async()=>{
  const s=monde();const e=s.arbre.users.UA.state;e.archives={'2026-12':{n:1,j:1}};s.ecrire(['users','UA','archive','2026-12'],{mois:'2026-12',n:1,jours:{'2026-12-05':[JSON.parse(repas('VIEUX'))]}});const a=await tel(s);
  a.net.filtre=n=>/GET archive/.test(n)?503:'';a.X("S.dayMeals['2026-12-06']=["+repas('NEUF')+"]");eq(await a.X("_archiverMois('2026-12')"),false);ok(a.X("!!S.dayMeals['2026-12-06']"),'retire sans etre archive');ok(/VIEUX/.test(JSON.stringify(lire(s,'archive','2026-12'))),'ecrase');
  await a.X("_archCharges={};_chargerArchive('2026-12')");eq(a.X("(_archJours['2026-12-05']||[]).length"),0);a.X('_exportFile=function(n,m,c){__A.exp=c;}');await a.X('exportBackup()');ok(a.alertes.some(x=>/Export incomplet/.test(x)),a.alertes.join());
  a.net.filtre=null;await a.X("_chargerArchive('2026-12')");eq(a.X("_archJours['2026-12-05'][0].name"),'VIEUX','relu');eq(await a.X("_archiverMois('2026-12')"),true);const d=JSON.stringify(lire(s,'archive','2026-12'));ok(/VIEUX/.test(d)&&/NEUF/.test(d),d);a.tuer();
});
t('jeton expire : renouvele avant l\'envoi ; cle d\'IA saisie hors ligne : envoyee au retour du reseau',async()=>{
  const s=monde(),a=await tel(s);a.X('_fbTokExp=Date.now()-1');Object.keys(s.jetons).forEach(k=>{s.jetons[k].exp=0;});aj(a,'TEL');ok(await jusqua(()=>noms(E(s))==='TEL'),'jeton jamais renouvele');
  a.net.coupe=true;a.X("localStorage.setItem('gemini_key','AIzaTEST');_ecrireCles()");await attendre(2);a.net.coupe=false;a.tuer();const b=await tel(s,{ls:a.ls});ok(await jusqua(()=>(lire(s,'cles')||{}).gemini==='AIzaTEST'),JSON.stringify(lire(s,'cles')));b.tuer();
});

(async()=>{const r=new Array(tests.length);let n=0;
  /* quatre scenarios a la fois : chacun a son serveur et ses appareils */
  await Promise.all([0,1,2,3].map(async()=>{while(n<tests.length){const i=n++,[nom,f]=tests[i];try{await f();r[i]='  ok  '+nom;pass++;}catch(e){r[i]='  KO  '+nom+' : '+(e&&e.message||e);fail++;}}}));
  r.forEach(x=>console.log(x));console.log('\n---- '+pass+' ok, '+fail+' KO ----');process.exit(0);})();
