# Maquettes accessibles du MVP

Fil rouge App Full-Stack, B3 Développement Ynov. Mathieu Vergez. v1 du 29/12/2026

Ce document prépare les maquettes de l'application (ticket F-06) : la liste des écrans à dessiner, et les critères d'accessibilité à vérifier sur ces maquettes. Il s'appuie sur la spécification v1.1 (`specification_mvp.md`), en particulier ses exigences ENF-01 à ENF-04.

## 1. Référentiel et méthode

- **Référentiel** : RGAA-APPS, publié par la DINUM pour les interfaces logicielles de bureau et mobiles. Le RGAA classique vise les sites web ; RGAA-APPS en reprend la logique pour les applications, avec une thématique dédiée au mobile (zones tactiles, gestes, orientation). Il compte 12 thématiques et fournit une grille d'évaluation officielle (`rgaa_apps-grille-de-test-full.ods`, sur https://disic.github.io/rgaa-apps/).
- **Niveau visé** : A et AA, comme l'obligation légale du RGAA. Les critères AAA ne sont pas évalués.
- **Deux audits** :
    1. **Audit de conception** (ce ticket) : sur les maquettes, seuls les critères vérifiables sur un dessin et ses annotations sont évalués (§4).
    2. **Audit de l'application** (B-33, jalon J5) : les critères qui demandent l'interface réelle et les technologies d'assistance (TalkBack, Accessibility Scanner) sont évalués sur les écrans réalisés (§5).
- **Outil** : Figma. Une frame par écran, par état et par dialogue (§2 et §3), et un calque d'annotations d'accessibilité.

## 2. Inventaire des écrans

Les numéros E01 à E14 servent aussi dans l'onglet "Echantillon" de la grille officielle.

| N°  | Ecran                                 | Contenu                                                                                                                                                                                                                                                                                                                                                                                                                      | User stories                                    | Points d'accessibilité                                                                                                                                   |
|-----|---------------------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------|
| E01 | Accueil                               | Nom de l'application, phrase de présentation, boutons "Créer un compte" et "Se connecter"                                                                                                                                                                                                                                                                                                                                    | US-01, US-02 ; écran de retour d'US-03 et US-04 | Titre d'écran ; boutons au libellé explicite                                                                                                             |
| E02 | Inscription                           | Champs adresse e-mail, pseudo, mot de passe ; règle "au moins 12 caractères" affichée avant la saisie ; bouton "Créer mon compte"                                                                                                                                                                                                                                                                                            | US-01                                           | Etiquettes visibles et accolées ; format attendu indiqué ; erreurs écrites sous le champ concerné                                                        |
| E03 | Connexion                             | Champs adresse e-mail et mot de passe ; bouton "Se connecter"                                                                                                                                                                                                                                                                                                                                                                | US-02                                           | Mêmes étiquettes que E02 ; message d'erreur qui ne précise pas quel identifiant est faux                                                                 |
| E04 | Parcours                              | Liste des chapitres, chacun avec son état écrit en toutes lettres ("Verrouillé", "Débloqué", "Validé") et une icône ; accès à la progression et aux réglages                                                                                                                                                                                                                                                                 | US-05, US-06, US-12                             | Etat jamais donné par la couleur seule (ENF-02) ; icônes d'état avec alternative ; liste structurée                                                      |
| E05 | Chapitre                              | Titre du chapitre, accès à l'explication, liste des Lessons avec modalité et état ("A faire", "Validé")                                                                                                                                                                                                                                                                                                                      | US-06                                           | Modalité et état écrits ; une carte de Lesson = une seule zone tactile                                                                                   |
| E06 | Explication                           | Texte théorique et illustration ; version allégée des illustrations en mode sobre                                                                                                                                                                                                                                                                                                                                            | US-07                                           | Alternative textuelle de chaque illustration (ENF-03) ; description détaillée si l'illustration est complexe ; titres structurés                         |
| E07 | Lesson de lecture                     | "Question 3 sur 8", partition générée à partir de la séquence de la question, réponses proposées (au moins 2), résultat immédiat (juste ou faux, avec la bonne réponse si faux), bouton "Question suivante", bouton "Quitter"                                                                                                                                                                                                | US-08, US-10                                    | Résultat écrit en toutes lettres (ENF-02) ; réponses en groupe dont la légende est l'énoncé ; l'alternative de la partition ne donne pas la réponse (§6) |
| E08 | Lesson d'ear training                 | "Question 3 sur 8", bouton "Réécouter l'intervalle", réponses proposées, résultat immédiat, bouton "Question suivante", bouton "Quitter"                                                                                                                                                                                                                                                                                     | US-09, US-10                                    | Lecteur de son identifiable et contrôlable ; avec TalkBack, intervalle joué après l'annonce de la question (§6)                                          |
| E09 | Résultat de la Lesson                 | Score en pourcentage, mention "Lesson validée" ou "Lesson non validée", boutons "Rejouer" et "Retour au chapitre" ; message de chapitre validé et de chapitre débloqué                                                                                                                                                                                                                                                       | US-08, US-11, US-12                             | Mention écrite, pas seulement une couleur ou une animation ; animation éventuelle désactivée en mode sobre                                               |
| E10 | Progression                           | Niveau (rang du dernier chapitre validé), nombre de Lessons validés sur le total du MVP                                                                                                                                                                                                                                                                                                                                      | US-13                                           | Valeurs écrites en texte ; une jauge éventuelle a une alternative                                                                                        |
| E11 | Compte et réglages                    | Interrupteur "Mode sobre", bouton "Se déconnecter", bouton "Supprimer mon compte" ; mention que la taille du texte suit les réglages du téléphone                                                                                                                                                                                                                                                                            | US-03, US-04, US-18, US-19                      | Interrupteur avec libellé et état ; action destructrice séparée des autres                                                                               |
| E12 | Administration : Lessons              | Lessons groupées par chapitre, avec modalité et état ("Brouillon", "Publiée") ; actions à créer, modifier, prévisualiser, supprimer                                                                                                                                                                                                                                                                                          | US-14 à US-17                                   | Etat écrit ; actions accessibles sans geste (pas de suppression par balayage seul)                                                                       |
| E13 | Administration : édition d'une Lesson | Chapitre et modalité (seules les modalités autorisées, RG-05), titre ; questions (5 à 10) avec énoncé, réponses (au moins 2) et choix de la bonne réponse ; séquence musicale de chaque question (notes : hauteur, début, durée), avec l'aperçu de la partition en lecture et le bouton "Ecouter" en ear training ; boutons "Enregistrer le brouillon" et "Publier" ; refus de publication avec la question fautive signalée | US-14, US-15                                    | Chaque question est un groupe avec sa légende ("Question 3") ; erreurs de publication écrites et rattachées à la question                                |
| E14 | Administration : prévisualisation     | E07 à E08, avec le bandeau "Prévisualisation : aucune tentative n'est enregistrée"                                                                                                                                                                                                                                                                                                                                           | US-16                                           | Bandeau écrit, annoncé en premier                                                                                                                        |

## 3. Etats et dialogues à dessiner

**Etats**

| Ecran    | Etat                                                                                    | Origine       |
|----------|-----------------------------------------------------------------------------------------|---------------|
| E02      | Adresse e-mail déjà utilisée : "Un compte existe déjà avec cette adresse"               | US-01         |
| E02      | Mot de passe trop court, avec la règle                                                  | US-01         |
| E03      | "Identifiants incorrects"                                                               | US-02         |
| E03      | Connexion bloquée 15 minutes après 5 échecs                                             | US-02, ENF-10 |
| E04      | Chapitre verrouillé touché : "Validez le chapitre précédent pour débloquer celui-ci"    | US-06         |
| E07, E08 | Réponse juste ; réponse fausse avec la bonne réponse                                    | US-08, US-09  |
| E13      | Publication refusée (question sans bonne réponse ou avec plusieurs, séquence manquante) | US-14         |

**Dialogues de confirmation**

| N°  | Dialogue                                                                                       | Origine |
|-----|------------------------------------------------------------------------------------------------|---------|
| D01 | Quitter la Lesson : la tentative en cours sera perdue                                          | US-10   |
| D02 | Supprimer mon compte : compte, réussites et progression supprimés ; "Annuler" ne supprime rien | US-04   |
| D03 | Supprimer la Lesson                                                                            | US-17   |

**Taille de texte à 200 %** : E02, E04 et E07 sont aussi dessinés avec un texte agrandi à 200 %, pour vérifier qu'aucun texte n'est tronqué ni ne chevauche un autre (US-19, ENF-04, critères 8.2 et 8.3).

## 4. Critères vérifiables sur les maquettes

Ces critères s'évaluent sur le dessin et des annotations. Le statut (C conforme, NC non conforme, NA non applicable) se reporte dans la grille officielle, écran par écran.

| Critère       | Niv. | A vérifier sur la maquette                                                                                                                                    | Ecrans                         |
|---------------|------|---------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------------------------|
| 1.1           | A    | Chaque icône ou illustration décorative est annotée "décorative" (ignorée par TalkBack).                                                                      | Tous                           |
| 1.2, 1.3      | A    | Chaque icône ou illustration porteuse d'information a une alternative annotée et pertinente (icônes d'état, juste ou faux, illustrations).                    | E04 à E10                      |
| 1.6, 1.7      | A    | Une illustration complexe de l'explication a une description détaillée.                                                                                       | E06                            |
| 1.8           | AA   | Aucun texte n'est dessiné dans une image : titres, boutons et messages sont du texte.                                                                         | Tous                           |
| 2.1, 2.2      | A    | Aucune information n'est donnée par la couleur seule : états, juste ou faux, erreurs, brouillon ou publiée (ENF-02).                                          | E02 à E05, E07 à E09, E12, E13 |
| 2.3           | AA   | Chaque couple texte et fond de la palette atteint 4,5:1, ou 3:1 pour les grands textes (ENF-01).                                                              | Tous                           |
| 3.1           | A    | Le son d'une question d'ear training n'a pas de transcription : elle donnerait la réponse. Dérogation à justifier (spécification, §5, "Limite assumée").      | E08                            |
| 3.20          | A    | Le lecteur de son est clairement identifiable : bouton libellé "Réécouter l'intervalle".                                                                      | E08, E13                       |
| 3.21, 3.23    | A    | Le son joué automatiquement est contrôlable : réécoute à volonté, lecture à la demande en mode sobre (US-09).                                                 | E08                            |
| 5.5           | A    | Aucun changement d'écran automatique : après une réponse, le résultat reste affiché jusqu'à "Question suivante" ; choisir une modalité ne change pas d'écran. | E07, E08, E13                  |
| 6.2, 6.3      | A    | Chaque écran et chaque dialogue a un titre visible et pertinent.                                                                                              | Tous, D01 à D03                |
| 7.1           | A    | Les titres sont annotés avec leur niveau et structurent l'écran.                                                                                              | Tous                           |
| 7.2           | A    | Les listes sont annotées comme listes : chapitres, Lessons, réponses, questions.                                                                              | E04, E05, E07, E08, E12, E13   |
| 8.2, 8.3      | AA   | A 200 %, aucun texte tronqué ni chevauchement.                                                                                                                | E02, E04, E07                  |
| 8.4           | A    | Un élément dont la nature n'est pas évidente (lien dans un texte, option de réponse) se distingue avec un contraste d'au moins 3:1.                           | E01, E06, E07, E08             |
| 8.5           | A    | Un style de focus visible est défini pour chaque composant interactif.                                                                                        | Tous                           |
| 8.13, 8.14    | A    | Aucune information n'est donnée par la forme, la taille ou la position seules (par exemple, la bonne réponse signalée par un simple contour).                 | E07, E08, E09                  |
| 9.1, 9.2, 9.4 | A    | Chaque champ a une étiquette visible (pas un simple texte indicatif), pertinente et accolée.                                                                  | E02, E03, E13                  |
| 9.3           | AA   | Les étiquettes de même fonction sont identiques d'un écran à l'autre ("Adresse e-mail" sur E02 et E03).                                                       | E02, E03                       |
| 9.5 à 9.7     | A    | Les champs de même nature sont regroupés avec une légende : réponses d'une question, champs d'une question en édition.                                        | E07, E08, E13                  |
| 9.8           | A    | Les listes de choix (chapitre, modalité) sont structurées.                                                                                                    | E13                            |
| 9.9           | A    | Chaque bouton a un intitulé explicite ("Créer mon compte", pas "OK").                                                                                         | Tous                           |
| 9.10, 9.12    | A    | Les champs obligatoires et les formats attendus sont indiqués en texte (mot de passe d'au moins 12 caractères).                                               | E02, E03, E13                  |
| 9.11          | A    | Chaque erreur de saisie est écrite et rattachée au champ concerné.                                                                                            | E02, E03, E13                  |
| 9.13, 9.14    | AA   | Une erreur s'accompagne d'une indication pour la corriger.                                                                                                    | E02, E13                       |
| 9.15          | AA   | Les données personnelles saisies sont vérifiées avant l'envoi.                                                                                                | E02                            |
| 9.16          | AA   | La suppression de données personnelles est confirmée et peut être annulée.                                                                                    | D02                            |
| 9.22          | A    | Le champ e-mail est annoté "type e-mail" pour ouvrir le clavier adapté.                                                                                       | E02, E03                       |
| 10.2          | A    | Chaque écran est découpé en zones annotées : en-têtes, contenu, navigation.                                                                                   | Tous                           |
| 10.3 à 10.5   | AA   | La barre de navigation est toujours à la même place, dans le même ordre, avec la même présentation.                                                           | E04, E05, E10, E11             |
| 10.6          | AA   | Chaque écran permet de revenir en arrière ou de rejoindre les écrans principaux.                                                                              | Tous                           |
| 10.7          | A    | L'ordre de lecture est annoté (numéroté) et cohérent (ENF-03).                                                                                                | Tous                           |
| 11.1          | A    | Aucune limite de temps n'est imposée pendant une Lesson.                                                                                                      | E07, E08                       |
| 11.15, 11.17  | A    | Aucun flash ; une animation éventuelle est contrôlable et coupée en mode sobre.                                                                               | E09                            |
| 11.18         | A    | Un retour sonore éventuel (juste ou faux) est toujours doublé d'un texte.                                                                                     | E07, E08                       |
| 12.1          | A    | Chaque zone tactile mesure au moins 48 dp (ENF-04).                                                                                                           | Tous                           |
| 12.3          | A    | Aucune action ne dépend d'un geste complexe ou d'un balayage seul.                                                                                            | E12                            |
| 12.6          | A    | Portrait uniquement au MVP (§6) : non conforme, non-conformité mentionnée dans la déclaration d'accessibilité.                                                | Tous                           |
| 12.7          | A    | Deux éléments voisins ne déclenchent pas la même action : une carte et son chevron forment une seule zone.                                                    | E04, E05, E12                  |

## 5. Critères renvoyés à l'audit de l'application, et non applicables

**Evalués sur l'application (B-33)** : ils demandent l'interface réelle et TalkBack.

| Critères         | Raison                                                                                                       |
|------------------|--------------------------------------------------------------------------------------------------------------|
| 3.24, 3.25       | Commandes du son utilisables au clavier et par TalkBack                                                      |
| 5.1 à 5.4        | Nom, rôle et état de chaque composant exposés aux technologies d'assistance ; accès et activation au clavier |
| 6.1, 6.5, 6.6    | Langue restituée, composants utilisés pour la seule présentation, sens de lecture                            |
| 8.1              | Utilisation des espaces dans le texte                                                                        |
| 8.6              | Prise de focus signalée autrement que par la couleur                                                         |
| 10.1, 10.8, 10.9 | Double accès aux fonctions principales, absence de piège au clavier, raccourcis de la plateforme             |
| 11.2             | Expiration de la session (jeton d'accès de 15 minutes, ADR-006)                                              |
| 11.19            | Documentation des fonctions d'accessibilité (déclaration d'accessibilité)                                    |
| 12.2             | Déclenchement des gestes au relâchement                                                                      |

**Non applicables au MVP**

| Critères          | Raison                                                             |
|-------------------|--------------------------------------------------------------------|
| 1.4, 1.5          | Pas de CAPTCHA                                                     |
| 3.2 à 3.19        | Pas de vidéo ni de média en direct                                 |
| 4.1 à 4.5         | Pas de tableau de données (si E10 en affiche un, ils s'appliquent) |
| 11.3, 11.6 à 11.8 | Pas de changement d'application ni de fichier à télécharger        |
| 12.5              | Aucune action par basculement ou secouement                        |

## 6. Choix de conception (29/12/2026)

1. **Lecture automatique et TalkBack (E08)** : quand TalkBack est actif, l'intervalle est joué après l'annonce de la question, et non pendant. Sans TalkBack, le comportement d'US-09 ne change pas. L'annotation d'E08 le précise.
2. **Partition des questions de lecture (E07, E13)** : la partition est générée à partir de la séquence JSON de la question (ADR-009). L'administrateur ne fournit aucune image. Conséquences :
    - une question de lecture porte elle aussi une séquence : RG-07 et US-14 sont à mettre à jour ;
    - le format de la séquence doit s'enrichir de ce qu'une partition demande (clé, armure, mesure), comme ADR-009 l'annonçait ;
    - le rendu de la partition demande une bibliothèque, à choisir dans un nouvel ADR ; la charge de B-23 est à réestimer ;
    - sur E13, les deux modalités partagent le même éditeur de séquence ;
    - l'alternative textuelle de la partition reste générique ("Partition de la question 3") : elle ne doit pas donner la réponse.
3. **Orientation (critère 12.6)** : le MVP fonctionne en portrait uniquement, comme le prévoit le modèle de projet Expo (`"orientation": "portrait"` dans `app.json`). Le critère 12.6 est donc non conforme ; la non-conformité est mentionnée dans la déclaration d'accessibilité, et pourra être levée après le MVP.

## 7. Livrables et validation

- Le fichier Figma : E01 à E14, les états, D01 à D03, les trois écrans à 200 %, le calque d'annotations et la palette avec ses rapports de contraste.
- La grille officielle RGAA-APPS remplie pour l'audit de conception : onglet "Echantillon" renseigné avec E01 à E14 ; sur chaque écran, les critères du §4 évalués, ceux du §5 marqués "non testé" (audit B-33) ou "non applicable".
- La validation par le comité de pilotage (critère de C1.07) : présentation des maquettes à l'intervenant, puis bordereau de réception de l'IHM signé (enfin, si possible).