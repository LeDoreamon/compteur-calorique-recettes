// Badge « hors ligne » : message en clair (30/11/2026, rapport de Liam : « Lecture — AbortError: Fetch is aborted » en captant mal)
const {sb}=require('./sb.js');
const vm=require('vm');
let pass=0,fail=0;const tests=[];
function t(n,f){tests.push([n,f]);}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
const X=c=>vm.runInContext(c,sb);
const lib=m=>{sb.__m=m;return X('_libErreurSynchro(__m)');};

console.log('\n=== XCV. Badge « hors ligne » : message en clair ===');
t('*** delai depasse a la lecture (reseau faible) : explication en francais, aucun jargon ***',()=>{
  const m=lib('Lecture — AbortError: Fetch is aborted');
  if(!/^Le cloud n'a pas répondu à temps\n\n/.test(m))throw new Error(m);
  if(/AbortError|Fetch|aborted/.test(m))throw new Error('jargon : '+m);
  if(m.indexOf('copie enregistrée sur ce téléphone')<0||m.indexOf('dès que le réseau le permettra')<0)throw new Error(m);
});
t('aucun reseau (iPhone : « Load failed », Chrome : « Failed to fetch »)',()=>{
  ['Lecture — TypeError: Load failed','Ecriture — TypeError: Failed to fetch'].forEach(x=>{const m=lib(x);if(!/^Pas de connexion au cloud/.test(m)||/TypeError/.test(m))throw new Error(m);});
  if(lib('Ecriture — TypeError: Load failed').indexOf('Ta saisie est gardée sur ce téléphone')<0)throw new Error('ecriture');
});
t('autre erreur (refus du serveur, session) : le message d\'origine reste',()=>{
  eq(lib('Ecriture refusee — HTTP 401 Unauthorized'),'Ecriture refusee — HTTP 401 Unauthorized');
  eq(lib(''),'');
});
t('*** le badge montre le message en clair ; le rapport garde le detail technique ***',()=>{
  let vu='';const v=sb.alert;sb.alert=m=>{vu=m;};
  try{X("_lastSyncErr='Lecture — AbortError: Fetch is aborted';showSyncErr()");}finally{sb.alert=v;}
  if(!/^Le cloud n'a pas répondu à temps/.test(vu)||/AbortError/.test(vu))throw new Error('badge : '+vu);
  if(X('_texteRapport()').indexOf('AbortError')<0)throw new Error('detail absent du rapport');
});

(async()=>{for(const [n,f] of tests){try{await f();pass++;console.log('  ok  '+n);}catch(e){fail++;console.log('  KO  '+n+' -> '+e.message);}}
console.log('---- '+pass+' ok, '+fail+' KO');})();
