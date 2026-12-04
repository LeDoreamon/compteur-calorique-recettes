// Supprimer un plat maison (04/12/2026, demande de Liam) : ✕ visible, question « remettre en stock ? », puis confirmation
const {sb}=require('./sb.js');
const vm=require('vm');
let pass=0,fail=0;const tests=[];
function t(n,f){tests.push([n,f]);}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
const X=c=>vm.runInContext(c,sb);
const S=sb.S;
const prepa=(qty,ings)=>{
  S.inv={frigo:[{id:'pl',name:'Pseudo Nuggets',qty:qty,unit:'parts',pieceG:200,macPiece:{kcal:300,prot:40,gluc:10,lip:10},
      plat:{creeLe:S.today,parts:3,poidsEstime:600,ings:ings}},
    {id:'po',name:'Aiguillettes de poulet',qty:1000,unit:'g'},{id:'fr',name:'Fromage râpé',qty:200,unit:'g'},
    {id:'oe',name:'Oeufs',qty:10,unit:'pcs'},{id:'se',name:'Sel',qty:null,unit:'g'}],placards:[],congelateur:[],epices:[]};
  S.deletedItems=[];
};
const INGS=[{id:'po',n:'Aiguillettes de poulet',q:600,u:'g'},{id:'fr',n:'Fromage râpé',q:90,u:'g'},{id:'oe',n:'Oeufs',q:2,u:'pcs'},
  {id:'se',n:'Sel',q:2,u:'g'},{n:'Panure maison',q:60,u:'g'}];
let questions=[];
const repondre=(...rep)=>{questions=[];let i=0;sb.confirm=m=>{questions.push(m);return rep[i++];};};
const qte=id=>S.inv.frigo.find(x=>x.id===id);

console.log('\n=== XCVI. Supprimer un plat maison : remettre en stock ou non ===');
t('*** parts restantes : seuls les ingredients du stock reviennent, au prorata (2 parts sur 3) ***',()=>{
  prepa(2,INGS);const l=X("_ingsARemettre(findItem('pl'))").map(x=>x.it.id+':'+x.q).join();
  eq(l,'po:400,fr:60,oe:1','sel illimite et panure hors stock exclus ; oeufs arrondis a la piece :');
});
t('*** « Oui, remettre en stock » puis « Supprimer » : plat retire, stock rendu, pas de « Récemment supprimés » ***',async()=>{
  prepa(2,INGS);repondre(true,true);await X("supprimerPlat('frigo','pl')");
  eq(questions.length,2);
  if(!/^Remettre les ingrédients en stock \?/.test(questions[0])||questions[0].indexOf('2 parts sur 3')<0||questions[0].indexOf('Aiguillettes de poulet : 400 g')<0)throw new Error(questions[0]);
  if(!/^Supprimer « Pseudo Nuggets » \?/.test(questions[1])||questions[1].indexOf('reviennent dans ton inventaire')<0)throw new Error(questions[1]);
  if(qte('pl'))throw new Error('plat encore la');
  eq(qte('po').qty,1400);eq(qte('fr').qty,260);eq(qte('oe').qty,11);eq(qte('se').qty,null);
  eq(S.deletedItems.length,0,'restaurable alors que le stock est rendu :');
});
t('*** « Non, ne rien remettre » puis « Supprimer » : stock inchange, plat recuperable 24 h ***',async()=>{
  prepa(2,INGS);repondre(false,true);await X("supprimerPlat('frigo','pl')");
  if(questions[1].indexOf('restent déduits')<0||questions[1].indexOf('Récemment supprimés')<0)throw new Error(questions[1]);
  if(qte('pl'))throw new Error('plat encore la');eq(qte('po').qty,1000);eq(S.deletedItems.length,1);
});
t('*** « Annuler » a la confirmation : rien ne bouge, meme apres « Oui, remettre » ***',async()=>{
  prepa(2,INGS);repondre(true,false);await X("supprimerPlat('frigo','pl')");
  if(!qte('pl'))throw new Error('plat supprime');eq(qte('po').qty,1000);eq(S.deletedItems.length,0);
});
t('rien a rendre (plat sans ingredient du stock, ou plus aucune part) : seule la confirmation',async()=>{
  prepa(2,[{n:'Panure maison',q:60,u:'g'}]);repondre(true);await X("supprimerPlat('frigo','pl')");
  eq(questions.length,1);if(!/^Supprimer/.test(questions[0]))throw new Error(questions[0]);
  prepa(0,INGS);eq(X("_ingsARemettre(findItem('pl')).length"),0);
});
t('ancien plat sans identifiants : ingredients retrouves par leur nom',()=>{
  prepa(3,[{n:'Aiguillettes de poulet',q:600,u:'g'},{n:'fromage RÂPÉ',q:90,u:'g'}]);
  eq(X("_ingsARemettre(findItem('pl'))").map(x=>x.it.id+':'+x.q).join(),'po:600,fr:90');
});
t('*** un plat cree garde l\'identifiant de ses ingredients du stock ***',async()=>{
  prepa(0,[]);X("ouvrirPreparerPlat();_plat.nom='Test';_plat.parts=2;_plat.ings=[{id:'po',name:'Aiguillettes de poulet',qty:300},{id:null,name:'Spéculoos',qty:50,m100:{kcal:480,prot:6,gluc:70,lip:19}}]");
  sb.document.getElementById('plat-nom').value='Test';await X('creerPlat()');
  const p=Object.values(S.inv).flat().find(i=>i.plat&&i.name==='Test');if(!p)throw new Error('plat non cree');
  eq(p.plat.ings[0].id,'po');eq(p.plat.ings[1].id,undefined,'hors stock :');
});

(async()=>{for(const [n,f] of tests){try{await f();pass++;console.log('  ok  '+n);}catch(e){fail++;console.log('  KO  '+n+' -> '+e.message);}}
console.log('---- '+pass+' ok, '+fail+' KO');})();
