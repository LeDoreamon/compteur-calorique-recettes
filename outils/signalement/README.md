# « Signaler un bug » : installer le script qui envoie les mails

L'appli n'a pas de serveur. Le message part donc vers un petit script (`Code.gs`) hébergé gratuitement dans **ton** compte
Google, qui te l'envoie par mail avec les captures et le rapport technique. À faire une seule fois, de préférence sur PC.
Selon la version de Google, un intitulé peut changer légèrement.

## 1. Coller le script

1. Ouvre [script.google.com](https://script.google.com) avec le compte Gmail qui doit recevoir les mails, puis « Nouveau projet ».
2. Clique dans la zone de code, Ctrl+A puis Suppr pour tout effacer, et colle tout le contenu de [`Code.gs`](Code.gs) (bouton « Copy raw file » sur GitHub).
3. Donne un nom au projet, par exemple « Dorayaki bugs », et enregistre (disquette).

## 2. Autoriser et essayer

1. Dans la barre du haut, choisis la fonction `essai`, puis « Exécuter ».
2. Google demande des autorisations : envoyer un mail, joindre un service externe (Firebase, pour vérifier le compte), voir ton adresse.
3. Un écran dit que Google n'a pas validé l'application : c'est normal, c'est ton propre script. « Paramètres avancés »,
   puis le lien « Accéder à Dorayaki bugs » (suivi de « non sécurisé »), puis « Autoriser ».
4. Tu dois recevoir le mail « Dorayaki : le script est en place ».

## 3. Le mettre en ligne

1. « Déployer » › « Nouveau déploiement » › roue dentée › « Application Web ».
2. Exécuter en tant que : **Moi**. Qui a accès : **Tout le monde** (pas « Tout le monde disposant d'un compte Google » : l'appli
   n'est pas connectée à Google, elle serait refusée).
3. « Déployer », puis copie l'URL de l'application Web : elle commence par `https://script.google.com/macros/s/` et finit par `/exec`.
4. Ouvre-la dans une fenêtre de navigation privée (Ctrl+Maj+N dans Chrome) : tu dois lire « Dorayaki : le script de signalement est en ligne. »
   Si Google demande de se connecter, l'accès n'est pas sur « Tout le monde ».

## 4. Brancher l'appli

Donne l'URL à Claude, qui la met dans l'appli : `SIGNAL_URL` dans `index.html`. `SIGNAL_TOUS=false` : bouton visible sur le compte de Liam seulement, le temps
d'un essai ; `true` : visible par tous (c'est le cas depuis le 02/01/2027).

L'URL n'est pas un secret : sans compte Dorayaki connecté, le script refuse. Il limite aussi à 10 signalements par compte et par
jour, 60 en tout (Google en permet 100 pour un compte Gmail).

## Changer le script plus tard

Colle la nouvelle version, enregistre, puis « Déployer » › « Gérer les déploiements » › crayon › Version : « Nouvelle version » ›
« Déployer ». L'URL reste la même. Un « Nouveau déploiement » en créerait une autre.

Tout arrêter : « Gérer les déploiements » › « Archiver ». Les messages en attente restent alors sur les téléphones.
