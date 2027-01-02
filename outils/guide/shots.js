// Captures du guide d'utilisation : compte fictif « Alex », iPhone 390 x 844, Firebase simule,
// horloge fixee a 19 h (23 h pour Kakin endormi) et donnees du compte decalees a aujourd'hui
const {chromium}=require('playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const [ROOT,DEMO,OUTDIR,FILTRE]=process.argv.slice(2);
fs.mkdirSync(OUTDIR,{recursive:true});
const brut=fs.readFileSync(DEMO,'utf8'),auj=process.env.GUIDE_JOUR||new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(new Date());   /* GUIDE_JOUR=AAAA-MM-JJ : jour montre dans les captures */
const der=Object.keys(JSON.parse(brut).state.dayMeals).sort().pop(),ecart=Math.round((Date.parse(auj)-Date.parse(der))/864e5);
const dm=JSON.parse(brut.replace(/\b(202\d-\d\d-\d\d)\b/g,d=>{const x=new Date(d+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+ecart);return x.toISOString().slice(0,10);}));const STATE=dm.state,BURN=dm.burn;
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';
  fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'});r.end(b);});}).listen(8770);
const U='http://localhost:8770/index.html';
async function contexte(b,auth,heure,clair){
  const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'fr-FR',timezoneId:'Europe/Paris',colorScheme:clair?'light':'dark',serviceWorkers:'block'});
  if(auth)await ctx.addInitScript(()=>{try{localStorage.setItem('dz_auth',JSON.stringify({uid:'demo',rtok:'r',login:'alex'}));localStorage.setItem('anthropic_key','gsk_demo');localStorage.setItem('dz_nouveautes','9999');}catch(e){}});
  await ctx.addInitScript(([h,j])=>{const R=Date,n=new R(),v=new R(j+'T'+String(h).padStart(2,'0')+':12:00');const dec=v-n;window.Date=class extends R{constructor(...a){if(a.length)super(...a);else super(R.now()+dec);}static now(){return R.now()+dec;}};},[heure||19,auj]);
  await ctx.route('**/*',async(route)=>{const u=route.request().url(),m=route.request().method();
    if(u.startsWith('http://localhost:8770/'))return route.continue();
    if(u.includes('securetoken'))return route.fulfill({json:{id_token:'t',refresh_token:'r',expires_in:'3600'}});
    if(u.includes('firebasedatabase.app')){if(m!=='GET')return route.fulfill({json:null});
      if(/users\/demo\/state\.json/.test(u))return route.fulfill({json:STATE});
      if(/users\/demo\/state\/rev\.json/.test(u))return route.fulfill({json:STATE.rev||0});   /* sinon l'appli croit le compte supprime */
      if(/users\/demo\/burn\.json/.test(u))return route.fulfill({json:BURN});
      if(/users\/demo\/cles\.json/.test(u))return route.fulfill({json:{groq:'gsk_demo',maj:'2026-11-01T00:00:00Z'}});
      return route.fulfill({json:null});}
    return route.abort();});
  return ctx;
}
(async()=>{
  const b=await chromium.launch({args:['--lang=fr-FR']});const logs=[];
  const prendre=async(page,nom,code,opts)=>{
    if(FILTRE&&!new RegExp(FILTRE).test(nom))return;
    try{
      if(code)await page.evaluate(code);
      await page.waitForTimeout((opts&&opts.attente)||500);
      /* capture seulement : champs date au format francais, comme sur iPhone (Chromium sans interface reste en mm/dd/yyyy) */
      await page.waitForTimeout(300);
      await page.evaluate(()=>{document.querySelectorAll('input[type=date]').forEach(function(e){if(!e.offsetParent)return;var v=e.value||'';e.dataset.capOrig=v;e.type='text';e.value=v?v.slice(8,10)+'/'+v.slice(5,7)+'/'+v.slice(0,4):'';if(!v)e.placeholder='jj/mm/aaaa';});});
      await page.screenshot({path:path.join(OUTDIR,nom+'.png')});
      await page.evaluate(()=>{document.querySelectorAll('input[data-cap-orig]').forEach(function(e){var v=e.dataset.capOrig;e.type='date';e.value=v;delete e.dataset.capOrig;});});
      console.log('ok',nom);
    }catch(e){console.log('KO',nom,e.message.split('\n')[0]);}
  };
  /* quatre series en parallele : connexion, Jour et Recettes, Stock et Bilan, nuit et theme clair */
  const connexion=async()=>{const ctx=await contexte(b,false);const page=await ctx.newPage();page.on('pageerror',e=>logs.push('ERR '+e.message));
   await page.goto(U);await page.waitForTimeout(2500);
   await prendre(page,'01-accueil-connexion',null);
   await prendre(page,'02-connexion',`_authMode('connexion');var a=document.getElementById('au-login');if(a)a.value='alex@exemple.fr';var m=document.getElementById('au-mdp');if(m){m.value='motdepasse';m.focus();}`);
   await prendre(page,'03-inscription-compte',`_authMode('inscription');`);
   await prendre(page,'04-inscription-toi',`_ins.etape=1;_ins.p={prenom:'Alex',sexe:'H',naissance:'1995-04-12',taille:178,poids:88.4};renderAuth();window.scrollTo(0,0);`);
   await prendre(page,'05-inscription-cibles',`_ins.etape=4;_ins.p={prenom:'Alex',emoji:'🏃',sexe:'H',naissance:'1995-04-12',taille:178,poids:88.4,poidsVise:80,objectif:'perte',activite:'2',pas:8000,regime:'omnivore',allergies:[],equipement:[]};renderAuth();var ps=document.getElementById('profile-screen');if(ps)ps.scrollTop=0;`);
   await prendre(page,'06-inscription-ia',`_ins.etape=5;renderAuth();var ps=document.getElementById('profile-screen');if(ps)ps.scrollTop=0;`);
   await ctx.close();};
  /* ---- appli connectee ---- */
  const ouvrir=async(heure,clair)=>{const ctx=await contexte(b,true,heure,clair),page=await ctx.newPage();page.on('pageerror',e=>logs.push('ERR '+e.message));
    await page.goto(U);await page.waitForFunction(()=>typeof _loaded!=='undefined'&&_loaded&&!document.getElementById('chargement'),null,{timeout:20000});await page.waitForTimeout(1500);
    await page.evaluate(()=>{document.querySelectorAll('#dz-dlg .dz-dlg-ok').forEach(b=>b.click());});return page;};
  const haut=`window.scrollTo({top:0,behavior:'instant'});`;
  const vers=(sel,dec)=>`(function(){var e=document.querySelector('${sel}');if(e)window.scrollTo({top:e.getBoundingClientRect().top+window.scrollY-(${dec||110}),behavior:'instant'});})();`;
  const fermer=`try{closeAddMeal();}catch(e){}try{fermerMenuAjout();}catch(e){}try{closeConfirmCook();}catch(e){}try{closeSettings();}catch(e){}try{fermerEditionProfil();}catch(e){}try{hideCoachToast();}catch(e){}document.querySelectorAll('[id$="-overlay"]').forEach(function(o){o.style.display='none';});var d=document.getElementById('dz-dlg');if(d)d.remove();try{_fermerChargement(true);}catch(e){}try{if(window.__bk!==undefined){var __v=JSON.parse(window.__bk);if(__v)_burnData[S.today]=__v;else delete _burnData[S.today];delete window.__bk;}}catch(e){}`;
  const onglet=t=>`${fermer}S.mainTab='${t}';render();${haut}`;
  const jourEtRecettes=async()=>{const page=await ouvrir();
  /* Kakin a l'ouverture (14/12/2026) : ecran de chargement, puis l'attente agacee devant le four */
  await prendre(page,'07-chargement',`${fermer}_ouvrirChargement();`,{attente:1700});
  await prendre(page,'08-chargement-lent',`_chargementLent();`,{attente:1300});
  const feuille=(o,y)=>`(function(){var o=document.querySelector('${o}');if(o)o.scrollTop=${y};})();`;
  /* ---- Jour ---- */
  await prendre(page,'10-jour',onglet('accueil')+`S.displayDate=S.today;render();`,{attente:1600});
  await prendre(page,'11-jour-suite',vers('#acc-objectif',110),{attente:900});
  await prendre(page,'17-repas-cartes',vers('.repas-moments',150),{attente:900});
  await prendre(page,'17b-repas-glisse',`(function(){var g=document.querySelector('.k-glisse');g.style.scrollBehavior='auto';g.scrollLeft=200;})();`,{attente:600});
  await prendre(page,'19-point-coach',`${haut}ouvrirJournee();`,{attente:900});
  await prendre(page,'20-repas-jour-passe',`${fermer}S.displayDate=shiftDate(S.today,-1);render();${haut}`,{attente:1600});
  await prendre(page,'21b-modifier-repas',`openEditMeal(S.displayDate,0);`,{attente:800});
  await prendre(page,'21c-copier-repas',`closeEditMeal();ouvrirCopie(S.displayDate,0);`,{attente:800});
  /* ---- ajouter ---- */
  await prendre(page,'12-menu-ajout',`${fermer}S.displayDate=S.today;`+onglet('accueil')+`ouvrirMenuAjout();`,{attente:800});
  await prendre(page,'13-ajout-saisie',`var t=document.getElementById('ma-texte');t.value='2 œufs brouillés, une tranche de pain complet et un yaourt nature';_majMenuTexte();`,{attente:500});
  await prendre(page,'14-ajout-confirmation',`${fermer}openAddMeal('text');_scanBase=null;_iaAnalyse='groq';var _it=[{n:'Pâtes',q:90,u:'g',kcal:320,prot:11,gluc:65,lip:2,fib:3},{n:'Thon au naturel',q:100,u:'g',kcal:120,prot:26,gluc:0,lip:1,fib:0},{n:'Sauce tomate',q:100,u:'g',kcal:70,prot:2,gluc:9,lip:3,fib:2},{n:'Huile d’olive',q:10,u:'g',kcal:90,prot:0,gluc:0,lip:10,fib:0}];_addMealFreeItems=_it.map(function(x){var m={kcal:x.kcal,prot:x.prot,gluc:x.gluc,lip:x.lip,fib:x.fib};return {n:x.n,qty:x.q,baseQty:x.q,unit:x.u,m:m,pu:{kcal:m.kcal/x.q,prot:m.prot/x.q,gluc:m.gluc/x.q,lip:m.lip/x.q,fib:m.fib/x.q}};});_pendingMeal={name:'Pâtes au thon et sauce tomate',kcal:600,prot:39,gluc:74,lip:16,fib:5,items:_it};document.getElementById('addmeal-input').style.display='none';document.getElementById('addmeal-confirm').style.display='block';applyPendingMealToConfirm();recalcAddMealMacros();var _s=document.getElementById('inv-items-section');if(_s)_s.scrollIntoView({block:'center'});`);
  await prendre(page,'15-composer-inventaire',`${fermer}openAddMeal('text');invAddMeal();choisirOngletPick('frigo');var o=S.inv.frigo.find(function(i){return /^oeufs/i.test(i.name);}),j=S.inv.frigo.find(function(i){return /allumettes de jambon/i.test(i.name);});if(o)invPickQty(o.id,'2');if(j)invPickQty(j.id,'75');`);
  /* ---- Recettes ---- */
  await prendre(page,'21-recettes-liste',`${fermer}S.displayDate=S.today;S.mealTab='dinner';S.openRec=null;`+onglet('recipes'),{attente:900});
  await prendre(page,'22-recette-ouverte',`_ouvrirRecette('ai_demo_4');`,{attente:1200});
  await prendre(page,'23-recette-etapes',`document.getElementById('recette-plein').scrollTop=520;`,{attente:500});
  await prendre(page,'23b-mode-cuisine',`ouvrirModeCuisine('ai_demo_4');`,{attente:700});
  await prendre(page,'24-confirmation-cuisson',`try{fermerModeCuisine();}catch(e){}var _mc=document.getElementById('cuisine-plein');if(_mc)_mc.remove();${fermer}S.openRec=null;render();openConfirmCook('ai_demo_4',1,S.today,false);`,{attente:800});
  await prendre(page,'25-recette-perso',`${fermer}openCustRec('cust_demo_bowl');`,{attente:800});
  await page.context().close();};
  const stockEtBilan=async()=>{const page=await ouvrir();
  /* ---- Stock ---- */
  await prendre(page,'26-stock-haut',onglet('inventory')+`S.editMode=false;S.invDlcSort=false;S.invTab='frigo';render();${haut}`,{attente:900});
  await prendre(page,'27-stock-liste',vers('#tabpane .inv-onglets',20),{attente:700});
  await prendre(page,'28-stock-modifier',`${fermer}S.editMode=true;render();`+vers('#tabpane .inv-onglets',20),{attente:700});
  await prendre(page,'29-fiche-article',`${fermer}S.editMode=false;render();var it=S.inv.frigo.find(function(i){return /oeuf|œuf/i.test(i.name);})||S.inv.frigo[3];openItemDetail('frigo',it.id);`,{attente:800});
  await prendre(page,'29b-fiche-modifier',`_modeFiche(false);`,{attente:600});
  await prendre(page,'30-ajout-article',`${fermer}openAddItem();`,{attente:800});
  await prendre(page,'31-plat-maison',`${fermer}ouvrirPreparerPlat();`,{attente:800});
  await prendre(page,'32-tri-dlc',`${fermer}S.invDlcSort=true;render();${haut}`,{attente:800});
  await prendre(page,'34-courses',`${fermer}S.invDlcSort=false;`+onglet('courses'),{attente:900});
  /* ---- Bilan ---- */
  await prendre(page,'36-bilan-haut',onglet('weight'),{attente:2600});
  await prendre(page,'37-bilan-objectif',vers('.k-chemin',90),{attente:3200});
  await prendre(page,'39-bilan-poids-touche',vers('svg.graph-poids',330)+`(function(){var s=document.querySelector('svg.graph-poids');var r=s.getBoundingClientRect();toucheGraphPoids({clientX:r.left+r.width*0.62,type:'click'},s);})();`,{attente:300});
  await prendre(page,'40-bilan-calendrier',`_fermerGraphPoids&&_fermerGraphPoids();`+vers('[data-action="cal-mois"]',330));
  await prendre(page,'41-bilan-mesures',`window.scrollTo({top:document.body.scrollHeight,behavior:'instant'});`);
  await prendre(page,'38-pesee',`${fermer}${haut}ouvrirPesee();`,{attente:800});
  /* ---- activite, reglages ---- */
  await prendre(page,'42-activite',`${fermer}`+onglet('accueil')+`openBurnLog(S.today);`,{attente:800});
  await prendre(page,'43-programme',`${fermer}ouvrirProgramme();`,{attente:800});
  await prendre(page,'43b-activite-coach',`${fermer}try{fermerProgramme();}catch(e){}window.__bk=JSON.stringify(_burnData[S.today]||null);_burnData[S.today]={steps:0,activities:[{name:'Séance — Haut du corps',min:50,kcal:330}]};var _mr=Math.random;Math.random=function(){return 0;};showCoachToast(S.today,'activite');Math.random=_mr;`,{attente:2600});
  await prendre(page,'44-reglages',`_burnData[S.today]=JSON.parse(window.__bk);if(!_burnData[S.today])delete _burnData[S.today];_dernierCoach=null;${fermer}openSettings();`,{attente:800});
  await prendre(page,'46-reglages-fin',`(function(){var o=document.querySelector('#set-overlay > div');if(o)o.scrollTop=o.scrollHeight;})();`);
  await prendre(page,'48-profil-repartition',`${fermer}ouvrirEditionProfil();(function(){var e=document.getElementById('pf-rep-breakfast');if(e)e.scrollIntoView({block:'center'});})();`,{attente:800});
  /* la capture jointe a l'exemple est une vraie capture : la fenetre de pesee */
  if(!FILTRE||new RegExp(FILTRE).test('45-signaler')){await page.evaluate(`${fermer}`+onglet('accueil')+`ouvrirPesee();`);await page.waitForTimeout(700);
    const vue=(await page.screenshot({type:'jpeg',quality:70})).toString('base64');
    await prendre(page,'45-signaler',`${fermer}localStorage.setItem('dz_auth',JSON.stringify({uid:'demo',rtok:'r',login:'alex@exemple.fr'}));ouvrirSignal();_sig.captures=['${vue}'];_sig.texte='J’ai touché « Me peser », enregistré mon poids, et la fenêtre est restée ouverte.';_rendreSignal();`,{attente:900});}
  await prendre(page,'49-quoi-de-neuf',`${fermer}montrerNouveautes();`);
  await prendre(page,'50-tutoriel',`${fermer}document.querySelectorAll('#dz-dlg .dz-dlg-ok').forEach(b=>b.click());S.mainTab='accueil';render();${haut}lancerTuto();`,{attente:1400});
  await prendre(page,'51-tutoriel-2',`tutoSuivant();`,{attente:1200});
  await page.context().close();};
  const nuitEtClair=async()=>{const p2=await ouvrir(23),p3=await ouvrir(13,true),t=`S.mainTab='accueil';render();${haut}`;
   await prendre(p2,'60-kakin-nuit',t,{attente:6500});
   await prendre(p2,'61-kakin-reveille',`toucherKakin();`,{attente:1300});
   await prendre(p2,'61b-kakin-ferme',`toucherKakin();toucherKakin();`,{attente:3500});
   await prendre(p3,'62-theme-clair',t,{attente:1800});};
  await Promise.all([connexion(),jourEtRecettes(),stockEtBilan(),nuitEtClair()]);
  if(logs.length)console.log(logs.slice(0,8).join('\n'));
  await b.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});
