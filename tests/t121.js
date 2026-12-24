// Activites recentes (23/11/2026, rapport de Liam : un nom d'activite long elargissait toute la fenetre « Pas et activites »)
const {sb,docEl}=require('./sb.js');
const vm=require('vm');
let pass=0,fail=0;const tests=[];
function t(n,f){tests.push([n,f]);}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
const X=c=>vm.runInContext(c,sb);
const src=require('fs').readFileSync(require('fs').existsSync('index.html')?'index.html':'../index.html','utf8');
const LONG='Tapis de marche (inclinaison 12, vitesse entre 3.5 et 4.5 varié toutes les 2 minutes)';

console.log('\n=== XCIV. Activites recentes : un nom long revient a la ligne ===');
t('*** le bouton d\'une activite recente peut passer a la ligne et ne depasse jamais la fenetre ***',()=>{
  sb.__l=LONG;X("_burnData={};_burnData[S.today]={activities:[{name:__l,min:32,kcal:180}]};renderActHistory()");
  const h=docEl('burn-act-hist').innerHTML;
  const b=(h.match(/<button class="act-recent"[^>]*>/)||[''])[0];
  if(!b)throw new Error('bouton absent : '+h);
  const r=(src.match(/\n\.act-recent \{([^}]*)\}/)||[])[1]||'';
  if(/white-space/.test(b)||/white-space: nowrap/.test(r))throw new Error('retour a la ligne interdit : '+b);
  if(!/max-width: 100%/.test(r)||!/white-space: normal/.test(r)||!/overflow-wrap: anywhere/.test(r))throw new Error('largeur non bornee : '+r);
  if(h.indexOf(LONG)<0)throw new Error('nom coupe ou absent');
  if(!/<span>32 min<\/span>/.test(h)||!/\n\.act-recent span \{[^}]*white-space: nowrap/.test(src))throw new Error('duree separee de son unite');
});
t('sans activite passee : rien n\'est affiche',()=>{
  X("_burnData={};renderActHistory()");eq(docEl('burn-act-hist').style.display,'none');
});
t('*** ce qui est note et ce qui sert a ajouter : deux blocs separes (24/12/2026, Liam : trop colles) ***',()=>{
  const f=src.slice(src.indexOf('<div id="burn-overlay"'),src.indexOf('<div id="prog-overlay"'));
  const o=['class="act-notees"','id="burn-acts-list"','class="act-ajout"','id="burn-act-hist"','id="burn-act-name"','id="burn-est-btn"','id="burn-total"'].map(x=>{const i=f.indexOf(x);if(i<0)throw new Error('absent : '+x);return i;});
  o.forEach((x,i)=>{if(i&&x<o[i-1])throw new Error('ordre '+i);});
  eq((f.match(/<div\b/g)||[]).length,(f.match(/<\/div>/g)||[]).length,'balises');
});
t('*** seance du programme : prefixe masque sur le bouton recent, nom entier dans la journee ***',()=>{
  X("_burnData={};_burnData[shiftDate(S.today,-1)]={activities:[{name:'Séance \u2014 Haut A \u2014 poussée',min:70,kcal:452}]};_burnActs=[];renderActHistory();renderBurnActs()");
  if(!/>Haut A \u2014 poussée <span>70 min</.test(docEl('burn-act-hist').innerHTML))throw new Error(docEl('burn-act-hist').innerHTML);
  if(!/Rien de noté/.test(docEl('burn-acts-list').innerHTML))throw new Error('liste vide');
  X('useActHistory(0)');eq(X('_burnActs[0].name'),'Séance \u2014 Haut A \u2014 poussée');
  const l=docEl('burn-acts-list').innerHTML;if(!/452 kcal/.test(l)||!/aria-label="Retirer cette activité"/.test(l))throw new Error(l);
  X('burnRemoveAct(0)');eq(X('_burnActs.length'),0);
});
t('*** champs date : plus d\'apparence d\'origine (iPhone : marge interne ajoutee a 100 %, champ hors de l\'ecran) ***',()=>{
  const r=(src.match(/\ninput\[type="date"\] \{([^}]*)\}/)||[])[1]||'';if(!/-webkit-appearance: none; appearance: none; min-width: 0; max-width: 100%/.test(r))throw new Error(r);
  if(!/input\[type="date"\]::-webkit-date-and-time-value \{ min-height: 1\.5em/.test(src))throw new Error('hauteur d\'un champ vide');
  (src.match(/<input[^>]*type="date"[^>]*>/g)||[]).forEach(x=>{if(/appearance:/.test(x))throw new Error(x);if(/width:100%/.test(x)&&!/box-sizing:border-box|'\+champ\+'|_PL_IN/.test(x))throw new Error('box-sizing : '+x);});
});

(async()=>{for(const [n,f] of tests){try{await f();pass++;console.log('  ok  '+n);}catch(e){fail++;console.log('  KO  '+n+' -> '+e.message);}}
console.log('---- '+pass+' ok, '+fail+' KO');})();
