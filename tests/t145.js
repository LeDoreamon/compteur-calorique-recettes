// Essai de Gemini Helium pour les photos (02/01/2027, accord de Liam) : mon compte seulement, ordre des secours,
// reglages propres a Helium, comparaison sur la meme photo
const {sb}=require('./sb.js');
const vm=require('vm');
let pass=0,fail=0;const tests=[];
const t=(n,f)=>tests.push([n,f]);
const eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw new Error((m||'')+' attendu '+JSON.stringify(b)+' obtenu '+JSON.stringify(a));};
const ok=(c,m)=>{if(!c)throw new Error(m||'faux');};
const X=c=>vm.runInContext(c,sb);
const LS={};sb.localStorage={getItem:k=>(k in LS?LS[k]:null),setItem:(k,v)=>{LS[k]=String(v);},removeItem:k=>{delete LS[k];}};
const IMG={type:'image',source:{type:'base64',media_type:'image/jpeg',data:'AAAA'}};
const photo=[{role:'user',content:[{type:'text',text:'Analyse ce repas'},IMG]}],texte=[{role:'user',content:'un œuf'}];
const HE='gemini-helium',FL='gemini-flash-latest',LI='gemini-flash-lite-latest';
const QUOTA={error:{code:429,status:'RESOURCE_EXHAUSTED',message:'Quota exceeded'}};
const rep=(txt,mv)=>({candidates:[{content:{parts:[{text:txt}]},finishReason:txt?'STOP':'MAX_TOKENS'}],modelVersion:mv});
let appels=[];
function serveur(par){appels=[];sb.fetch=async(url,opt)=>{
  const g=/generativelanguage/.test(url),m=g?(url.match(/models\/([^:]+):/)||[])[1]:'groq';appels.push({m,c:JSON.parse(opt.body)});
  if(!g)return {ok:true,status:200,json:async()=>({choices:[{message:{content:'{"via":"groq"}'},finish_reason:'stop'}]})};
  let r=par[m];if(typeof r==='function')r=r(appels.filter(a=>a.m===m).length);if(r instanceof Error)throw r;return {ok:true,status:200,json:async()=>r};};}
const noms=()=>appels.map(a=>a.m);
const prepa=cat=>{Object.keys(LS).forEach(k=>delete LS[k]);LS.anthropic_key='gsk_x';LS.gemini_key='AIza'+'SyDummyDummyDummyDummyDummyDumm0';X('S').catalogue=cat||'liam';X("_modeleGemini='';_photoForce='';_essaiIA=[]");};
const dit=async(m,n)=>(await X('callAI')(m||photo,n||1300,'sys')).content[0].text;

console.log('\n=== CXXXIII. Essai de Gemini Helium ===');
t('*** mon compte : la photo part chez Helium, avec ses reglages a lui ***',async()=>{
  prepa();serveur({[HE]:rep('{"via":"helium"}',HE)});eq(await dit(),'{"via":"helium"}');eq(noms(),[HE]);
  const g=appels[0].c.generationConfig;eq(g.thinkingConfig,{thinkingLevel:'MEDIUM'});ok(!('temperature' in g),'temperature envoyee');ok(g.maxOutputTokens>=16000,'plafond trop juste pour reflechir puis repondre');
});
t('*** un autre compte : rien ne change (dernier Flash, memes reglages) ***',async()=>{
  for(const cat of ['autre',null]){prepa(cat||'x');serveur({[FL]:rep('{"via":"flash"}','gemini-3.8-flash')});eq(await dit(),'{"via":"flash"}');eq(noms(),[FL]);
    eq(appels[0].c.generationConfig,{maxOutputTokens:5200,temperature:0.2,thinkingConfig:{thinkingBudget:512}});}
});
t('texte sur mon compte : Groq d\'abord, et Gemini en secours reste le dernier Flash',async()=>{
  prepa();delete LS.anthropic_key;serveur({[FL]:rep('{"via":"flash"}','gemini-3.8-flash')});eq(await dit(texte),'{"via":"flash"}');eq(noms(),[FL]);ok(!appels[0].c.generationConfig.thinkingConfig);
});
t('*** Helium absent, sature, sans quota, en erreur ou muet : le dernier Flash prend la suite ***',async()=>{
  for(const r of [QUOTA,{error:{code:404,status:'NOT_FOUND',message:'models/gemini-helium is not found'}},{error:{code:503,status:'UNAVAILABLE',message:'high demand'}},{error:{code:500,status:'INTERNAL',message:'Internal error'}},{error:{code:400,status:'INVALID_ARGUMENT',message:'Unknown field'}},rep('',HE)]){
    prepa();serveur({[HE]:r,[FL]:rep('{"via":"flash"}','gemini-3.8-flash')});eq(await dit(),'{"via":"flash"}',JSON.stringify(r).slice(0,60));eq(noms(),[HE,FL]);eq(X('_modeleGemini'),'gemini-3.8-flash');
    eq(appels[1].c.generationConfig.thinkingConfig,{thinkingBudget:512});}
});
t('*** tout Gemini sans quota : Helium, Flash, Flash-Lite, puis Groq, une fois chacun ***',async()=>{
  prepa();serveur({[HE]:QUOTA,[FL]:QUOTA,[LI]:QUOTA});eq(await dit(),'{"via":"groq"}');eq(noms(),[HE,FL,LI,'groq']);
});
t('cle refusee : aucun essai inutile sur les autres modeles',async()=>{
  prepa();serveur({[HE]:{error:{code:400,status:'INVALID_ARGUMENT',message:'API key not valid. Please pass a valid API key.',details:[{reason:'API_KEY_INVALID'}]}}});eq(await dit(),'{"via":"groq"}');eq(noms(),[HE,'groq']);
});
t('Helium trop lent : Flash ; reseau coupe : pas de nouvel essai chez Gemini',async()=>{
  const lent=new Error('aborted');lent.name='AbortError';prepa();serveur({[HE]:lent,[FL]:rep('{"via":"flash"}','gemini-3.8-flash')});eq(await dit(),'{"via":"flash"}');eq(noms(),[HE,FL]);
  prepa();serveur({[HE]:new TypeError('Load failed')});eq(await dit(),'{"via":"groq"}');eq(noms(),[HE,'groq']);
  eq(X('HELIUM_DELAI'),35000);
});
t('reglage refuse (reflexion ou temperature) : une relance sans lui, pas de boucle',async()=>{
  const non=m=>({error:{code:400,status:'INVALID_ARGUMENT',message:m}});
  prepa();serveur({[HE]:n=>n===1?non('Thinking level MEDIUM is not supported'):rep('{"via":"helium"}',HE)});eq(await dit(),'{"via":"helium"}');eq(noms(),[HE,HE]);ok(!appels[1].c.generationConfig.thinkingConfig);
  prepa('x');delete LS.anthropic_key;serveur({[FL]:n=>n===1?non('temperature is no longer supported'):rep('{"via":"flash"}','gemini-4')});eq(await dit(texte),'{"via":"flash"}');eq(noms(),[FL,FL]);ok(!('temperature' in appels[1].c.generationConfig));
  prepa('x');serveur({[FL]:non('temperature is no longer supported')});eq(await dit(),'{"via":"groq"}');eq(noms(),[FL,FL,'groq']);
});
const REPAS=(kcal,g)=>JSON.stringify({corrected:'Poulet riz',ok:true,items:[{n:'Poulet',q:g,u:'g',g,kcal,prot:40,gluc:0,lip:5,fib:0}],kcal,prot:40,gluc:0,lip:5,fib:0});
const faite=()=>String(X("document.getElementById('addmeal-ia-faite')").innerHTML||'')+'|'+String(X("document.getElementById('addmeal-ia-faite')").textContent||'');
const vide=()=>{const f=X("document.getElementById('addmeal-ia-faite')");f.innerHTML='';f.textContent='';};
t('*** comparaison : meme photo refaite avec l\'autre modele, les deux resultats restent a l\'ecran ***',async()=>{
  prepa();vide();X("_addMealUseStock=false;_amPhotos=[{b64:'AAAA',url:'data:x'}]");
  serveur({[HE]:rep(REPAS(205,150),HE),[FL]:rep(REPAS(265,200),'gemini-3.8-flash')});
  await X('analyserPhotos()');let h=faite();ok(/<b>Gemini Helium<\/b> · \d+ s · 205 kcal · 40 g de protéines<span>Poulet\u00a0150\u00a0g</.test(h),h);ok(/refaireAnalyse\('gemini-flash-latest'\)">Refaire avec Gemini 3\.8 Flash/.test(h),h);
  await X("refaireAnalyse('gemini-flash-latest')");eq(noms(),[HE,FL]);eq(JSON.stringify(appels[0].c.contents),JSON.stringify(appels[1].c.contents),'la meme photo');
  h=faite();ok(/Gemini Helium<\/b>.*205 kcal.*Gemini 3\.8 Flash<\/b>.*265 kcal/.test(h),h);ok(/Refaire avec Gemini Helium/.test(h),h);eq(X('_pendingMeal').kcal,265,'le repas suit la derniere analyse');
  eq(X('_photoForce'),'','le choix ne vaut que pour cette fois');await X('analyserPhotos()');eq(noms()[2],HE);eq(X('_essaiIA').length,1,'nouvelle analyse : la comparaison repart de zero');
});
t('les autres comptes ne voient ni comparaison ni modele ; un texte non plus',async()=>{
  prepa('x');vide();X("_addMealUseStock=false;_amPhotos=[{b64:'AAAA',url:'data:x'}]");serveur({[FL]:rep(REPAS(205,150),'gemini-3.8-flash')});await X('analyserPhotos()');ok(/Analysé par Gemini\. Vérifie/.test(faite())&&!/Refaire/.test(faite()),faite());
  prepa();vide();X("_essaiIA=[{nom:'x',s:1,kcal:1,prot:1,l:''}]");delete LS.anthropic_key;serveur({[FL]:rep(REPAS(90,60),'gemini-3.8-flash')});X('__m='+JSON.stringify(texte));await X('runAddMealAI(__m)');ok(!/Refaire/.test(faite()),faite());
});
t('« Aucun ingrédient identifié » seulement quand il n\'y a vraiment rien',()=>{
  const z=()=>String(X("document.getElementById('inv-items-section')").innerHTML||'');
  X("_addMealFreeItems=[];renderInvSuggestions([])");ok(/Aucun ingrédient identifié/.test(z()));
  X("_addMealFreeItems=[{n:'Riz',qty:200,baseQty:200,unit:'g',m:{kcal:260,prot:5,gluc:56,lip:1}}];renderInvSuggestions([])");ok(!/Aucun ingrédient/.test(z())&&/Riz/.test(z()),z().slice(0,200));X("_addMealFreeItems=[]");
});
t('nom du modele lisible',()=>{eq(['gemini-helium','gemini-3.8-flash','gemini-3.5-flash-lite','gemini-flash-latest',''].map(m=>{sb.__m=m;return X('_nomModele(__m)');}),['Gemini Helium','Gemini 3.8 Flash','Gemini 3.5 Flash Lite','Gemini Flash','Gemini']);});

(async()=>{for(const [n,f] of tests){try{await f();pass++;console.log('  ok  '+n);}catch(e){fail++;console.log('  KO  '+n+' -> '+e.message);}}
console.log('\n---- '+pass+' ok, '+fail+' KO');process.exit(fail?1:0);})();
