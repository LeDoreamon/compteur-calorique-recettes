# Tests Dorayaki

Ces fichiers ne font pas partie de l'application : ils ne sont jamais chargés par
`index.html` et le navigateur ne les voit pas. Ils vivent ici pour être rejoués
au début d'une session de développement.

## Lancer

```bash
bash tests/run.sh
```

Prérequis : `node` et `python3`, et `index.html` à la racine.

Toutes les suites `tN.js` sont jouées dans l'ordre numérique ; le script sort en erreur si un test échoue ou si une suite plante. La même commande tourne sur GitHub à chaque PR (`.github/workflows/tests.yml`).

## Ce que contient chaque suite

| Fichier | Couvre |
|---|---|
| `sb.js` | Bac à sable : faux DOM, `Date` figée à midi (garde nocturne), Firebase neutralisé |
| `t2.js` | Cohérence des macros entre le sélecteur d'inventaire et le repas enregistré |
| `t3.js` | `itemMealMacros` sur tous les cas d'unité, rendu des onglets, équilibre des balises |
| `t4.js` | Entrée « Composer depuis mon inventaire », suggestions IA, déduction du stock |
| `t5.js` | Pied du sélecteur : quatre macros, formatage français |
| `t6.js` | Audit large : dates, totaux, inventaire, recettes, parsing, migration d'état |
| `t7.js` | Recettes contre l'inventaire par défaut |
| `t8.js` | Rafraîchissement du jour courant, `_burnSave` |
| `t9.js` | Synchronisation : réseau et `localStorage` simulés, récupération hors ligne, écritures concurrentes ; envoi partiel (PATCH multi-chemins, état final identique, reprise après échec), révision réservée par ETag (412), repli sans ETag |
| `t10.js` | Filtre des journées partielles du TDEE, Réglages, filet de restauration |
| `t11.js` | Fiche article : emballage, poids par pièce, diagnostic des quantités douteuses |
| `t12.js` | Noms de repli des ingrédients : apprentissage, `resolveInv`, survie à une fusion |
| `t13.js` | Catalogue de recettes : macros, faisabilité, cloisonnement des profils |
| `t14.js` | Trieur de recettes : critères, favoris épinglés, retrait de l’onglet DLC |
| `t15.js` | Titre automatique d’un repas composé depuis l’inventaire |
| `t16.js` | Œil sur les macros, lignes estimées hors inventaire, cloisonnement du stock |
| `t17.js` | Coach : phase de la journée, suggestion de recette, ton |
| `t18.js` | Tolérance DLC par famille de produits, garde bœuf/œuf |
| `t19.js` | Zones sûres iOS : scanner sous l’encoche, stabilité de la barre basse |
| `t20.js` | Lignes d’ingrédients : débordement flexbox, bouton de suppression |
| `t21.js` | Format des calories par ingrédient (« N kcal ») |
| `t22.js` | Déduction d’inventaire à l’ajout d’un repas, démarrage sur le profil unique |
| `t23.js` | Saisie rétroactive : le repas suit le jour affiché, bandeau d’avertissement |
| `t24.js` | Fuseau horaire par profil, conflits de synchro, appels sans définition |
| `t25.js` | Coach après saisie d’activité : message de dépense, pas de bilan alimentaire |
| `t26.js` | Libellé de quantité, emballages orphelins, jours DLC, tableaux troués Firebase |
| `t27.js` | Suggestions de rachat : écarter un article, levée automatique |
| `t28.js` | Base de saisie des macros (« valeurs pour N g ») |
| `t29.js` | Modèle multimodal Groq : migration qwen3.6 → qwen3.8 |
| `t30.js` | Barre de navigation sortie du contenu re-rendu |
| `t31.js` | Fenêtre d’explication des macros : ventilation par repas + texte |
| `t32.js` | Lignes estimées : nom corrigeable, recalcul par ligne, suppression |
| `t33.js` | Modaux défilables et zones sûres, ajout d’article depuis le haut |
| `t34.js` | Fusion à l’ajout : dates de péremption, quantités, doublons |
| `t35.js` | Levée d’ambiguïté entre articles aux noms voisins |
| `t36.js` | Noms voisins dont un seul est en stock |
| `t37.js` | Confirmation de fermeture seulement après une saisie réelle |
| `t38.js` | Renommage d’un article : cohérence des références et collisions |
| `t39.js` | Mode « par pièce » : un seul champ « Poids d’une unité » (23/12/2026 : le second était écrasé à l’enregistrement), affiché vide si le poids est inconnu, valeurs pour 100 g recalculées, écrasement par l’unité |
| `t40.js` | Clés Firebase : caractères interdits, assainissement du payload |
| `t41.js` | Moments de la journée : liseré, correction après coup, icônes |
| `t42.js` | Photos de recettes : stockage séparé, vignette, ajout manuel |
| `t43.js` | Page d’accueil : ordre des repas, repas sauté plus proposé une fois son heure passée, suggestions, activité du jour |
| `t44.js` | Cascade d’images, vérification des liens, badge de synchro |
| `t45.js` | Seuil de pas habituels : seul l’écart au-dessus de la routine compte |
| `t46.js` | Audit : neutralisation des entrées, code mort, secrets, rendu de tous les écrans |
| `t47.js` | Sauvegarde complète (état, dépense, photos) et restauration |
| `t48.js` | Comptes : connexion, session, rattachement, inscription, profil, cibles |
| `t49.js` | Séances du programme de musculation dans la saisie de dépense |
| `t50.js` | Illustrations des recettes : aliments lus dans le nom et les ingrédients, dessin qui correspond |
| `t51.js` | Restauration d’une sauvegarde d’un autre profil, produits OpenFoodFacts, déconnexion, session révoquée ailleurs, budgets des appels IA |
| `t52.js` | Clé Groq à la reconnexion sur un autre compte, réponse IA vide, refus du jeton de session |
| `t53.js` | Retrait d’un repas sans question, avec « Annuler » (stock rendu puis repris à l’identique, place gardée), service worker (délai de 6 s, erreurs serveur, hors ligne) |
| `t54.js` | Fenêtres de dialogue maison (file d’attente, texte non interprété, Échap, champ date gardé seulement sur « OK »), plus de fenêtres système, lisibilité (tailles, contraste) |
| `t55.js` | Bouton + et volet d’ajout, repas habituels, cible conseillée par étapes de 300 kcal, barre « Reste » de Recettes |
| `t56.js` | Dessert « autre » : analyse par Groq (plus d’appel Anthropic), réponse neutralisée |
| `t57.js` | Calendrier du mois : état des journées (cible, dessus, dessous, incomplète), navigation, détail d’un jour |
| `t58.js` | Mensurations (saisie, écarts, synchro) et photos de progression (chemins séparés, comparaison, export/import) |
| `t59.js` | Analyse IA d’un repas : réponse lue par extractJSON (neutralisée), réponse vide |
| `t60.js` | Fibres : table par familles, articles, recettes, repas, barre et explication, saisie (fiche, ajout, IA, OpenFoodFacts) |
| `t61.js` | Coach : trois objectifs (sèche, maintien, prise), moyennes sur journées complètes, dépassement hebdomadaire (« au-dessus de ta cible », jamais « surplus »), phrase du coach et tuile « Calories/j » sur la même règle (5 %, cas 2430 pour 2310), période des déficits (7 j / cette semaine), tuile « Protéines/j » orange comme l'alerte du coach, poids à la virgule et « Tendance (moyenne 7 j) », conseils TDEE par objectif |
| `t62.js` | Activité selon l’objectif (cible du jour), seuil unique des protéines (95 %), tuile Déficit/Reste, fibres dans le coach, bilan de la semaine |
| `t63.js` | Carte « Ta journée » de l’accueil : message selon le moment (cap, point d’étape, bilan), chiffres, activité |
| `t64.js` | Fibres de l’inventaire remplies une fois par article (`FIBRES_INVENTAIRE`, `S.fibInv`), bouton de déconnexion à gauche |
| `t65.js` | Inscription : étape facultative de la clé Groq (explications, format, passer l’étape, clé d’un autre compte effacée) |
| `t66.js` | Audit de clarté du 26/09 : libellés sans jargon, build dans les Réglages, export unique, couleurs de la tendance alignées sur le calendrier, pas préremplis |
| `t67.js` | Plats maison : préparation (stock déduit, parts, poids estimé, IA hors stock), manger en parts ou en grammes, jamais aux courses ni au diagnostic, retrait 3 jours après la fin |
| `t68.js` | Courses façon Rappels : cocher = panier masqué, afficher/masquer les cochés, valider (achetés dans leur rayon + À ranger), racheter en décochant, effacer, migration des anciens « Déjà achetés » |
| `t69.js` | Photo d’un repas : choix inventaire / hors inventaire avant l’appareil ; fiche article : scanner un code-barres pour importer les macros (100 g ou par pièce) |
| `t70.js` | Recettes IA et perso du compte visibles (`recetteVisible` accepte `ACTIVE_PROFILE`), catalogue d’un autre profil masqué |
| `t71.js` | Recettes IA incohérentes écartées (ingrédient non utilisé, aliment cité absent, omelette sans œufs, whey cuite, identifiant contredit par le nom), sans faux positif sur le catalogue |
| `t72.js` | Photos via Gemini (clé facultative, repli Groq, alias si modèle retiré), clé jamais exportée et effacée à la déconnexion, inscription « deux services », recettes sur gpt-oss-120b avec repli 20b |
| `t73.js` | Audit ergonomie du 03/10 : Bilan sans doublons, moyenne d'activité dès 3 jours, Courses rayon « Auto » et 🧾 dans la fiche, inventaire compact, pastille « à consommer » vers l'inventaire ; fenêtre « Quoi de neuf » une fois par appareil après chaque build |
| `t74.js` | Photo : Gemini saturé (503) → Flash-Lite avant Groq ; erreurs dans un encadré visible ; Groq « Request too large » → image réduite et renvoyée une fois ; les deux IA en échec → raison de chacune en clair (clé Gemini refusée, quota), sans identifiant d'organisation |
| `t75.js` | Pas et activités selon le poids du jour (activités IA et repli nets du repos) ; Courses 🧾 article par article (ancien réglage par rayon reporté) ; programme de séances par compte (reprise du mien une fois, neutralisé, éditeur, intensité par IA, ajout à la journée) |
| `t76.js` | Ranger les courses et « Recharger ce stock » (date limite, macros importées, unités) : article déjà en stock (même épuisé, lien `invId` ou même nom) → quantité ajoutée, macros gardées, sans doublon ; date limite ; articles au nom proche proposés ; fusion inter-catégories de même unité ; plats maison exclus |
| `t77.js` | « Presque fini » jugé par rapport au stock après le dernier rachat (`plein`, `_majPleins`) : quart restant et moins d'un emballage ; référence initiale compatible avec l'ancienne règle |
| `t78.js` | Corrections ponctuelles de mon inventaire du 04/10 (`_corrigerInventaire1004`, `S.invFix1004`) : steaks à 5 %, parmesan en double ; une seule fois, valeurs déjà modifiées respectées |
| `t79.js` | Parcours nouvel utilisateur (06/10) : poids visé → objectif du Bilan (et inversement), poids déclaré = première pesée, un seul message sans IA, « stock utilisé » à Non si l'inventaire est vide |
| `t80.js` | Nutrition : portions sèche (catalogue ≤ 700 kcal par plat, consigne IA) ; protéines par repas (repas principal < 25 g en orange, conseil < 20 g) ; journées trop basses (2 sur 3 sous 1 500 / 1 200 kcal, hors oublis de saisie) ; rappel de pesée sur l'accueil (dernière pesée ≥ 2 jours ou aucune, « Plus tard » pour la journée) ; produits très transformés (NOVA 4 d'OpenFoodFacts gardé au scan : fiche, ajout, courses → à ranger → inventaire ; badge et explication) |
| `t81.js` | Ergonomie : accroche, cibles expliquées (dépense, écart, rythme, date), « Perte de poids » hors de mon compte, écrans vides (inventaire, courses, Bilan, recettes), parcours sans IA (menu +, fenêtre d'ajout), déconnexion dans les Réglages, onglet « Repas » |
| `t82.js` | Tutoriel : sept étapes (étal, bouton +, point du coach, stock, courses, bilan, réglages), exemples sans toucher aux données, Précédent, Passer, élément absent sauté |
| `t83.js` | Journal d'erreurs : secrets masqués, rafales regroupées, 30 entrées max, rapport (build, IA, ordre, sans clé), échecs de synchro et d'IA notés, boutons des Réglages, repli si la copie échoue |
| `t84.js` | Rangement des données : repas libres sans recette cachée (migration, totaux inchangés), volume constant, archive des mois de plus de 3 mois (écriture, échec, fusion, chargement à la demande neutralisé), filet écrit avant, hors ligne, export avec les mois archivés |
| `t85.js` | Version du format : état sans version, migrations ordonnées et jouées une fois, arrêt sur une migration qui plante, état d'une version plus récente (alerte, aucune écriture), levée au changement de compte |
| `t86.js` | Clés IA hors de l'état : plus dans l'état enregistré, migration (nœud `cles`, sauvegardes et filet purgés), nœud qui fait foi (suppression propagée), Réglages, hors session |
| `t87.js` | Ingrédients surlignés dans les étapes : tout le catalogue couvert, nom exact de la fiche, pas de reste du texte, « riz » ≠ vinaigre de riz, singulier, majuscules, renommage suivi, recettes perso, carte dépliée, insertion dans l'éditeur |
| `t88.js` | Découpage : `catalogue.js` chargé avant le script, version = build (mise à jour par `publier.py`), données seules, plus de doublon dans `index.html`, page « Recharger » si le fichier manque |
| `t89.js` | Rendu plus léger : mots-clés des voisins à zéro calculés une fois par article, un seul formateur de date par fuseau (bon jour après changement), date limite toujours repérée ; chaque `data-action` a son traitement et aucun traitement n'est orphelin |
| `t90.js` | Audit du 11/10/2026 : aucune saisie hors ligne perdue ou écrasée en silence entre appareils (question, mise de côté dans le filet), aucun compte anonyme ni lecture sans session, déconnexion qui efface l'appareil, identifiants et clés de jour piégés neutralisés, noms échappés dans les `onclick`, mots vides de l'IA, liens `noopener`, libellés du filet |
| `t91.js` | Adresses techniques en `.invalid` (nouveaux comptes, une seule tentative de connexion, plus aucun essai sur l'ancien domaine depuis le 18/10/2026) et « Supprimer mon compte » (Annuler, mot de passe faux, ordre données → compte, appareil vidé, aucun enregistrement après, échecs sans perte, autre compte) |
| `t92.js` | Politique de sécurité du contenu : présente avant le premier script, sans `unsafe-eval` ni plugin, chaque service appelé par `fetch()` autorisé et rien de plus, images Wikimedia/`data:`/`blob:`, lecteur de codes-barres sans évaluation de code |
| `t93.js` | Photos de recettes jamais cassées : liens Wikimedia en largeur standard, repli `onerror` sur la carte, la recette dépliée et l'accueil, lien en échec écarté (un seul rendu), photo de l'utilisateur masquée sans boucle ; message de fin de suppression du compte |
| `t94.js` | Recettes perso : seuls les passages entre crochets sont des ingrédients (« la sauce » reste du texte), affichage de la carte, éditeur ; repérage automatique sans faux amis (sauce, pâte, « gnocchis à sec ») ; conversion unique des recettes perso existantes (migration 2) ; recette perso modifiée ou supprimée ailleurs à jour après un rechargement |
| `t95.js` | Portions selon l'objectif : 550-700 kcal gardés en perte de poids, consigne calculée depuis la cible en prise de masse et en maintien ; en prise de masse, portion agrandie proposée (×1,4) à côté des boutons habituels, quantités ajustées et pièces arrondies, comptée en entier le jour même ; ×2 inchangé |
| `t96.js` | Ouverture de l'appli : « Quoi de neuf » marqué vu seulement une fois fermé, plus de rechargement d'office au changement de service worker, bandeau seulement pour une version plus récente, rechargement au clic après enregistrement, le service worker donne sa version |
| `t97.js` | Marge du jour = cible + activité − mangé, sans estimation de dépense (17/10/2026) : couleurs avec ou sans activité ; affichée dès que des pas sont saisis, même sous la routine (26/10/2026) ; sèche par paliers de 5 % de la cible (bleu clair ≥ 3 paliers, vert ≥ 1, vert-jaune 0 à 1, orange jusqu'à 1 palier au-dessus, rouge au-delà ; bornes en kcal arrondies), « Pour l'instant » aujourd'hui, journée terminée sous le plancher en orange « Très bas » ; prise de masse et maintien : bleu clair dans la cible du jour (±10 %, comme le calendrier), vert en cours, orange/rouge trop ou pas assez ; affichage (activité, jour passé, cible dépassée) ; encadré sous « Copier vers », sur l'accueil, dans la barre « Reste » et le message après une activité (dépassement « ramené », sans reproche) ; marge de la semaine du Bilan (lundi → dimanche, journées complètes, 7 barres, déficit réel estimé selon les pesées, semaine très basse, maintien/prise) et dans le bilan du lundi ; cible de sèche inchangée ; « Ça rentre dans ce qu'il te reste » sur la cible de base, sans recette au-dessus du reste (5 % de tolérance), comme le bloc « ça rentre » de Repas, qui dit « Aujourd'hui » sous un autre jour |
| `t98.js` | Bulle du coach de l’onglet Jour : toujours présente, recalculée, garde le message d’une activité tant que c’est le dernier, retour en haut de Jour après un ajout, animation jouée une fois ; durée des messages d’information (7 à 20 s) |
| `t99.js` | Compte neuf sans inventaire ni repas (faux Firebase qui, comme le vrai, ne garde aucun vide) : profil et cibles du cloud repris à l'ouverture, modification du profil envoyée sans fausse question « autre appareil », reprise sur un autre appareil, mise au format jouée une seule fois, repas supprimés ailleurs bien vidés ici |
| `t100.js` | Champs Fibres des fenêtres d'ajout d'article, de fiche article et d'ajout de repas : au moins 6 px sous la grille des macros (la marge négative de « Ajouter un item » faisait chevaucher la case) |
| `t101.js` | Plats maison : ✕ rouge par plat en mode Modifier (pas hors édition), plat retiré de la carte sans toucher aux autres articles, restaurable depuis « Récemment supprimés » |
| `t102.js` | Copier un repas (seul ou le jour entier), le refaire, le supprimer : le stock bouge tout de suite, avec la même recherche que la cuisson (identifiant puis nom : un article recréé depuis est retrouvé), le même dessert (poids d'un pot), rien pour un stock illimité, un article disparu ou un repas hors inventaire |
| `t103.js` | Inventaire en mode Modifier : articles à 0 en bas de leur catégorie (ordre alphabétique par groupe), grisés mais modifiables, intitulé « Épuisés », remontée immédiate quand la quantité repasse en positif, à la main ou par +1 (et descente à 0), « présent » jamais vide, mode normal inchangé, recherche |
| `t104.js` | Inventaire en onglets : quatre onglets (compte en stock, pastille rouge), une catégorie à la fois, onglet retenu par appareil, recherche dans tout l'inventaire, onglet vide ; dates affichées à 14 jours ou moins ; mode Modifier compact (pastille de date qui ouvre une fenêtre : ouvrir puis fermer ne change rien, OK enregistre, Enlever retire ; −1/+1), date enregistrée ; « À consommer vite » (5 plus proches, +N autres, masqué en mode Modifier) ; ordre de l'écran avec le tri par DLC gardé tel quel ; quantités à la française ; icône du Frigo (frigo à une porte en SVG, distinct de l'onglet Inventaire) |
| `t105.js` | Sélecteur « Qu'as-tu utilisé ? » en onglets : une catégorie à la fois, Frigo par défaut, nombre par onglet, plats maison en tête de leur catégorie, ouverture sur l'onglet coché par l'IA sinon le dernier utilisé, pastille verte des choisis mise à jour sans redessiner la liste, « Dans ton repas » (toutes catégories, un toucher ouvre l'onglet), recherche dans tout l'inventaire, lignes choisies surlignées, quantités à la française, hauteur fixe |
| `t107.js` | Graphique du poids : périodes 7 j / 1 mois / 3 mois / Tout (« Tout » par défaut, retenue par appareil, jours exacts aujourd'hui compris, axe sur le calendrier, moyenne 7 j glissée sur les pesées d'avant, message sous 2 pesées) ; toucher la courbe = date et poids de la pesée la plus proche, un clic ailleurs ferme ; même graphique en cm pour le tour de taille |
| `t106.js` | Bouton œil des mots de passe : connexion, inscription (mot de passe et confirmation), profil, suppression du compte ; masqué par défaut, un toucher affiche, un second masque (icône, `aria-label`, `aria-pressed`) ; `type="button"`, place réservée au texte |
| `t108.js` | Suivi du jour : bandeau de la semaine (J−6 à demain, plus de flèches, jour affiché et aujourd'hui, points selon l'état du jour, toucher = ouvrir, hors fenêtre ignoré) ; une carte par moment (part 24/30/30/16 par défaut, citron au-dessus de la part, vert clair dans la part avec les protéines et seul petit mot, couleur du moment sinon, jamais de rouge, totaux avec extras, « Sans moment ») ; répartition du profil (section, total en direct, total ≠ 100 refusé, défaut non recopié, 25/35/32/8 une fois pour Liam) ; moment obligatoire (moment proposé, « + Ajouter » d'une carte, refaire un repas, plus de désélection, analyse qui garde le choix, refus avant retrait du stock, cuisson, modification) |
| `t109.js` | Ingrédients à la couleur de leur rangement : catégorie de l'article (frigo, congélateur, placards, épices, rien hors inventaire), étapes surlignées à la bonne couleur (neutre si l'article n'est plus dans l'inventaire), recettes perso à crochets, pastilles de « Ce qu'il faut » (manquant rouge et interchangeable gardent leur style, article recréé retrouvé par son nom), légende des seuls rangements présents, contraste ≥ 4,5:1 et teintes distinctes, éditeur de recette perso |
| `t110.js` | Audit du 06/11/2026 (à l'heure de Paris) : service worker (fichiers indispensables préchargés à l'installation avec le catalogue du build, installation hors ligne non bloquée, activation qui reprend de l'ancien cache ce qui manque sans vieux catalogue en double) ; saisies tapées neutralisées (repas, modification, courses, article, activité, recette perso), apostrophe gardée ; dates limites +14 j et tolérance justes au changement d'heure, date illisible ; description du manifeste |
| `t111.js` | Dates limites dans « Qu'as-tu utilisé ? » : pastille rouge sous 7 jours, orange jusqu'à 14, « Expiré », rien au-delà ou sans date, marge des œufs, plats maison, recherche, saisie sans redessiner, nom long coupé sur une ligne |
| `t112.js` | Retours du 06/11/2026 : points à corriger (deux mots en commun ou tout le nom court : « fromage blanc » ≠ « fromage râpé »), inscription par adresse e-mail obligatoire (connexion par identifiant gardée), réflexion bornée de Gemini sur une photo (et relance sans borne si refusée), recalcul d'une ligne mal reconnue (↻, fibres), favoris gardés par « Effacer les recettes IA », lien du guide PDF, plus de message aux collègues dans « Quoi de neuf », recettes IA : quota du 120b → Groq 20b avant Gemini, sans attente, et Gemini à 90 s ; « Effacer les recettes IA » : confirmation, favorites passées (ou non) dans « Mes recettes » au format perso ; génération : confirmation avant de remplacer les recettes IA hors favoris, qui ne comptent plus dans le besoin de recettes ; réponse de l'IA coupée en pleine liste : aliments complets gardés et avertissement. |
| `t113.js` | Audit du 10/11/2026 : état rechargé avec des listes vidées ailleurs (recettes perso, « Récemment supprimés » : absentes du cloud = vides ici, rien ne repart), changement d'adresse du profil (e-mail exigé, message sans console Firebase pour les autres comptes), réponse de l'IA coupée en mode « avec mon inventaire » (avertissement). |
| `t114.js` | Ajout de repas par photo : plateau de 4 photos au plus et précision, une seule analyse, budget élargi ; écran d'analyse (loupe animée dans son petit carré, IA nommée, passage à l'IA de secours, « Annuler » qui ignore la réponse tardive) ; repas gardé « pour plus tard » sans réseau (stockage local assaini, carte dans Repas, reprise, retrait seulement une fois enregistré, 3 au plus, effacé à la déconnexion). |
| `t115.js` | Recette ouverte : « Garder dans Mes recettes » (recettes IA seulement, une seule convertie), mode cuisine (étapes à cocher, verrou d'écran pris et rendu, navigateur sans verrou), photo effacée avec sa recette (IA effacée, perso supprimée, favorite épargnée) ; lignes estimées sur deux lignes. |
| `t116.js` | Repas habituels : un repas dont un article de l'inventaire est épuisé, supprimé ou insuffisant (ingrédient, extra, dessert) n'est plus proposé ; hors inventaire et stock illimité restent ; article racheté sous le même nom : le repas revient ; une seule ligne par nom (la plus récente) |
| `t117.js` | Poids supposé par l'IA : table des poids unitaires et règle « un nombre = des pièces, pas des paquets » dans la consigne (analyse et ↻), champ `g`, « ≈ 50 g » affiché sur les lignes à la pièce et suivi à la saisie, poids absent ou invraisemblable ignoré |
| `t118.js` | Fermeture par le fond : seulement si l'appui a commencé sur le fond (sélection à la souris relâchée hors du cadre = fenêtre gardée), menu + et explication des macros compris ; articles choisis dans l'inventaire = saisie, confirmation avant de fermer |
| `t119.js` | Préparer un plat : quantité d'un ingrédient modifiable après l'ajout (kcal de la ligne et résumé suivent sans nouveau rendu, saisie vide ou nulle ignorée, plat créé avec la quantité corrigée), défilement et volet « hors inventaire » gardés au rendu ; plat choisi en grammes : reste affiché en grammes ; liste de « + Ajouter manuellement » par rangement puis alphabétique |
| `t120.js` | Repas libre noté entre minuit et 4 h : rangé tout de suite dans aujourd'hui (marque `nuit`, dans l'état enregistré), question hier/aujourd'hui qui le déplace sans retoucher au stock, deux repas en attente sans écrasement, aucune marque pour un jour choisi ou après 4 h |
| `t121.js` | Dépense du jour : activités notées et ajout en deux blocs séparés ; raccourcis « Récentes » (nom long à la ligne, largeur bornée, durée collée à son unité, préfixe « Séance — » masqué mais enregistré) ; champs date sans l'apparence d'origine (iPhone : débordement) |
| `t122.js` | Badge « hors ligne » : délai dépassé ou absence de réseau expliqués en français (lecture ou écriture), autres erreurs inchangées, détail technique gardé dans le rapport |
| `t123.js` | Supprimer un plat maison : ✕ visible, question « remettre en stock ? » au prorata des parts restantes (articles du stock seulement, à la pièce arrondis), confirmation ensuite, annulation sans effet, anciens plats retrouvés par nom, identifiants gardés à la création |
| `t124.js` | Modifier un plat maison : bouton ✎ à côté du ✕, fenêtre remplie (nom, ingrédients, parts, parts déjà mangées), stock qui suit l'écart (plus = retiré, moins ou enlevé = rendu, avertissement sur l'écart seul), parts mangées gardées, refus sous les parts mangées, rangement changé, macros d'un ingrédient hors stock déduites par différence pour un ancien plat, puis enregistrées à la création. |
| `t125.js` | Garde nocturne en plein jour : copier une journée entière ne recopie plus la marque « nuit » ; une question restée sans réponse et vue après 4 h ne dit plus « Il est tard » ni l'heure ; la nuit, rien ne change. |
| `t126.js` | Séance du programme : la durée enregistrée est celle du bouton « Ajouter · N min · ~K kcal » (8 min restent 8 min), de 1 à 300 min ; vide, 0 ou au-delà : durée prévue, annoncée aussi par le bouton. |
| `t127.js` | Démarrage : un seul délai de 15 s (jeton compris), annonce de lenteur à 7 s ; jeton bloqué → « Ouvrir sans attendre » ouvre la copie du téléphone (message clair) ; chargement normal ; étapes cochées ; bouton daté ou « Aucune copie » ; l'écran de connexion passe devant ; écran couvrant dès le début, contenu après 0,6 s ; pixel art 144 × 88 : 5 scènes dessinées tout du long, bras articulés jamais étirés (outils à portée de main), personnage agacé devant le four (jamais souriant), corps de dorayaki (anko qui déborde et coule, pas de pixel blanc dans les yeux), bras au repos presque tendu, palette valide, environ 30 images/s et scènes de 3 s ; mouvement réduit. |
| `t128.js` | Kakin dans le bandeau du coach : le coach suit la marge du jour (activité qui couvre = plus de « dépassement », « tout juste », léger, au-delà, journée très basse), une humeur par situation (saut, pouce, funambule, oups, assis repu, assis bas, biceps, victoire, nuit, loupe, fourchette, gargouille, marche, sport), jamais culpabilisant ; activité : bandeau et quatre scènes tirées au hasard ; 17 scènes dessinées sans bras étiré ; bandeau qui pince la brioche ; Kakin absent des messages d'information ; un message affiché juste après une fermeture reste visible ; saut à droite, à gauche, puis pirouette de 360° en l'air (visage enroulé sur le corps : de face rien ne change, de dos plus de visage) ; nuit : toque lancée, bonnet, bâillement, lit qui monte, saut de l'ange, emmitouflé puis endormi sans boucle ; mouvement réduit (image fixe propre à chaque scène). |
| `t129.js` | Jamais rendre au stock ce qui n'a pas été pris : cas de Liam (plus de yaourt, copie pour demain, yaourt retiré de la copie : il ne revient pas), stock suffisant inchangé, stock partiel, ligne réduite puis retirée, augmentation au-delà du stock, copie de copie, repas d'avant la correction, article recréé retrouvé par son nom à la modification, stock illimité et article disparu, parts de plat maison au millième, cuisson pour 2 au-delà du stock (manque par portion), ajout depuis l'inventaire au-delà du stock. |
| `t130.js` | « Modifier le repas » rangé par provenance : ordre des onglets de l'inventaire puis hors inventaire, alphabétique dans chaque groupe, un titre par rangement présent, nom à la couleur du rangement (ligne estimée inchangée), article recréé retrouvé par son nom et article disparu en hors inventaire, ingrédient ajouté rangé dans son groupe, quantités saisies après le tri appliquées au bon article, rangement jamais enregistré. |
| `t131.js` | Gemini après le retrait de 2.5 Flash : un seul appel, directement « dernier Flash » ; quota du jour épuisé (429) → Flash-Lite avant Groq ; quota épuisé partout → Groq, sans boucle ; clé refusée → pas d'essai sur Flash-Lite ; modèle qui a répondu retenu (y compris après relance) et affiché dans le rapport, nom assaini, rien de retenu sur une réponse vide. |
| `t132.js` | Audit du 21/12/2026 : stock exact après un total saisi à la main, une base détaillée, tous les ingrédients retirés, une copie, et une suite d'actions au hasard ; ligne estimée qui garde ses calories, ses fibres et sa marque malgré un article du même nom ; recette perso sans ligne estimée ; refus du cloud à la lecture expliqué et noté ; poids de la dernière pesée dans le profil ; 👁 retenu sur l'appareil ; graphiques à 11 minimum. |
| `t134.js` | Nouvel An : réveillon dès 18 h, Kakin éveillé jusqu’à 2 h, chapeau, temps restant, compte à rebours, vœux une fois par appareil |
| `t135.js` | Écran de connexion et inscription : scène de Kakin, une faute par champ, adresse déjà prise sans rien perdre, compte créé avant les clés IA, reprise après coupure, Safari « Load failed », délai, cible qui suit les réponses, clavier de l’iPhone |
| `t136.js` | Les neuf fêtes de l’étal : dates fixes, Pâques calculé, Nouvel An lunaire en dur, chapeaux et bras, dessins, vœu une fois par appareil, chasse aux œufs, feu d’artifice, sommeil du 14 juillet |
| `t133.js` | Refonte « l’étal de Kakin » (23/12/2026) : course du soleil et de la lune, saisons et Noël, couvre-chefs, décor en panne sans conséquence, Kakin endormi (trois niveaux d’agacement, puis fermeture : cordon, lumières, rideau baissé 3 s, boutons bloqués) et scènes de jour, étal à taille normale au centre d'un grand écran, une couleur par moment, dessins des repas notés à la main, « Annuler » (article, pesée), actions de « Modifier le repas », copie, fiche en couleurs, tri animé, thèmes (choix, contraste 4,5:1 des deux palettes), police embarquée, aucun emoji dans les commandes |
| `audit.py` | Analyse statique : handlers orphelins, ids dupliqués, code mort, secrets |

## Point ouvert signalé par les tests

`t7.js` affiche une note : **32 ingrédients sur 100, répartis dans 12 recettes,
n'ont pas de champ `n`** (le nom lisible à côté de l'identifiant).

Pourquoi ça compte : `resolveInv(id, nom)` cherche d'abord par identifiant, puis
retombe sur le nom. La fusion de doublons dans l'inventaire change les
identifiants — c'est le piège connu n°7. Un ingrédient sans nom n'a donc aucun
filet : après une fusion, il devient introuvable et la recette perd
silencieusement ses macros.

Le test ne fait qu'empêcher que ce nombre augmente. Le corriger demande les vrais
noms, donc l'inventaire réel de production.
| `t137.js` | Audit du 02/01/2027 (1) : poids ou nombre, desserts figés, plats maison, doublons, cuisson avec extras, moyennes et tendance, cibles vides, repas vide, fuite d’aliments d’un repas à l’autre, clavier, contrastes du surlignage |
| `t138.js` | Audit du 02/01/2027 (2) : aucune saisie perdue (appli fermée aussitôt, hors ligne, deux appareils, activité et photos fusionnées, filet refusé, stockage plein, compte supprimé ailleurs) ; s’appuie sur `banc.js` |
| `t139.js` | Audit du 02/01/2027 (3) : IA (nombres en texte, quotas, réponses tardives, recettes mal formées), scanner, service worker |
| `t140.js` | 02/01/2027 : le grand chiffre de Jour suit la marge en maintien et en prise, plusieurs versions mises de côté (`filets`), tri de « À ranger », pesée isolée sans effet sur la dépense estimée ; s’appuie aussi sur `banc.js` |
| `t141.js` | 02/01/2027 : bilan du lundi compté comme la marge, Recettes ouverte sur le prochain repas, ce qu’il reste dans « Qu’as-tu utilisé ? », coach de la semaine avec l’activité, grammes de l’IA convertis en pièces |
| `t142.js` | 02/01/2027 : « Il ne manque qu’un ingrédient » (calcul, écran, « Aux courses » et son annulation), rayon deviné d’un article |
| `t143.js` | 02/01/2027 : clavier du téléphone, les fenêtres se calent sur la partie visible de l’écran ; toucher le poids le sélectionne en entier |
| `t144.js` | 02/01/2027 : « Signaler un bug », fenêtre, file d’attente hors ligne et script Google (`outils/signalement/Code.gs`) |
| `t145.js` | Essai de Gemini Helium pour les photos : mon compte seulement, réglages propres au modèle, ordre des secours, comparaison sur la même photo |

## Ce que les tests ne couvrent pas

- Le rendu visuel (le bac à sable n'a pas de moteur CSS)
- Les appels réels à Groq et à Firebase, tous deux simulés
- La caméra du scanner (le reste du scanner est simulé, `t139`)
- L'installation réelle du service worker dans un navigateur (ses règles sont rejouées avec un faux cache, `t53`, `t110`, `t139`)

## Plusieurs appareils

`banc.js` n'est pas une suite : il ouvre plusieurs exemplaires de l'appli sur un même faux Firebase
(ETag, 412, suppression des valeurs vides) et permet de couper le réseau ou de refuser une requête
(`net.filtre` rend `'ko'` ou un code HTTP). Voir `t138.js` pour s'en servir.

## Ajouter un test

Repartir de `sb.js` (`const {sb, reg, docEl} = require('./sb.js')`). Pour exposer une
fonction interne au bac à sable, l'ajouter à la liste des noms en tête de `sb.js`.
