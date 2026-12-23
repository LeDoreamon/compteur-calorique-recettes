const {sb,reg,docEl}=require('./sb.js');
const fs=require('fs');
let pass=0,fail=0;
function t(n,f){try{f();console.log('  ok  '+n);pass++;}catch(e){console.log('  KO  '+n+' -> '+e.message);fail++;}}
function eq(a,b,m){if(String(a)!==String(b))throw new Error((m||'')+' attendu '+b+' obtenu '+a);}
const S=sb.S,G=n=>sb[n]||sb.window[n];
const src=fs.readFileSync('index.html','utf8');

console.log('\n=== EZ. Stockage des photos ===');
t('*** les photos vivent hors de l\'etat principal ***',()=>{
  const i=src.indexOf('var payload=JSON.stringify({');
  const b=src.slice(i,i+1400);
  if(/PHOTOS/.test(b))throw new Error('les photos partent avec l\'etat a chaque enregistrement');
});
t('*** elles ont leur propre noeud ***',()=>{
  if(!/ACTIVE_PROFILE\+'\/photos/.test(src))throw new Error('aucun noeud dedie');
});
t('la cle de photo est assainie',()=>{
  const i=src.indexOf('function photoRecette');
  if(!/_cleFB\(id\)/.test(src.slice(i,i+160)))throw new Error('cle brute');
});
t('une photo absente renvoie null',()=>{
  eq(G('photoRecette')('inexistante'),null);
});
t('une photo posee est retrouvee',()=>{
  sb.window.PHOTOS={'liam_v6_poulet_riz_soja':'data:image/jpeg;base64,AAA'};
  eq(G('photoRecette')('liam_v6_poulet_riz_soja'),'data:image/jpeg;base64,AAA');
  sb.window.PHOTOS={};
});

console.log('\n=== FA. Vignette par defaut ===');
const VIG=n=>G('_carteRecette')({id:'v',name:n||''},{kcal:1,prot:1});
t('*** une recette sans photo recoit une assiette dessinee sur un fond uni ***',()=>{
  const v=VIG('Poulet curry-coco & riz');
  if(!/class="k-assiette" style="background:#[0-9a-f]{6}/i.test(v)&&!/class="k-assiette" style="background:var\(/.test(v))throw new Error('pas de fond : '+v.slice(0,200));
  if(/undefined|NaN/.test(v))throw new Error(v.slice(0,120));
});
t('la vignette est stable pour un meme nom',()=>{
  const a=VIG('Test');
  const b=VIG('Test');
  eq(a,b,'deux rendus differents pour le meme nom');
});
t('deux plats differents donnent deux dessins differents',()=>{
  const a=VIG('Poulet');
  const b=VIG('Saumon');
  if(a===b)throw new Error('dessins identiques');
});
t('*** la vignette contient une illustration SVG ***',()=>{
  const v=VIG('Pâtes au thon');
  if(!/<svg viewBox="0 0 100 100"/.test(v))throw new Error('pas de svg');
});
t('un nom inconnu recoit une assiette neutre',()=>{
  const v=VIG('Truc bidule');
  if(!/<svg/.test(v)||/undefined|NaN/.test(v))throw new Error('pas de repli');
});
t('un nom vide ne casse rien',()=>{
  const v=VIG('');
  if(/undefined|NaN/.test(v))throw new Error(v.slice(0,100));
});

console.log('\n=== FB. Affichage dans les recettes ===');
t('*** la carte de la liste porte son assiette, avec l\'etoile du favori ***',()=>{
  const r=sb.RCP.find(x=>x.id&&x.name);const h=G('_carteListe')(r);
  if(!/class="k-assiette"/.test(h)||!/<svg|<img/.test(h))throw new Error('vignette absente de la carte');
  if(!/data-action="toggle-fav"/.test(h))throw new Error('etoile');
});
t('*** la recette ouverte montre l\'assiette en grand, sur toute la largeur ***',()=>{
  const r=sb.RCP.find(x=>x.id&&x.name);const h=G('renderCard')(r);
  if(!/class="k-haut" style="background:/.test(h)||!/<span class="k-plat"><svg/.test(h))throw new Error('grande image absente');
});
t('*** le bouton photo n\'apparait qu\'une fois depliee ***',()=>{
  const iBody=src.indexOf('class="rbody');
  const iBtn=src.indexOf('choisirPhotoRecette(');
  if(iBtn<0)throw new Error('bouton absent');
  if(iBtn<iBody)throw new Error('bouton present dans l\'en-tete replie');
});
t('photo et favori se touchent sans refermer la recette',()=>{
  const r=sb.RCP.find(x=>x.id&&x.name);const h=G('renderCard')(r);
  if(h.indexOf("onclick=\"choisirPhotoRecette('"+r.id+"')\"")<0)throw new Error('photo');
  eq((h.match(/data-action="fermer-recette"/g)||[]).length,1);
});
t('le retrait n\'est propose que s\'il y a une photo a soi',()=>{
  const r=sb.RCP.find(x=>x.id&&x.name&&!x.custom&&!x.ai);
  if(/retirerPhotoRecette/.test(G('_actionsRecette')(r,'data:x')))throw new Error('retrait propose sans photo a soi');
  require('vm').runInContext('PHOTOS['+JSON.stringify(G('_cleFB')(r.id))+']="data:image/png;base64,AA"',sb);
  if(!/retirerPhotoRecette/.test(G('_actionsRecette')(r,'data:x')))throw new Error('retrait absent');
  require('vm').runInContext('delete PHOTOS['+JSON.stringify(G('_cleFB')(r.id))+']',sb);
});
t('le retrait demande confirmation',()=>{
  const i=src.indexOf('function retirerPhotoRecette');
  if(!/_confirmer\(/.test(src.slice(i,i+160)))throw new Error('aucune confirmation');
});

console.log('\n=== FC. Traitement de l\'image ===');
t('*** l\'image est redimensionnee avant stockage ***',()=>{
  const i=src.indexOf('function _photoVersDataUrl');
  const b=src.slice(i,i+800);
  if(!/L=(L0\|\|)?480/.test(b))throw new Error('pas de redimensionnement');
  if(!/toDataURL\('image\/jpeg',(q0\|\|)?0\.72\)/.test(b))throw new Error('pas de compression');
});
t('les erreurs de lecture sont traitees',()=>{
  const i=src.indexOf('function _photoVersDataUrl');
  const b=src.slice(i,i+900);
  if(!/img\.onerror/.test(b))throw new Error('image illisible non geree');
  if(!/fr\.onerror/.test(b))throw new Error('fichier illisible non gere');
});
t('le champ de fichier est hors du contenu re-rendu',()=>{
  const iInp=src.indexOf('id="photo-recette-input"');
  const iRoot=src.indexOf('<div id="root"');
  if(iInp<0)throw new Error('champ absent');
  if(iInp>iRoot)throw new Error('champ dans #root, detruit a chaque rendu');
});
t('il n\'accepte que des images',()=>{
  const i=src.indexOf('id="photo-recette-input"');
  if(!/accept="image\/\*"/.test(src.slice(i,i+120)))throw new Error('filtre absent');
});
console.log('\n---- '+pass+' ok, '+fail+' KO ----');
