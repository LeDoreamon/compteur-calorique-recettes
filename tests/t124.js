// Modifier un plat maison (04/12/2026, idee de Liam) : fenetre de preparation remplie, stock qui suit l'ecart, parts mangees gardees
const {sb}=require('./sb.js');
const vm=require('vm');
let pass=0,fail=0;const tests=[];
function t(n,f){tests.push([n,f]);}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
const X=c=>vm.runInContext(c,sb);
const S=sb.S;
const prepa=(qty,ings,mp)=>{
  S.inv={frigo:[{id:'pl',name:'Pseudo Nuggets',qty:qty,unit:'parts',pieceG:250,macPiece:mp||{kcal:400,prot:50,gluc:10,lip:15},dessert:false,
      plat:{creeLe:'2026-12-01',parts:3,poidsEstime:750,ings:ings}},
    {id:'po',name:'Aiguillettes de poulet',qty:1000,unit:'g',mac100:{kcal:120,prot:25,gluc:0,lip:2}},
    {id:'fr',name:'Fromage râpé',qty:200,unit:'g',mac100:{kcal:350,prot:25,gluc:1,lip:27}},
    {id:'oe',name:'Oeufs',qty:10,unit:'pcs',pieceG:60,macPiece:{kcal:85,prot:7,gluc:0.5,lip:6}}],placards:[],congelateur:[],epices:[]};
  S.deletedItems=[];
};
const INGS=[{id:'po',n:'Aiguillettes de poulet',q:600,u:'g'},{id:'fr',n:'Fromage râpé',q:90,u:'g'},{id:'oe',n:'Oeufs',q:2,u:'pcs'}];
const art=id=>Object.values(S.inv).flat().find(x=>x.id===id);
/* le faux DOM ne lit pas l'innerHTML : on recopie le nom comme le ferait le champ */
const enregistrer=async()=>{sb.document.getElementById('plat-nom').value=X('_plat.nom');await X('creerPlat()');};
sb.confirm=()=>true;

console.log('\n=== XCVII. Modifier un plat maison ===');
t('*** bouton ✎ a cote du ✕ dans la carte des plats ***',()=>{
  prepa(2,INGS);const h=X('renderPlatsMaison()');
  if(h.indexOf("modifierPlat('frigo','pl')")<0)throw new Error('pas de bouton modifier');
  if(h.indexOf("modifierPlat(")>h.indexOf("supprimerPlat("))throw new Error('✎ attendu avant le ✕');
});
t('*** la fenetre se rouvre remplie : nom, ingredients, parts, titre et bouton ***',()=>{
  prepa(2,INGS);X("modifierPlat('frigo','pl')");
  eq(X('_plat.nom'),'Pseudo Nuggets');eq(X('_plat.parts'),3);
  eq(X("_plat.ings.map(function(g){return g.id+':'+g.qty;}).join()"),'po:600,fr:90,oe:2');
  eq(X('_plat.edit.mangees'),1);
  const h=sb.document.getElementById('plat-overlay').innerHTML;
  if(h.indexOf('Modifier le plat')<0||h.indexOf('Enregistrer les modifications')<0)throw new Error('titre ou bouton');
  if(h.indexOf('1 part déjà mangée')<0)throw new Error('parts mangees non dites');
  X('fermerPreparerPlat()');
});
t('*** le stock suit l\'ecart : moins de poulet rendu, fromage en plus retire, oeufs enleves rendus ***',async()=>{
  prepa(2,INGS);X("modifierPlat('frigo','pl')");
  X("_plat.ings[0].qty=500;_plat.ings[1].qty=120;_plat.ings.splice(2,1)");
  await enregistrer();
  eq(art('po').qty,1100);eq(art('fr').qty,170);eq(art('oe').qty,12);
  const p=art('pl');eq(p.plat.ings.map(g=>g.id+':'+g.q).join(),'po:500,fr:120');
  eq(p.macPiece.kcal,Math.round((500*1.2+120*3.5)/3),'macros d\'une part recalculees :');
  eq(p.plat.creeLe,'2026-12-01','date de creation gardee :');eq(X("_plat"),null,'fenetre fermee :');
});
t('*** parts deja mangees gardees : 2 restantes sur 3, passe a 4 parts -> 3 restantes ***',async()=>{
  prepa(2,INGS);X("modifierPlat('frigo','pl')");X('_plat.parts=4');await enregistrer();
  const p=art('pl');eq(p.qty,3);eq(p.plat.parts,4);eq(p.id,'pl','meme article :');
});
t('moins de parts que celles deja mangees : refuse, rien ne bouge',async()=>{
  prepa(1,INGS);X("modifierPlat('frigo','pl')");X('_plat.parts=1;_plat.ings[0].qty=100');await enregistrer();
  if(!/déjà mangé 2 parts/.test(X('_plat.err')))throw new Error(X('_plat.err'));
  eq(art('po').qty,1000);eq(art('pl').plat.parts,3);X('fermerPreparerPlat()');
});
t('fromage en plus au-dela du stock : avertissement sur l\'ecart seul',async()=>{
  prepa(2,INGS);let q='';sb.confirm=m=>{q=m;return true;};
  X("modifierPlat('frigo','pl')");X('_plat.ings[1].qty=390');await enregistrer();
  if(q.indexOf('Fromage râpé : 300 de plus, 200 en stock')<0)throw new Error(q);
  eq(art('fr').qty,0);sb.confirm=()=>true;
});
t('*** ingredient hors stock d\'un ancien plat : macros deduites par difference ***',()=>{
  prepa(3,[{id:'po',n:'Aiguillettes de poulet',q:600,u:'g'},{n:'Panure maison',q:60,u:'g'}]);
  X("modifierPlat('frigo','pl')");
  /* plat entier 3 x 400 = 1200 kcal ; poulet 720 ; reste 480 pour 60 g -> 800 kcal / 100 g */
  eq(X("_plat.ings[1].id"),null);eq(X("_plat.ings[1].m100.kcal"),800);
  eq(Math.round(X('_platTotaux().kcal')),1200,'total inchange a l\'ouverture :');X('fermerPreparerPlat()');
});
t('ancien plat sans identifiants : ingredients du stock retrouves par leur nom',()=>{
  prepa(3,[{n:'Aiguillettes de poulet',q:600,u:'g'},{n:'fromage RÂPÉ',q:90,u:'g'}]);
  X("modifierPlat('frigo','pl')");eq(X("_plat.ings.map(function(g){return g.id;}).join()"),'po,fr');
  eq(X("Object.keys(_plat.edit.anciens).join()"),'po,fr');X('fermerPreparerPlat()');
});
t('changement de rangement : le plat passe au congelateur',async()=>{
  prepa(2,INGS);X("modifierPlat('frigo','pl')");X("_plat.cat='congelateur'");await enregistrer();
  eq(S.inv.frigo.some(x=>x.id==='pl'),false);eq(S.inv.congelateur.some(x=>x.id==='pl'),true);
});
t('rien de change : stock identique',async()=>{
  prepa(2,INGS);X("modifierPlat('frigo','pl')");await enregistrer();
  eq(art('po').qty,1000);eq(art('fr').qty,200);eq(art('oe').qty,10);eq(art('pl').qty,2);
});
t('*** un plat cree garde les macros de ses ingredients hors stock ***',async()=>{
  prepa(0,[]);X("ouvrirPreparerPlat();_plat.nom='Test';_plat.parts=2;_plat.ings=[{id:'po',name:'Aiguillettes de poulet',qty:300},{id:null,name:'Spéculoos',qty:50,m100:{kcal:480,prot:6,gluc:70,lip:19}}]");
  sb.document.getElementById('plat-nom').value='Test';await enregistrer();
  const p=Object.values(S.inv).flat().find(i=>i.plat&&i.name==='Test');
  eq(p.plat.ings[1].m100.kcal,480);eq(p.plat.ings[0].m100,undefined,'stock : pas de macros recopiees :');
});

(async()=>{for(const [n,f] of tests){try{await f();pass++;console.log('  ok  '+n);}catch(e){fail++;console.log('  KO  '+n+' -> '+e.message);}}
console.log('---- '+pass+' ok, '+fail+' KO');})();
