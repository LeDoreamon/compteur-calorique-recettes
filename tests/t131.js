// Gemini apres le retrait de 2.5 Flash (18/12/2026, valide par Liam) : « dernier Flash » appele directement (pour les photos,
// juste apres Helium depuis le 02/01/2027, ici epuise : voir t145),
// Flash-Lite avant Groq quand le quota du jour est epuise, modele qui a repondu dans le rapport « Un souci ? »
const {sb}=require('./sb.js');
const vm=require('vm');
let pass=0,fail=0;const tests=[];
function t(n,f){tests.push([n,f]);}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
const X=c=>vm.runInContext(c,sb);
const LS={};sb.localStorage={getItem:k=>(k in LS?LS[k]:null),setItem:(k,v)=>{LS[k]=String(v);},removeItem:k=>{delete LS[k];}};
const GK='AIza'+'SyDummyDummyDummyDummyDummyDumm0';
const photo=[{role:'user',content:[{type:'text',text:'Analyse ce repas'},{type:'image',source:{type:'base64',media_type:'image/jpeg',data:'AAAA'}}]}];
const QUOTA={error:{code:429,status:'RESOURCE_EXHAUSTED',message:'You exceeded your current quota. Quota exceeded for metric: generate_content_free_tier_requests, limit: 20'}};
const CLE_REFUSEE={error:{code:400,status:'INVALID_ARGUMENT',message:'API key not valid. Please pass a valid API key.',details:[{reason:'API_KEY_INVALID'}]}};
const rep=(txt,mv)=>Object.assign({candidates:[{content:{parts:[{text:txt}]},finishReason:'STOP'}]},mv?{modelVersion:mv}:{});
let appels=[];
function serveur(parModele){appels=[];parModele=Object.assign({'gemini-helium':QUOTA},parModele);sb.fetch=async(url,opt)=>{appels.push(url);
  if(/generativelanguage/.test(url)){const m=(url.match(/models\/([^:]+):/)||[])[1];return {ok:true,status:200,json:async()=>parModele[m]};}
  return {ok:true,status:200,json:async()=>({choices:[{message:{content:'{"via":"groq"}'},finish_reason:'stop'}]})};};}
const gem=()=>appels.filter(u=>/generativelanguage/.test(u)&&!/gemini-helium/.test(u)).map(u=>(u.match(/models\/([^:]+):/)||[])[1]);
const prepa=()=>{Object.keys(LS).forEach(k=>delete LS[k]);LS.anthropic_key='gsk_x';LS.gemini_key=GK;X("_modeleGemini=''");};

console.log('\n=== XCI. Gemini : dernier Flash, puis Flash-Lite, puis Groq ===');
t('*** un seul appel : directement le dernier Flash (plus d\'essai perdu sur 2.5 Flash, retire) ***',async()=>{
  prepa();serveur({'gemini-flash-latest':rep('{"via":"flash"}','gemini-3.8-flash')});
  const r=await X('callAI')(photo,1300,'sys');eq(r.content[0].text,'{"via":"flash"}');eq(gem().join(),'gemini-flash-latest');
  if(/2\.5/.test(X('MODELE_GEMINI')))throw new Error('2.5 encore demande');
});
t('*** quota du jour epuise (429) : Flash-Lite repond, Groq n\'est pas appele ***',async()=>{
  prepa();serveur({'gemini-flash-latest':QUOTA,'gemini-flash-lite-latest':rep('{"via":"lite"}','gemini-3.5-flash-lite')});
  const r=await X('callAI')(photo,1300,'sys');eq(r.content[0].text,'{"via":"lite"}');eq(X('_derniereIA'),'gemini');
  eq(gem().join(),'gemini-flash-latest,gemini-flash-lite-latest');if(appels.some(u=>/groq/.test(u)))throw new Error('Groq appele');
});
t('quota epuise partout : Groq en secours, deux appels Gemini seulement (pas de boucle)',async()=>{
  prepa();serveur({'gemini-flash-latest':QUOTA,'gemini-flash-lite-latest':QUOTA});
  const r=await X('callAI')(photo,1300,'sys');eq(r.content[0].text,'{"via":"groq"}');eq(X('_derniereIA'),'groq');eq(gem().length,2);
});
t('cle refusee : pas d\'essai inutile sur les autres modeles, la raison reste lisible',async()=>{
  prepa();delete LS.anthropic_key;serveur({'gemini-helium':CLE_REFUSEE,'gemini-flash-latest':rep('x'),'gemini-flash-lite-latest':rep('x')});
  let err=null;try{await X('callAI')(photo,1300,'sys');}catch(e){err=e;}
  eq(appels.length,1);eq(gem().join(),'');if(!err||!/API_KEY_INVALID/.test(err.message))throw new Error(err&&err.message);
});
t('*** le modele qui a repondu est retenu (meme apres relance de l\'appli) et figure dans le rapport ***',async()=>{
  prepa();serveur({'gemini-flash-latest':QUOTA,'gemini-flash-lite-latest':rep('{"ok":1}','gemini-3.5-flash-lite')});
  await X('callAI')(photo,1300,'sys');eq(X('_modeleGemini'),'gemini-3.5-flash-lite');eq(LS.dz_modele_gemini,'gemini-3.5-flash-lite');
  const r=X('_texteRapport()');if(!/IA : Groq \+ Gemini \(dernier modèle Gemini : gemini-3\.5-flash-lite\)/.test(r))throw new Error(r.split('\n').find(l=>/^IA/.test(l)));
});
t('nom de modele assaini ; reponse vide : rien n\'est retenu ; sans nom fourni : l\'alias appele',async()=>{
  prepa();serveur({'gemini-flash-latest':rep('{"ok":1}','gemini-3.8"<b>flash')});await X('callAI')(photo,1300,'sys');
  eq(X('_modeleGemini'),'gemini-3.8bflash');
  prepa();serveur({'gemini-flash-latest':rep('   ','gemini-x')});try{await X('callAI')(photo,1300,'sys');}catch(e){}
  eq(X('_modeleGemini'),'','reponse vide');
  prepa();serveur({'gemini-flash-latest':rep('{"ok":1}')});await X('callAI')(photo,1300,'sys');eq(X('_modeleGemini'),'gemini-flash-latest');
});

(async()=>{for(const [n,f] of tests){try{await f();pass++;console.log('  ok  '+n);}catch(e){fail++;console.log('  KO  '+n+' -> '+e.message);}}
console.log('---- '+pass+' ok, '+fail+' KO');})();
