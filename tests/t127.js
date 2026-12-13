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
t('*** pixel art : 5 scenes, 240 images chacune, aucun pixel hors du cadre ni de couleur inconnue ***',()=>{
  const W=X('PX_L'),H=X('PX_H');let n=0;
  const ctx={fillStyle:'',clearRect(){},fillRect(x,y,w,h){n++;
    if(this.fillStyle===undefined||this.fillStyle==='')throw new Error('couleur inconnue');
    if(x<0||y<0||x+w>W||y+h>H)throw new Error('hors cadre '+[x,y,w,h]);}};
  for(let s=0;s<5;s++)for(let f=0;f<240;f++){ctx.fillStyle='';X('_pxScene')(ctx,s,f);}
  if(n<5*240*100)throw new Error('trop peu dessine : '+n);
});
t('dessins reguliers : chaque ligne d\'un dessin a la meme largeur',()=>{
  ['SPR_CORPS','SPR_TOQUE','SPR_BOL','SPR_POELE','SPR_MARMITE'].forEach(k=>{const s=X(k);
    if(new Set(s.map(r=>r.length)).size!==1)throw new Error(k);
    s.join('').split('').forEach(ch=>{if(ch!=='.'&&!X('PX')[ch])throw new Error(k+' : '+ch);});});
});
t('mouvement reduit : une image fixe par scene, changee toutes les 4 s',()=>{
  if(!/setInterval\(function\(\)\{_tourChargement\(false\);\},calme\?4000:125\)/.test(src))throw new Error('rythme');
  if(!/@media \(prefers-reduced-motion: reduce\)\{#chargement \.chg-boite\{animation:chgFondu/.test(src))throw new Error('css');
});

(async()=>{for(const [n,f] of tests){try{await f();pass++;console.log('  ok  '+n);}catch(e){fail++;console.log('  KO  '+n+' -> '+e.message);}}
console.log('---- '+pass+' ok, '+fail+' KO');})();
