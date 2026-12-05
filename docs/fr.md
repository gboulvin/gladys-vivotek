# VIVOTEK

Caméras IP VIVOTEK : images fixes et détection de mouvement, sur votre réseau local.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le magasin d'intégrations externes.
2. Cherchez **VIVOTEK** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez l'**adresse** de la caméra (IP ou nom d'hôte), son **utilisateur** et son **mot de passe**, ainsi que la méthode d'**authentification** (digest, ou basic pour un ancien firmware). Enregistrez, puis cliquez sur **Tester la connexion**. La caméra doit être joignable depuis la machine Gladys ; tout reste sur votre réseau local, rien ne passe par un cloud. Si les images échouent, réduisez la **résolution des images** (Gladys refuse les images de plus de 150 Ko).

## Utilisation

Après l'enregistrement, la caméra est découverte grâce à son numéro de série et apparaît dans l'onglet Découverte. Elle fournit une **image** (un instantané publié chaque minute, et un nouveau à l'ouverture de la vue en direct) et un interrupteur de **détection de mouvement** qui active ou désactive la détection propre à la caméra. Une caméra est gérée par intégration. Le flux vidéo continu n'est pas transporté par Gladys : ouvrez `rtsp://<adresse>:554/live.sdp` dans un lecteur vidéo.

## Scènes et tableaux de bord

**Déclencheurs :** _Caméra hors ligne_ et _Caméra de nouveau en ligne_ (variables : caméra, modèle). **Actions :** _Prendre un instantané_ (sorties : capturée, taille en Ko) et _Régler la détection de mouvement_. **Widget :** _Caméra_ affiche le dernier instantané, l'état de la connexion et de la détection, avec des boutons pour basculer la détection et actualiser l'image.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-vivotek/issues).
