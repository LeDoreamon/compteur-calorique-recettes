// Audit du 02/01/2027 (3) : IA, scanner et service worker. Reponses tardives, nombres en texte, quotas, pages d'erreur, produit sans
// valeurs, code inconnu sous la camera, catalogue servi depuis le telephone
const {sb,docEl}=require('./sb.js');
const vm=require('vm'),fs=require('fs');
let pass=0,fail=0;const tests=[];
function t(n,f){tests.push([n,f]);}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
function ok(c,m){if(!c)throw new Error(m);}
const X=c=>vm.runInContext(c,sb),S=sb.S;
const LS={};sb.localStorage={getItem:k=>(k in LS?LS[k]:null),setItem:(k,v)=>{LS[k]=String(v);},removeItem:k=>{delete LS[k];}};
const GR='https://api.groq.com',GE='generativelanguage';
const groq=(txt,fin)=>({ok:true,status:200,json:async()=>({choices:[{message:{content:typeof txt==='string'?txt:JSON.stringify(txt)},finish_reason:fin||'stop'}]})});
const gErr=m=>({ok:false,status:429,json:async()=>({error:{message:m}})});
const gem=txt=>({ok:true,status:200,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify(txt)}]},finishReason:'STOP'}]})});
let appels=[];
/* rep(url, corps) -> reponse ; les minuteries longues ne jouent pas, sauf celles qu'on note */
const net=rep=>{appels=[];sb.fetch=async(u,i)=>{const b=i&&i.body&&/^\{/.test(i.body)?JSON.parse(i.body):null;appels.push({u:String(u),b});return rep(String(u),b);};};
const cles=(g,m)=>{delete LS.anthropic_key;delete LS.gemini_key;if(g)LS.anthropic_key='gsk_test';if(m)LS.gemini_key='AIzaSyDummyDummyDummyDummyDummyDummy123';};
const retenu=()=>{let l;const p=new Promise(r=>{l=r;});return {p,lache:l};};
const fiche=(id,kcal)=>({id:id,name:id,qty:1000,unit:'g',mac100:{kcal:kcal,prot:1,gluc:1,lip:1}});

console.log('\n=== CXVIII. Audit : IA, scanner, service worker ===');
t('*** nombres ecrits en texte par l\'IA : « 260 kcal », « 5,5 », « 1 250 » ; negatifs ramenes a 0 ***',()=>{
  const r=X(`extractJSON('{"items":[{"n":"Riz 2","q":"200 g","kcal":"260 kcal","prot":"5,5","gluc":"1 250","lip":-3,"m":{"kcal":"12"}}]}')`).items[0];
  eq(r.q,200);eq(r.kcal,260);eq(r.prot,5.5);eq(r.gluc,1250);eq(r.lip,0);eq(r.m.kcal,12);eq(r.n,'Riz 2','les noms ne bougent pas');
  eq(X(`extractJSONArray('[{"kcal":"300 kcal","steps":["Cuire 10 min"]}]')`)[0].kcal,300);
});
t('reponse coupee au milieu d\'un nom avec un guillemet echappe : les aliments complets sont gardes',()=>{
  const r=X(String.raw`extractJSON('{"items":[{"n":"Pain \\"mai{son\\"","kcal":100},{"n":"Beu')`);eq(r.items.length,1);ok(r.items[0].n.indexOf('maison')>0||r.items[0].n.indexOf('mai{son')>0,r.items[0].n);
});
t('*** quota Groq atteint et Gemini disponible : Gemini tout de suite ; Groq seul : une attente bornee a 50 s, puis un seul essai ***',async()=>{
  const vt=sb.setTimeout,att=[];sb.setTimeout=(f,d)=>{if(d>1000&&d<25000||d>25000&&d<=60000&&d!==45000)att.push(d);if(!d||d<100||att[att.length-1]===d)f();return 1;};
  try{cles(1,1);net(u=>u.indexOf(GE)>0?gem({ok:1}):gErr('Rate limit reached. Please try again in 40.2s. Need more'));
    await X("callAI([{role:'user',content:'riz'}],400)");eq(att.length,0,'attente');eq(appels.map(a=>a.u.indexOf(GE)>0?'gemini':'groq').join(),'groq,gemini');
    cles(1,0);let n=0;net(()=>n++?groq({ok:1}):gErr('Rate limit reached. Please try again in 300s. Need more'));await X("callAI([{role:'user',content:'riz'}],400)");eq(att.length,1);ok(att[0]<=50000,'attente '+att[0]);eq(appels.length,2);
    att.length=0;net(()=>gErr('Rate limit reached. Please try again in 5s.'));let e=null;try{await X("callAI([{role:'user',content:'riz'}],400)");}catch(x){e=x;}ok(e,'erreur attendue');eq(appels.length,2,'un seul nouvel essai');
  }finally{sb.setTimeout=vt;}
});
t('*** erreurs dites en clair : delai reel du quota, service en panne (502) ≠ pas de reseau, cle manquante ***',async()=>{
  const f=m=>{sb.__e=new Error(m);return X('_aiFriendlyErr(__e)');};
  ok(/15 min/.test(f('API:Rate limit reached. Please try again in 14m7.2s. Need more')),f('API:Rate limit reached. Please try again in 14m7.2s. Need more'));
  ok(/ 8 s /.test(f('API:Rate limit reached. Please try again in 7.66s.')),f('API:Rate limit reached. Please try again in 7.66s.'));ok(/3 h/.test(f('API:Rate limit, try again in 2h3m0s')),f('API:Rate limit, try again in 2h3m0s'));
  ok(/clé d’IA/.test(f('NO_KEY')),f('NO_KEY'));
  ok(/illisible, réessaie/.test(f('Unexpected end of JSON input')),f('Unexpected end of JSON input'));
  cles(1,0);net(()=>({ok:false,status:502,json:async()=>{throw new SyntaxError('Unexpected token <');}}));let e=null;try{await X("callAI([{role:'user',content:'riz'}],400)");}catch(x){e=x;}
  sb.__e=e;const m=X('_aiFriendlyErr(__e)');ok(/502/.test(m)&&!/connexion/i.test(m),m);eq(X('_erreurReseau(__e)'),false,'pas de « garder pour plus tard » : le reseau marche');
});
t('conversation envoyee a Gemini : les tours de l\'IA gardent leur role ; photo trop lourde pour Groq : surface reduite en proportion',async()=>{
  cles(0,1);net(()=>gem({ok:1}));await X("_callGemini([{role:'user',content:'a'},{role:'assistant',content:'b'},{role:'user',content:'c'}],400)");eq(appels[0].b.contents.map(c=>c.role).join(),'user,model,user');
  cles(1,0);let n=0;net(()=>n++?groq({ok:1}):gErr('Request too large for model. Limit 8000, Requested 33000'));
  X('__vr=_reduireImageB64;__ech=[];_reduireImageB64=function(b,m,e){__ech.push(e);return Promise.resolve("QUFB");}');
  try{await X("_callGroq([{role:'user',content:[{type:'image',source:{type:'base64',media_type:'image/jpeg',data:'AAAA'}},{type:'text',text:'x'}]}],900)");const e=X('__ech[0]');ok(e>0.4&&e<0.5,'racine du rapport attendue (≈ 0,43), obtenu '+e);}finally{X('_reduireImageB64=__vr');}
});
t('*** reponse tardive : la fiche d\'un autre article ouverte entre-temps garde ses valeurs ***',async()=>{
  cles(1,0);S.inv={frigo:[fiche('creme',90),fiche('beurre',700)],congelateur:[],placards:[],epices:[]};const r=retenu();net(()=>r.p);
  X("openItemDetail('frigo','creme');_macSrc.item='auto'");net(()=>groq({kcal:95,prot:1,gluc:1,lip:1}));await X('aiLookupItemMacros()');eq(docEl('item-kcal').value,'95','fiche restee ouverte : remplie');net(()=>r.p);docEl('item-kcal').value='90';const p=X('aiLookupItemMacros()');X("openItemDetail('frigo','beurre')");docEl('item-kcal').value='700';
  r.lache(groq({kcal:12,prot:1,gluc:1,lip:1}));await p;eq(docEl('item-kcal').value,'700');X('closeItemDetail()');
});
t('*** ↻ tardif : seule sa ligne change ; ligne retiree ou autre repas ouvert = rien ***',async()=>{
  cles(1,0);S.inv={frigo:[],congelateur:[],placards:[],epices:[]};const L=()=>[{n:'Riz',qty:200,unit:'g',m:{kcal:260}},{n:'Pizza',qty:400,unit:'g',m:{kcal:1000}},{n:'Salade',qty:100,unit:'g',m:{kcal:20}}];
  const P=groq({n:'Pizza 4 fromages',q:400,u:'g',g:400,kcal:1100,prot:40,gluc:100,lip:50}),etat=()=>sb.__getFree().map(f=>f.n+' '+f.m.kcal).join();
  X("openAddMeal('text','lunch')");sb.__setFree(L());let r=retenu();net(()=>r.p);let p=X('reestimerLigne(1)');sb.__getFree().splice(0,1);r.lache(P);await p;eq(etat(),'Pizza 4 fromages 1100,Salade 20','ligne retiree avant elle');
  sb.__setFree(L());r=retenu();net(()=>r.p);p=X('reestimerLigne(1)');sb.__getFree().splice(1,1);r.lache(P);await p;eq(etat(),'Riz 260,Salade 20','sa propre ligne retiree');
  sb.__setFree(L());r=retenu();net(()=>r.p);p=X('reestimerLigne(1)');X('closeAddMeal()');X("openAddMeal('text','dinner');manualAddMeal()");docEl('addmeal-kcal').value='80';r.lache(P);await p;eq(etat(),'');eq(docEl('addmeal-kcal').value,'80','autre repas remis a 0');
});
t('*** activite : « 1 250 » lu 1250, « Pour 60 minutes : 550 kcal » lu 550, valeur impossible = calcul MET ; fenetre fermee = rien ***',async()=>{
  cles(1,0);S.weights=[{d:S.today,w:80}];const f=async(rep,pendant)=>{X("openBurnLog()");docEl('burn-act-name').value='Vélo';docEl('burn-act-min').value='60';const r=retenu();net(()=>r.p);const p=X('burnEstimateActivity()');if(pendant)X(pendant);r.lache(groq(rep));await p;const a=sb.__burnActs();return a.length?a[a.length-1].kcal:null;};
  eq(await f('1 250'),1170);eq(await f('1,250 kcal'),1170);eq(await f('Pour 60 minutes : 550 kcal'),470);const met=await f('');ok(met>200&&met<900,'MET '+met);eq(await f('99999'),met);
  eq(await f('550','closeBurnLog()'),null,'fenetre fermee');
});
t('recettes de l\'IA : une recette vide ou une etape mal formee ne perd plus la serie ; œufs sans quantite = 1, pas 50',async()=>{
  cles(1,0);S.inv={frigo:[{id:'oeufs',name:'Oeufs',qty:12,unit:'pcs',macPiece:{kcal:72,prot:6,gluc:0,lip:5},pieceG:55},fiche('jambon',110),fiche('riz',350),fiche('tomates',20),fiche('carottes',40),fiche('creme',90)],congelateur:[],placards:[],epices:[]};S.aiRecipes=[];S.favs=[];
  const rec=(n,ing,steps)=>({name:n,slots:['lunch'],time:10,kcal:600,prot:40,gluc:20,lip:20,ingredients:ing,steps:steps});
  net(()=>groq([null,rec('Omelette au jambon',[{id:'oeufs',name:'Oeufs'},{id:'jambon',name:'jambon',qty:150,unit:'g'}],[{text:'Battre les oeufs.'},null,'Ajouter le jambon et cuire 5 min.'])]));
  const al=[],vx=sb.alert;sb.alert=m=>al.push(m);await X('generateStockRecipes()');sb.alert=vx;const r=S.aiRecipes[0];ok(r,'rien garde : '+al.join(' / '));eq(r.steps.length,2);eq(r.used.find(u=>u.id==='oeufs').qty,1);eq(X('_genEnCours'),'','bouton rendu');S.aiRecipes=[];
});
t('*** produit scanne sans valeurs : c\'est dit, jamais « 0 kcal importées » ; calories absentes mais macros la : calculees ***',async()=>{
  const off=n=>({ok:true,json:async()=>({status:1,product:{product_name:'Test',quantity:'500 g',nutriments:n}})});let recu=null;X('__va=applyScannedProduct');sb.__f=(n,m)=>{recu=m;};X('applyScannedProduct=__f');
  try{const scan=async n=>{net(()=>off(n));X("_scanTarget='meal'");recu=null;await X("lookupBarcode('3017620422003')");return recu;};
    let m=await scan({});ok(m&&m.vide,'vide');m=await scan({proteins_100g:10,carbohydrates_100g:20,fat_100g:5});eq(m.kcal,165);ok(!m.vide,'pas vide');m=await scan({'energy_100g':1000,proteins_100g:1,carbohydrates_100g:1,fat_100g:1});eq(Math.round(m.kcal),239,'kJ');m=await scan({'energy-kcal_100g':0,proteins_100g:0,carbohydrates_100g:0,fat_100g:0});ok(!m.vide&&m.kcal===0,'eau : vraie valeur 0');
  }finally{X('applyScannedProduct=__va');}
  eq(X("_parseQty('1 000 g').size"),1000);eq(X("_parseQty('6 x 33 cl').size"),330);eq(X("_parseQty('1,5 L').size"),1500);
});
t('*** code inconnu sous la camera : demande une seule fois ; scanner ferme pendant la recherche : rien n\'est ajoute ***',async()=>{
  net(()=>({ok:true,json:async()=>({status:0})}));X("_scanRate='';_scanDetector=null");await X("lookupBarcode('3017620422003')");eq(X("_codeNouveau('3017620422003')"),false);eq(X("_codeNouveau('3017620422999')"),true);
  const r=retenu();net(()=>r.p);let n=0;X('__va=applyScannedProduct');sb.__f=()=>{n++;};X('applyScannedProduct=__f');try{const p=X("lookupBarcode('3017620422003')");X('stopScanner()');r.lache({ok:true,json:async()=>({status:1,product:{product_name:'Test',nutriments:{}}})});await p;eq(n,0);}finally{X('applyScannedProduct=__va');}
});
t('journal : jeton de session masque',()=>{eq(X("_sansSecret('refresh_token=AMf-vBx123&x=1')").indexOf('AMf-vBx123'),-1);});

/* service worker */
const sw=(cache,reseau)=>{const h={};const src=fs.readFileSync('sw.js','utf8');const c={match:async(r,o)=>{const u=typeof r==='string'?r:r.url;for(const k in cache)if(k===u||(o&&o.ignoreSearch&&k.split('?')[0]===u.split('?')[0]))return cache[k];},open:async()=>({put:async(r,x)=>{cache[r.url]=x;},match:async r=>cache[r.url],addAll:async()=>{}}),keys:async()=>[]};
  const s={self:{location:{origin:'https://x.io',href:'https://x.io/sw.js'},addEventListener:(e,f)=>{h[e]=f;},skipWaiting(){},clients:{claim(){}},registration:{}},caches:c,fetch:reseau,Response:class{constructor(b,o){this.b=b;this.ok=!(o&&o.status>=400);}static error(){return {type:'error',ok:false};}},Promise,URL,Request:class{constructor(u){this.url=u;}},setTimeout:(f,d)=>setTimeout(f,5),clearTimeout,console};
  s.location=s.self.location;vm.createContext(s);vm.runInContext(src,s);return u=>new Promise((ok2,ko)=>{let repondu=false;h.fetch({request:{url:u,method:'GET',mode:'cors'},respondWith:p=>{repondu=true;Promise.resolve(p).then(ok2,ko);},waitUntil(){}});if(!repondu)ok2('laisse passer');});};
const rep=n=>({nom:n,ok:true,type:'basic',clone(){return rep(n);}});
t('*** catalogue et polices : la copie du telephone d\'abord, sans attendre un reseau muet ***',async()=>{
  const c={'https://x.io/catalogue.js?v=A':rep('copie'),'https://x.io/polices/mplus-500.woff2':rep('police')};const f=sw(c,()=>new Promise(()=>{}));
  eq((await f('https://x.io/catalogue.js?v=A')).nom,'copie');eq((await f('https://x.io/polices/mplus-500.woff2')).nom,'police');
});
t('*** page a jour mais catalogue neuf injoignable : l\'ancien catalogue sert (avant : « Recharger » sans fin) ***',async()=>{
  const c={'https://x.io/catalogue.js?v=A':rep('ancien')};eq((await sw(c,async()=>{throw new TypeError('coupe');})('https://x.io/catalogue.js?v=B')).nom,'ancien');
  eq((await sw(c,async()=>rep('neuf'))('https://x.io/catalogue.js?v=B')).nom,'neuf','le reseau d\'abord quand il repond');
  eq((await sw({'https://x.io/':rep('vieille page')},async()=>rep('page neuve'))('https://x.io/')).nom,'page neuve','la page passe toujours par le reseau');
});

(async()=>{for(const [n,f] of tests){try{await f();console.log('  ok  '+n);pass++;}catch(e){console.log('  KO  '+n+' : '+e.message);fail++;}}
console.log('\n---- '+pass+' ok, '+fail+' KO ----');})();
