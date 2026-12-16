# SpeedFeet Analyzer · Bêta régate 10

Branche de test séparée. Ne pas déployer cette branche sur la production stable.

- Lance une sortie en Balade puis choisis **Régate** en bas. La trace continue.
- **Comité** et **Bouée** capturent le dernier point GPS récent à ±15 m ou mieux. L’estimation de la distance dépend de la précision du téléphone et des deux pointages ; elle ne constitue pas un jugement officiel du départ. Le dessin indique la position de part et d’autre sans demander de choisir un côté.
- Lance ou recale le chrono au signal. La commande **Recaler** cale la minute restante la plus proche, avec un minimum d’une minute. Après zéro le cadran affiche le parcours sur le fond IGN. Bips : minutes entières, 50/40/30 s, chaque seconde dès 20 s, doubles dès 10 s, triples dès 5 s et signal final de 1,15 s. Utilise Tester le son avant la régate et laisse l’écran ouvert.
- **Régate** en bas pendant la régate (ou **☰ → Choisir le parcours**) sélectionne ou crée le parcours à tout moment. Les marques peuvent être ajoutées par coordonnées, GPS ou tap sur le schéma (brouillon, vérifier les coordonnées). Une modification se fait dans une copie ; elle ne touche pas à la ligne ni au chrono. Le prochain passage se note dans Marqueur, ou via le passage de proximité réglable (désactivé par défaut, rayon initial de 30 m). Deux points distincts et suffisamment précis sont nécessaires après une approche depuis l’extérieur du rayon ; la proximité ne valide pas un contournement.
- Dans la carte, maintiens la flèche fine à droite, tourne-la et relâche pour régler l’axe du vent indicatif. Ce réglage ne touche ni au journal ni aux cibles. Le bouton Nord/Bateau bascule entre la carte libre orientée nord et le suivi centré orienté selon la route GPS. À faible vitesse, la dernière orientation fiable reste affichée. La rose est aussi accessible d’un tap sur Vent et ne fait aucun appel à un service météo. Le schéma est hors ligne, sans carte marine. La grande carte s’ouvre en vue d’ensemble au nord et reste déplaçable. La petite carte accepte le zoom à deux doigts. La carte affiche par défaut la photo IGN en ligne, avec choix Plan IGN ou Schéma GPS. Dans la rade de Brest, l’appli peut afficher l’aperçu local IGN · BD ORTHO®, Licence Ouverte ; hors de cette zone elle se replie sur le schéma si les tuiles manquent. La première ouverture en ligne installe les fichiers de l’appli. Le fond satellite de l’historique existant reste un service externe.
- **Micro (essai)** est une option dépendante du navigateur, uniquement en pré-départ au premier plan. La reconnaissance peut utiliser le service vocal du navigateur. Les deux commandes restreintes « SpeedFeet, pointe comité/bouée » sont expérimentales. Les boutons restent la méthode principale. Aucun modèle GPT ni aucune clé API n’est intégré à cette bêta.
- **Essayer avec un GPS simulé** démarre une instance de démonstration isolée ; les sorties et parcours de démo sont distincts des données réelles de la bêta.
- La version bêta utilise un autre site ; aucune migration automatique de l’historique de production. Les parcours personnalisés restent locaux à cet appareil. En démo, « Lancer l’approche » dans le menu ☰ fait avancer le bateau depuis 150 m au sud de la ligne, le fait virer puis couper la ligne à 5 nd, avant un parcours fictif avec pointes à 10 nd. Les deux parcours de démo en rade de Brest et la ligne sont fictifs, pas des indications de navigation. Aperçu local : IGN BD ORTHO® en EPSG:3857, emprise géographique 48.252 à 48.420 N et -4.547 à -4.375 E, récupéré via data.geopf.fr.

- Après une course, **Marqueur → Finir cette manche** archive la manche dans la sortie et revient au pré-départ sans quitter le mode Régate. Ligne et parcours restent visibles ; un nouveau tap sur Comité ou Bouée repointe seulement cette extrémité.

- Pointe ou repointe les extrémités avec les deux boutons sous le chrono : bouée à gauche, comité à droite. **Pour couper la ligne** projette le cap et la vitesse GPS sur le segment, pas sur ses prolongements. Le GO reste indicatif : uniquement à l’heure ou jusqu’à 3 s après le top estimé, et masqué si le GPS, l’angle ou la marge aux extrémités sont insuffisants.

- Sur Sites, le fond en direct passe par le relais borné du Worker (uniquement les tuiles photo ou plan IGN). Le script `node scripts/build-sites-worker.mjs dist/server/index.js` crée cette version.

## Vérifications
`node tests/regatta-core.cjs` (géométrie, chrono, qualité du GPS, validation des parcours). `node tests/regatta-audio.cjs` (cadence, synthèse et dédoublonnage des signaux).

---

# SpeedFeet V3.3.2

Évolutions :
- Retour fiable au cadran après enregistrement des paramètres pendant une navigation.
- Le suivi GPS n’est pas redémarré inutilement lors du retour des paramètres.
- Bouton « Retour à la navigation » sur l’accueil lorsqu’une navigation est active.
- Protection avant de préparer une nouvelle navigation : reprendre, abandonner ou annuler.
- Navigation active conservée dans le stockage local jusqu’à sa fin ou son abandon explicite.
- Version et cache PWA mis à jour en 3.2.0.


## V3.2.0
- Bilan automatique ouvert après chaque navigation.
- Analyse synthétique enrichie avec vitesse moyenne, manœuvres et score.
- 80 succès environ, réalistes, sûrs et réalisables en deux saisons régulières.
- Succès obtenus affichés sous forme de collection, sans points, niveaux ni filtres.


## V3.2.1
- Suppression complète des points et niveaux.
- Les succès non débloqués sont désormais totalement invisibles.
- La page affiche uniquement la collection des succès obtenus.
- Ajout d’un compteur X / 82 et d’une barre de progression.
- Notifications de déblocage conservées, sans attribution de points.


## V3.2.2
- Suppression du bloc « Prêt à naviguer » afin de remonter le bouton Nouvelle navigation.
- Ajout de la tuile « À faire sur le bateau » entre Nouvelle navigation et les cadrans.
- Affichage sur l’accueil des trois dernières tâches ajoutées.
- Seul le titre de la tuile ouvre la page complète afin de préserver le défilement.
- Cases à cocher disponibles sur l’accueil et dans la liste complète, sans suppression automatique.
- Ajout et suppression manuelle des tâches avec confirmation.
- Les remarques « À penser pour la prochaine navigation » sont ajoutées automatiquement à la liste après une navigation.
- Les tâches sont incluses dans les sauvegardes SpeedFeet.


## V3.2.3
- Analyse des réglages au près par tranches de vent de 5 nds.
- Conservation stricte des valeurs existantes inscrites sur le bateau.
- Recommandation visible sous chaque réglage pendant la navigation.
- Seuil de 3 observations pour une tendance et 5 pour une valeur validée.
- Explication détaillée dans l’analyse après navigation.
- Aucune recommandation affichée lorsque les données ou l’allure ne sont pas adaptées.


## V3.2.4
- Ajout dans l’onglet Apprentissage d’un tableau « Réglages appris au près ».
- Colonnes fixes par force de vent : 0–5, 5–10, 10–15, 15–20 et 20+ nds.
- Lignes correspondant à tous les réglages enregistrés du bateau.
- Chaque case affiche la valeur conseillée et son niveau de confiance.
- Même moteur de calcul que les recommandations visibles pendant la navigation.
- Tableau utilisable avant la sortie comme base de préparation du bateau.

## V3.3.0
- Vitesse GPS calculée sur environ 3 secondes avec lissage léger et conservation de la valeur brute iOS.
- Cap calculé sur environ 5 secondes avec lissage angulaire.
- Confirmation temporaire « GPS actualisé » après une actualisation manuelle.
- Export d’une navigation individuelle depuis son débriefing.
- Traces du débriefing et de la relecture colorées selon le pourcentage de polaire.
- Analyse des virements et empannages basée sur la détection de la nouvelle route stabilisée.
- Faux zéros et points GPS de mauvaise précision moins pénalisants dans les notes.


## V3.3.1
- Barre lumineuse au-dessus des commandes de navigation après chaque changement de réglage.
- Orange pendant les 2 minutes de stabilisation, puis verte pendant les 2 minutes de mesure.
- Progression fondée sur l'heure réelle, y compris après verrouillage ou reprise de l'application.
- Toucher la barre affiche la phase et le temps restant.
- Nouveau réglage : cycle remis à zéro et confirmation temporaire.
- Fin du cycle : message « Réglage enregistré ».

## V3.3.2 — Sauvegarde robuste (4 octobre 2026)
- Journal IndexedDB : seuls les nouveaux points GPS sont écrits, avec les métadonnées dans la même transaction, toutes les 5 secondes et tous les 5 points.
- Reprise automatique de la navigation sauvegardée après fermeture ; nouvelle sauvegarde au passage en arrière-plan.
- Fin de navigation atomique : historique enregistré et journal supprimé dans une seule transaction. En cas d’échec, navigation conservée, message visible et possibilité de réessayer/exporter.
- Succès conservés séparément dès leur détection, y compris pendant la navigation, et inclus dans les exports/imports.
- Migration automatique de l’ancien historique et de la navigation active. Les anciennes données ne sont retirées qu’après confirmation de l’écriture.
- Demande de stockage persistant au navigateur ; démarrage bloqué si le stockage est indisponible.
- Cache PWA mis à jour ; conserver la même adresse de l’application pour retrouver ses données.

Validation automatisée : 10 800 points (3 h à 1 Hz), fermeture sans terminer, reprise, transaction finale avortée, réessai sans doublon, migration, checkpoint avorté et réessayé, abandon et stockage indisponible. Exécution dans Chromium ; essai réel iPhone/PWA et en mer restant à faire. La fermeture brutale peut perdre les derniers points depuis la dernière transaction. Les restrictions iOS en arrière-plan peuvent interrompre le GPS et les temporisateurs.

Tests : `npm install --no-save playwright`, `npx playwright install chromium`, puis `node tests/persistence.cjs`. Le test lance son propre serveur local. `CHROMIUM_EXECUTABLE` permet de fournir un navigateur déjà installé.
