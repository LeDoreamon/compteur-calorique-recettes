const {sb,docEl}=require('./sb.js');
const vm=require('vm');
let pass=0,fail=0;const tests=[];
function t(n,f){tests.push([n,f]);}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
const X=c=>vm.runInContext(c,sb);
const INV=require('./data/inv.json');const fr=[];
Object.values(INV).forEach(it=>{const o={id:it.id,name:it.n,unit:it.u,qty:(it.q===-1?null:it.q),mac100:it.m?{kcal:it.m[0],prot:it.m[1],gluc:it.m[2],lip:it.m[3]}:null};if(it.piece)o.macPiece={kcal:it.piece[0],prot:it.piece[1],gluc:it.piece[2],lip:it.piece[3]};if(it.pieceG)o.pieceG=it.pieceG;fr.push(o);});
const remettre=()=>{sb.S.inv={frigo:fr.map(o=>Object.assign({},o)),placards:[],congelateur:[],epices:[]};};remettre();
const R=id=>sb.RCP.find(r=>r.id===id);
const etapes=r=>{const g=X('_ingRecette')(r);return (r.steps||[]).map(s=>X('_etapeSurlignee')(g,s));};
const lisible=h=>h.replace(/<mark class="ing-hl(?: ing-[a-z]+)?">/g,'[').replace(/<\/mark>/g,']');
const N=s=>X('_ingNorm')(s).n.replace(/[^a-z0-9]+/g,' ').trim();
console.log('\n=== LI. Ingredients surlignes dans les etapes ===');
t('*** catalogue : chaque ingredient est surligne au moins une fois ***',()=>{
  const manque=[];
  sb.RCP.filter(r=>r.profile==='liam'&&r.slots&&r.slots.length).forEach(r=>{
    const g=X('_ingRecette')(r),html=etapes(r).join(' ');
    const marks=[...html.matchAll(/<mark class="ing-hl(?: ing-[a-z]+)?">([^<]*)<\/mark>/g)].map(m=>N(m[1]));
    g.forEach(x=>{if(!marks.some(m=>m===N(x.nom)||x.morceaux.some(k=>m.indexOf(k)===0)))manque.push(r.id+' : '+x.nom);});
  });
  if(manque.length)throw new Error(manque.join(' | '));
});
t('*** le nom exact de la fiche remplace la mention ***',()=>{
  const e=etapes(R('liam_v6_omelette_jambon')).map(lisible);
  eq(e[0],"Poêler 75 g de [jambon blanc] en dés avec 50 g d'[oignons émincés], 4 min.");   /* 28/11/2026 : allumettes de jambon epuisees, des de jambon ; le nom entier sert de repere meme s'il commence par « des » */
  eq(e[2],"À mi-cuisson, déposer 40 g de [St Morêt léger] au centre.");
});
t('*** nom qui commence par un petit mot (« Des de jambon ») : reconnu en entier, meme a cote d\'un autre jambon ***',()=>{
  const e=etapes({id:'x',used:[{id:'cx_mwz39n3i',n:'Des de jambon',qty:75},{id:'cx_ms8yaett',n:'Jambon de poulet',qty:60}],steps:["Alterner 75 g de dés de jambon et 60 g de jambon de poulet en lanières."]}).map(lisible);
  eq(e[0],'Alterner 75 g de [des de jambon] et 60 g de [jambon de poulet] en lanières.');
});
t('*** « fromage blanc 0% » : pas de « 0%% » ; « un plan fariné » n\'est pas la farine (02/01/2027) ***',()=>{
  const u=[{id:'zz1',n:'fromage blanc 0%',qty:60},{id:'zz2',n:'Farine',qty:60}];
  const e=etapes({id:'x',used:u,steps:['Mélanger 60 g de farine et 60 g de fromage blanc 0 % avec du sel.','Étaler sur un plan fariné.','Ajouter la farine sur le plan fariné, puis le fromage blanc 0%.']}).map(lisible);
  eq(e[0],'Mélanger 60 g de [farine] et 60 g de [fromage blanc 0%] avec du sel.');eq(e[1],'Étaler sur un plan fariné.');eq(e[2],'Ajouter la [farine] sur le plan fariné, puis le [fromage blanc 0%].');
  const tout=sb.RCP.filter(r=>r.profile==='liam'&&(r.slots||[]).length).map(r=>etapes(r).join(' ').replace(/<[^>]*>/g,'')).join(' ');if(/%\s?%/.test(tout))throw new Error('%% dans le catalogue');
});
t('*** epices reperees : « oignons émincés » n\'appelle pas les « Oignons frits » ; une epice de la recette reste reperee ***',()=>{
  sb.S.inv.epices=[{id:'e1',name:'Oignons frits',qty:null},{id:'e2',name:'Curry',qty:null},{id:'e3',name:'Paprika',qty:null},{id:'e4',name:'Persil surgelé',qty:null}];
  const g=X('getSpicesUsedByRecipe'),n=r=>g(r).map(s=>s.name).join(',');
  eq(n({name:'Poulet',used:[{id:'zz3',n:'Oignons émincés',qty:30},{id:'e3',n:'Paprika',qty:2}],steps:["Saisir les oignons émincés avec le paprika.","Une pointe de curry."]}),'Curry,Paprika');
  eq(n({name:'Burger',used:[{id:'zz4',n:'Steak',qty:1}],steps:["Parsemer d'oignons frits."]}),'Oignons frits');
  eq(n({name:'Burger',used:[{id:'e1',n:'Oignons frits',qty:5}],steps:["Parsemer d'oignons frits."]}),'Oignons frits');remettre();
});
t('*** catalogue : le nom affiche s\'accorde avec le mot qui le precede (« le pain de aiguillettes », « le allumettes ») ***',()=>{
  const ko=[];sb.RCP.filter(r=>r.profile==='liam'&&(r.slots||[]).length).forEach(r=>etapes(r).map(lisible).forEach((s,i)=>{
    for(const x of s.matchAll(/(?:^|[\s'’(])(de|du|le|la|au|un|une|ce|cette) \[([^\]]+)\]/gi)){const a=x[1].toLowerCase(),voy=/^([aeiouéèêœ]|huile|herbe)/i.test(x[2]);
      if(voy&&/^(de|le|la|du|au|ce)$/.test(a)||a!=='de'&&/^[^\s]+s\b/.test(x[2]))ko.push(r.id+' '+(i+1)+' : '+x[0].trim());}}));
  if(ko.length)throw new Error(ko.join(' | '));
});
t('*** aucun reste du texte d\'origine apres le nom (huile d\'olive, flocons d\'avoine, pates 21 g) ***',()=>{
  const tout=['liam_v6_mozza_tomates','liam_v6_avoine_fraises','liam_v6_boulettes_puree','liam_v6_poulet_pane_maison'].map(id=>etapes(R(id)).map(lisible).join(' | ')).join(' || ');
  ["] d'olive","] d'avoine","] g de protéines","sauce [Honey","]-"].forEach(x=>{if(tout.indexOf(x)>=0)throw new Error('reste : '+x+' dans '+tout);});
});
t('*** « riz » va au riz, pas au vinaigre de riz ***',()=>{
  const e=etapes(R('liam_v8_poulet_chili_doux')).map(lisible).join(' | ');
  if(e.indexOf('[Riz Oiseaux Célestes]')<0||e.indexOf('[vinaigre de riz]')<0)throw new Error(e);
});
t('mention au singulier : le mot du texte reste (1 œuf), surligne',()=>{const e=lisible(etapes(R('liam_v6_ramen_poulet'))[1]);if(e.indexOf('Pocher 1 [œuf]')<0)throw new Error(e);});
t('nom propre : majuscules gardees ; nom commun : minuscule en milieu de phrase',()=>{
  const e=etapes(R('liam_v8_pates_poulet_parmesan')).map(lisible).join(' | ');
  if(e.indexOf('[Parmigiano Reggiano]')<0||e.indexOf('de [pâtes complètes]')<0)throw new Error(e);
});
t('*** le nom suit l\'inventaire : article renomme = nouveau nom dans les etapes ***',()=>{
  const it=sb.S.inv.frigo.find(o=>o.id==='cx_ms8y6yk4');it.name='Saumon frais Label Rouge';
  try{const e=etapes(R('liam_v6_saumon_riz')).map(lisible).join(' | ');if(e.indexOf('[Saumon frais Label Rouge]')<0)throw new Error(e);}finally{remettre();}
});
t('*** recette perso : les passages entre crochets sont surlignes (mode crochets : t94) ***',()=>{
  const r={id:'cust_x',custom:true,steps:['Poêler le [saumon] 4 min.','Ajouter le [St Morêt] et les tomates cerises crues.'],used:[{id:'cx_ms8y6yk4',n:'Saumon',qty:120},{id:'cx_ms8yjwau',n:'St Morêt léger',qty:30},{id:'cx_ms8z08jd',n:'Tomates cerises',qty:100}]};
  const g=X('_ingRecette')(r),e=r.steps.map(x=>lisible(X('_etapeSurlignee')(g,x,true))).join(' | ');
  eq(e,'Poêler le [saumon] 4 min. | Ajouter le [St Morêt léger] et les tomates cerises crues.','sans crochets = texte');
});
t('*** affichage : les etapes de la carte depliee sont surlignees ***',()=>{
  X("S.openRec='liam_v6_omelette_jambon'");const h=X("renderCard(RCP.find(function(r){return r.id==='liam_v6_omelette_jambon'}))");X('S.openRec=null');
  if(!/<mark class="ing-hl(?: ing-[a-z]+)?">St Morêt léger<\/mark>/.test(h))throw new Error('pas de surlignage');
});
t('*** editeur perso : toucher un ingredient insere son nom complet a l\'emplacement du curseur ***',()=>{
  X("openCustRec(null,{name:'Test',rows:[{id:'cx_ms8yjwau',name:'St Morêt léger',qty:30}]})");
  if(docEl('cr-inserer').innerHTML.indexOf('crInsererIng(0)')<0)throw new Error('pastilles absentes');
  const ta=docEl('cr-steps');ta.value='Tartiner le pain.';ta.selectionStart=ta.selectionEnd=9;   /* apres « Tartiner » */
  X('crInsererIng(0)');eq(ta.value,'Tartiner [St Morêt léger] le pain.');   /* entre crochets (11/10/2026) */
  X('closeCustRec()');
});
t('sans ingredient : texte inchange',()=>{eq(X("_etapeSurlignee([],'Cuire 5 min.')"),'Cuire 5 min.');});
(async()=>{for(const [n,f] of tests){try{await f();pass++;console.log('  ok  '+n);}catch(e){fail++;console.log('  KO  '+n+' : '+e.message);}}
console.log('---- '+pass+' ok, '+fail+' KO');})();
