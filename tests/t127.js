// Demarrage (13/12/2026, valide par Liam) : 15 s pour tout (jeton compris), ecran de chargement anime avec le petit
// dorayaki cuisinier en pixel art, annonce de lenteur a 7 s et « Ouvrir sans attendre »
const {sb,docEl}=require('./sb.js');
const vm=require('vm');
const fs=require('fs');
let pass=0,fail=0;const tests=[];
function t(n,f){tests.push([n,f]);}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
const X=c=>vm.runInContext(c,sb);
const src=fs.readFileSync('index.html','utf8');
const LS={};sb.localStorage={getItem:k=>(k in LS?LS[k]:null),setItem:(k,v)=>{LS[k]=String(v);},removeItem:k=>{delete LS[k];}};
X("ACTIVE_PROFILE='users/demo'");
const copie=()=>{LS['users/demo_st']=JSON.stringify({rev:4,savedAt:'2026-12-13T17:05:00.000Z',_profile:'users/demo',
  inv:{frigo:[{id:'a1',name:'Copie locale',qty:2,unit:'pcs'}]},dayMeals:{}});};
const sansCopie=()=>{delete LS['users/demo_st'];};

console.log('\n=== C. Demarrage : 15 s, ecran de chargement, ouvrir sans attendre ===');
t('*** un seul delai de 15 s pour le demarrage, annonce de lenteur a 7 s ***',()=>{
  eq(X('DELAI_DEMARRAGE'),15000);eq(X('CHARGEMENT_LENT'),7000);eq(X('CHARGEMENT_VISIBLE'),600);
  const i=src.indexOf('async function _chargerEtat('),corps=src.slice(i,src.indexOf('\n}\n',i));
  if(/setTimeout\([^)]*7000/.test(corps))throw new Error('ancien delai de 7 s encore present');
  if(corps.indexOf('_course(fbUrl(')<0)throw new Error('le jeton (fbUrl) n\'est pas dans le delai');
});
t('*** jeton bloque (reseau qui ne repond pas) : « Ouvrir sans attendre » ouvre la copie du telephone ***',async()=>{
  copie();const vrai=X('fbUrl');X('fbUrl=function(){return new Promise(function(){});}');
  try{
    const p=X('loadState()');
    if(!X('_demarrage'))throw new Error('chargement non suivi');
    X('ouvrirSansAttendre()');await p;
    eq(X("S.inv.frigo[0].name"),'Copie locale');eq(X('_syncStatus'),'offline');eq(X('_demarrage'),null);
    const lib=X('_libErreurSynchro(_lastSyncErr)');if(!/^Ouverte sans attendre le cloud/.test(lib))throw new Error(lib);
  }finally{sb.__fbUrlVrai=vrai;X('fbUrl=__fbUrlVrai');}
});
t('chargement normal : l\'etat du cloud est applique et le suivi s\'arrete',async()=>{
  sansCopie();
  const vf=sb.fetch;sb.fetch=async(u)=>({ok:true,json:async()=>(/state/.test(String(u))?{rev:7,savedAt:'2026-12-13T18:00:00Z',_profile:'users/demo',inv:{frigo:[{id:'c1',name:'Du cloud',qty:1,unit:'pcs'}]},dayMeals:{}}:{})});
  X('fbUrl=async function(p){return "https://x/"+p+".json";}');
  try{await X('loadState()');eq(X("S.inv.frigo[0].name"),'Du cloud');eq(X('_stateRev'),7);eq(X('_demarrage'),null);}
  finally{sb.fetch=vf;}
});
t('*** etapes cochees au fur et a mesure ***',()=>{
  const h=X('_htmlEtapesChargement(2)');
  if(!/class="fait"[^]*✓[^]*Connexion à ton compte/.test(h))throw new Error('etape 1 non cochee');
  if(!/class="encours"[^]*chg-points">Récupération de tes repas/.test(h))throw new Error('etape 2 non en cours');
  if(!/○[^]*Préparation de ta journée/.test(h))throw new Error('etape 3 non a venir');
});
t('*** a 7 s : le bouton annonce la date de la copie du telephone ; sans copie, pas de bouton ***',()=>{
  copie();X('_ouvrirChargement()');let el=X('_chg.el');
  if(el.innerHTML.indexOf('ouvrirSansAttendre()')<0)throw new Error('bouton absent');
  const d=new Date('2026-12-13T17:05:00.000Z'),p=n=>String(n).padStart(2,'0');
  if(el.innerHTML.indexOf('enregistrées le '+p(d.getDate())+'/'+p(d.getMonth()+1)+' à '+p(d.getHours())+'h05')<0)throw new Error(el.innerHTML);
  X('_chargementLent()');eq(X('_chg.lent'),true);X('_fermerChargement(true)');eq(X('_chg'),null);
  sansCopie();X('_ouvrirChargement()');el=X('_chg.el');
  if(el.innerHTML.indexOf('ouvrirSansAttendre()')>=0||el.innerHTML.indexOf('Aucune copie sur ce téléphone')<0)throw new Error('sans copie');
  X('_fermerChargement(true)');
});
t('l\'ecran de connexion passe devant un chargement en cours (session expiree)',()=>{
  X('_ouvrirChargement()');X("afficherEcranConnexion('accueil')");eq(X('_chg'),null);
});
t('*** le demarrage couvre le compte vide pendant l\'attente, puis se retire ***',()=>{
  const i=src.indexOf('function selectProfile(');const c=src.slice(i,i+1200);
  if(!/_ouvrirChargement\(\);[^]*loadState\(\)\.then\(\(\)=>\{_fermerChargement\(\);render\(\)/.test(c))throw new Error('ordre');
  if(!/#chargement\{position:fixed;inset:0;z-index:390;background:var\(--bg\)/.test(src))throw new Error('ecran non couvrant');
  if(!/\.chg-boite\{[^}]*animation:chgApparait \.35s ease-out \.6s both/.test(src))throw new Error('contenu visible des le debut');
});
const fauxCtx=()=>{const st={n:0,min:1e9};return {st,createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  putImageData(img){let n=0;for(let i=3;i<img.data.length;i+=4)if(img.data[i]>0)n++;st.n++;st.min=Math.min(st.min,n);}};};
t('*** pixel art : 5 scenes dessinees tout du long (144 x 88), sans erreur ***',()=>{
  const c=fauxCtx();
  for(let s=0;s<4;s++)for(let ts=0;ts<3;ts+=0.04)X('_pxScene')(c,s,ts,0);
  for(let ts=0;ts<9;ts+=0.04)X('_pxScene')(c,4,ts,7+ts);
  eq(X('PX_L')+'x'+X('PX_H'),'144x88');
  if(c.st.n<500)throw new Error('trop peu d\'images : '+c.st.n);
  if(c.st.min<1800)throw new Error('image presque vide : '+c.st.min+' pixels');
});
t('*** bras articules : jamais etires, chaque outil est a portee de main ***',()=>{
  X('_pxStats.brasMax=0;_pxStats.horsPortee=0');const c=fauxCtx();
  for(let s=0;s<4;s++)for(let ts=0;ts<3;ts+=0.02)X('_pxScene')(c,s,ts,0);
  for(let ts=0;ts<8;ts+=0.02)X('_pxScene')(c,4,ts,8);
  eq(X('_pxStats.horsPortee'),0,'bras tire au-dela de sa longueur :');
  if(X('_pxStats.brasMax')>X('BRAS_L1+BRAS_L2-0.5'))throw new Error('portee '+X('_pxStats.brasMax'));
});
t('*** devant le four, il est agace (sourcils, paupieres, bouche), jamais souriant ***',()=>{
  const c=fauxCtx();let colere=0;
  for(let ts=0;ts<8;ts+=0.1){X('_pxScene')(c,4,ts,8);const o=X('_pxDernierPerso');
    if(!o.paupieres)throw new Error('paupieres');if(['grogne','serre'].indexOf(o.bouche)<0)throw new Error('bouche '+o.bouche);
    if(o.colere)colere++;}
  if(colere<20)throw new Error('pas assez de colere : '+colere);
});
t('*** dorayaki, pas burger : l\'anko deborde des crepes et coule ; pas de pixel blanc dans les yeux ***',()=>{
  const L=X('_pxCalque()'),E=X('_pxCalque()'),W=X('PX_L'),cx=54,cy=59;
  X('_pxPerso')(L,E,0,{cx,cy,mg:[31,75],md:[77,75],regard:[0,0],bouche:'sourire'});   /* t=0 : pas de respiration, jointure a cy */
  const anko=X('PXC.anko'),px=(x,y)=>L[y*W+x];
  /* les coulures descendent sous la jointure, a plusieurs endroits (les bouts de la jointure sont caches par les epaules) */
  if(anko.indexOf(px(cx-21,cy))<0||anko.indexOf(px(cx+21,cy))<0)throw new Error('le debordement aux bouts est cache');
  const xs=new Set();for(let y=cy+3;y<=cy+5;y++)for(let x=cx-20;x<=cx+20;x++)if(anko.indexOf(px(x,y))>=0)xs.add(x);
  if(xs.size<3)throw new Error('pas assez de coulures : '+xs.size);
  for(let y=cy-10;y<=cy-5;y++)for(let x=cx-10;x<=cx+10;x++)if(px(x,y)==='#ffffff')throw new Error('pixel blanc a '+[x-cx,y-cy]);
});
t('bras au repos presque tendu (plus de coude « carre »)',()=>{
  const d=Math.hypot(32-(56-18),75.5-60),max=X('BRAS_L1+BRAS_L2');
  if(d<0.9*max||d>max-0.5)throw new Error('distance '+d.toFixed(1)+' sur '+max);
});
t('palette : des couleurs valides',()=>{
  const p=X('PXC');Object.keys(p).forEach(k=>p[k].forEach(c=>{if(!/^#[0-9a-f]{6}$/i.test(c))throw new Error(k+' '+c);}));
});
t('fluide : environ 30 images/s au rythme de l\'ecran, scenes de 3 s ; mouvement reduit : image fixe',()=>{
  if(!/n-\(c\.der\|\|0\)>=33/.test(src))throw new Error('cadence');eq(X('SCENE_DUREE'),3);
  if(!/if\(calme\)_chg\.tInt=setInterval\(function\(\)\{_tourChargement\(false\);\},1000\);/.test(src))throw new Error('rythme calme');
  if(!/@media \(prefers-reduced-motion: reduce\)\{#chargement \.chg-boite\{animation:chgFondu/.test(src))throw new Error('css');
});

(async()=>{for(const [n,f] of tests){try{await f();pass++;console.log('  ok  '+n);}catch(e){fail++;console.log('  KO  '+n+' -> '+e.message);}}
console.log('---- '+pass+' ok, '+fail+' KO');})();
