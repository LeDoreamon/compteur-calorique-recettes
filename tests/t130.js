// « Modifier le repas » : ingredients ranges par provenance (17/12/2026, idee de Liam, maquette validee)
const {sb,docEl}=require('./sb.js');
const vm=require('vm');
let pass=0,fail=0;
function t(n,f){try{f();console.log('  ok  '+n);pass++;}catch(e){console.log('  KO  '+n+' -> '+e.message);fail++;}}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
const X=c=>vm.runInContext(c,sb);
const S=sb.S;
const J=X('S.today');
const prepa=()=>{
  S.inv={frigo:[{id:'oeufs',name:'Oeufs',qty:12,unit:'pcs',macPiece:{kcal:72,prot:6,gluc:0,lip:5}}],
    congelateur:[{id:'aig',name:'Aiguillettes de poulet',qty:600,unit:'g',mac100:{kcal:110,prot:23,gluc:0,lip:2}}],
    placards:[{id:'riz',name:'Riz Oiseaux Célestes',qty:1000,unit:'g',mac100:{kcal:350,prot:7,gluc:78,lip:1}},
      {id:'tomate',name:'Tubes sauce tomate',qty:300,unit:'g',mac100:{kcal:75,prot:3,gluc:12,lip:1}}],
    epices:[{id:'sel',name:'Sel Herbamare',qty:200,unit:'g',mac100:{kcal:20,prot:0,gluc:4,lip:0}},
      {id:'ail',name:'Ail en poudre',qty:50,unit:'g',mac100:{kcal:340,prot:17,gluc:63,lip:1}},
      {id:'miel',name:'Miel liquide',qty:250,unit:'g',mac100:{kcal:320,prot:0,gluc:80,lip:0}}]};
  S.dayMeals={};S.displayDate=J;
  S.dayMeals[J]=[{rid:'x_poulet',name:'Sweet Honey chicken',slot:'lunch',macros:{kcal:1100,prot:84,gluc:130,lip:26},ings:[
    {id:'aig',n:'Aiguillettes de poulet',name:'Aiguillettes de poulet',qty:200,unit:'g'},
    {id:null,n:'Sauce soja sucrée',name:'Sauce soja sucrée',qty:50,unit:'ml',src:'ia',kcal:130,prot:2,gluc:30,lip:0},
    {id:'miel',n:'Miel liquide',name:'Miel liquide',qty:20,unit:'g'},
    {id:'riz',n:'Riz Oiseaux Célestes',name:'Riz Oiseaux Célestes',qty:100,unit:'g'},
    {id:'ail',n:'Ail en poudre',name:'Ail en poudre',qty:5,unit:'g'},
    {id:'sel',n:'Sel Herbamare',name:'Sel Herbamare',qty:5,unit:'g'},
    {id:'tomate',n:'Tubes sauce tomate',name:'Tubes sauce tomate',qty:20,unit:'g'},
    {id:'oeufs',n:'Oeufs',name:'Oeufs',qty:4,unit:'pcs'}]}];
};
const ouvrir=()=>{X("openEditMeal('"+J+"',0)");return docEl('em-ings-list').innerHTML;};
const noms=()=>X('_emRows').map(r=>r.name).join(' | ');
const titres=h=>(h.match(/<div class="em-grp"[^>]*>(?:(?!<\/div>)[^])*<\/div>/g)||[]).map(s=>s.replace(/<[^>]+>/g,'').replace(/^[^A-Za-zÀ-ÿ]+/,'').trim());
const q=id=>{let r;Object.values(S.inv).forEach(a=>a.forEach(i=>{if(i.id===id)r=i.qty;}));return r;};

console.log('\n=== XC. « Modifier le repas » : ingredients ranges par provenance ===');
t('*** ordre des onglets de l\'inventaire, puis hors inventaire ; alphabetique dans chaque groupe ***',()=>{
  prepa();ouvrir();
  eq(noms(),'Oeufs | Aiguillettes de poulet | Riz Oiseaux Célestes | Tubes sauce tomate | Ail en poudre | Miel liquide | Sel Herbamare | Sauce soja sucrée');
});
t('*** un titre par rangement present, dans le meme ordre ***',()=>{
  prepa();const h=ouvrir();eq(titres(h).join(','),'Frigo,Congélateur,Placards,Épices,Hors inventaire');
  S.dayMeals[J][0].ings=S.dayMeals[J][0].ings.filter(g=>g.id==='riz'||g.id==='sel');
  eq(titres(ouvrir()).join(','),'Placards,Épices','seulement les rangements presents :');
});
t('nom a la couleur du rangement, comme dans les recettes ; ligne estimee inchangee (◇, sans pastille)',()=>{
  prepa();const h=ouvrir();
  if(!/<span class="ing-hl ing-congelateur"[^>]*>Aiguillettes de poulet<\/span>/.test(h))throw new Error('pastille congelateur');
  if(!/<span class="ing-hl ing-epices"[^>]*>Sel Herbamare<\/span>/.test(h))throw new Error('pastille epices');
  if(/ing-hl[^"]*"[^>]*>Sauce soja sucrée/.test(h))throw new Error('ligne estimee en pastille');
  if(!/\u25C7<\/span><span[^>]*>Sauce soja sucrée/.test(h))throw new Error('losange de la ligne estimee');
});
t('article recree depuis (nouvel identifiant, meme nom) : retrouve par son nom ; article disparu : hors inventaire',()=>{
  prepa();S.inv.placards[0].id='riz_neuf';S.dayMeals[J][0].ings.push({id:'truffe',n:'Truffe',name:'Truffe',qty:5,unit:'g'});
  ouvrir();const rows=X('_emRows');
  eq(rows.find(r=>r.name==='Riz Oiseaux Célestes')._cat,'placards');eq(rows.find(r=>r.name==='Truffe')._cat,'hors');
});
t('*** un ingredient ajoute se range dans son groupe ***',()=>{
  prepa();S.inv.frigo.push({id:'creme',name:'Crème légère',qty:200,unit:'ml',mac100:{kcal:120,prot:3,gluc:4,lip:10}});ouvrir();
  X('emAddIngredient()');docEl('em-ing-sel').value='creme';docEl('em-ing-newqty').value='30';X('emConfirmAdd()');
  eq(noms().split(' | ').slice(0,2).join(' | '),'Crème légère | Oeufs','frigo, ordre alphabetique :');
  if(titres(docEl('em-ings-list').innerHTML)[0]!=='Frigo')throw new Error('titre');
});
t('*** apres le tri, chaque quantite saisie va au bon article ; le rangement n\'est pas enregistre dans le repas ***',()=>{
  prepa();ouvrir();
  const i=X('_emRows').findIndex(r=>r.id==='riz');docEl('em-ing-'+i).value='150';
  X("_emMoment='lunch';saveEditMeal()");
  eq(q('riz'),950,'50 g de riz en plus');eq(q('aig'),600,'poulet intact');eq(q('oeufs'),12,'oeufs intacts');
  const m=S.dayMeals[J][0];eq(m.ings.find(g=>g.id==='riz').qty,150);
  if(m.ings.some(g=>'_cat' in g))throw new Error('_cat enregistre');
  eq(m.ings.length,8,'toutes les lignes gardees');
});

console.log('---- '+pass+' ok, '+fail+' KO');
