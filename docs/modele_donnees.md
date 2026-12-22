# Modèle de données : application d'apprentissage du solfège

v1.1 du 11/12/2026 (clés Redis préfixées par service, ADR-012) - Mathieu Vergez - Références : spécification du MVP v1.1, ADR-002, ADR-005, ADR-006, ADR-009, ADR-011, ADR-012

---

## 1. Méthode et périmètre

La conception suit la méthode Merise : modèle conceptuel (MCD), puis modèle logique relationnel (MLD). Le modèle physique (types, index, contraintes en SQL, déclencheurs) fera l'objet d'un document à part.

**Deux MCD, un par service.** Chaque service est propriétaire de ses données et aucun ne lit la base de l'autre (ADR-005). Chaque MCD décrit donc les données d'un seul service.

**Seules les données durables figurent dans les MCD.** Les données éphémères (jetons de rafraîchissement, compteurs d'échecs de connexion, tentatives en cours) vivent dans Redis avec une expiration ; elles sont décrites au §5.

**Notation.** Rectangle : entité, identifiant souligné. Ellipse : association, avec ses propriétés éventuelles. Cardinalités (minimum, maximum) écrites côté entité. Pointillés : contrainte entre associations.

---

## 2. Règles de gestion retenues

Les règles de la spécification v1.1, après les arbitrages du 06/12/2026, qui fondent les cardinalités et les contraintes.

| N° | Règle |
|---|---|
| RG-01 | Un compte est identifié par une adresse e-mail unique. |
| RG-02 | Le parcours est une suite ordonnée de chapitres. Le chapitre 1 est débloqué dès l'inscription. |
| RG-03 | Un chapitre a exactement une explication et au moins une Lesson. |
| RG-04 | Une Lesson appartient à un seul chapitre et relève d'une seule modalité. |
| RG-05 | Le chapitre 1 ne propose que la modalité lecture. Dans le MVP, le chapitre 2 propose les modalités lecture et ear training. |
| RG-06 | Une Lesson publiée comporte entre 5 et 10 questions. |
| RG-07 | Une question propose au moins 2 réponses, dont exactement une est correcte. Une question d'ear training porte une séquence musicale (ADR-009). |
| RG-08 | Une tentative est une Lesson jouée par un apprenant. Elle n'existe que le temps d'être jouée : abandonnée ou échouée, elle disparaît ; réussie, elle laisse un résumé (RG-10). Son score est le pourcentage de bonnes réponses, arrondi à l'inférieur (ADR-003). |
| RG-09 | Une Lesson est validée pour un apprenant dès qu'une de ses tentatives atteint 75 %. Une Lesson validée le reste. |
| RG-10 | Un apprenant peut tenter une même Lesson autant de fois qu'il le veut. Seule sa première réussite est conservée, sous forme de résumé : la Lesson, la date et le score. |
| RG-11 | Un chapitre est validé pour un apprenant quand toutes ses Lessons publiées le sont. La validation d'un chapitre débloque le suivant. |
| RG-12 | L'ajout ou la suppression d'une Lesson dans un chapitre déjà validé ne retire pas sa validation ; une nouvelle Lesson apparaît « à faire ». |
| RG-13 | Le niveau d'un apprenant est le rang du dernier chapitre qu'il a validé (0 s'il n'en a validé aucun). |
| RG-14 | Seul un administrateur crée, modifie, publie ou supprime des Lessons. Les comptes administrateurs sont créés hors de l'application. |
| RG-15 | La modification d'une Lesson ne change pas le score des réussites passées. |
| RG-16 | Une Lesson naît à l'état de brouillon, invisible pour les apprenants. L'administrateur la publie quand elle est conforme (RG-05 à RG-07) ; elle devient alors jouable. |
| RG-17 | La suppression d'une Lesson supprime les réussites qui s'y rapportent. |

---

## 3. MCD du service Identity

![MCD du service Identity](mcd_identity.svg)

| Propriété | Signification | Règle |
|---|---|---|
| <u>id_compte</u> | Identifiant technique (UUID), porté par les jetons d'accès | Repris tel quel par Learning comme `id_apprenant` |
| email | Adresse de connexion | Unique (RG-01) |
| pseudo | Nom affiché | Obligatoire (US-01) |
| mot_de_passe_hache | Empreinte Argon2id du mot de passe | Jamais le mot de passe en clair (ENF-07, ADR-006) |
| role | Apprenant ou administrateur | Les administrateurs sont créés hors de l'application (RG-14) |
| mode_sobre | Préférence du mode sobre | Conservée d'une connexion à l'autre (US-18) |
| date_creation | Date d'inscription | — |

Une seule entité : les préférences (le mode sobre) sont en relation 1,1 avec le compte, elles deviennent donc des propriétés du compte.

---

## 4. MCD du service Learning

![MCD du service Learning](mcd_learning.svg)

### Entités

| Entité | Propriétés | Remarques |
|---|---|---|
| APPRENANT | <u>id_apprenant</u> | Learning ne connaît de l'apprenant que l'identifiant de son compte, lu dans le jeton d'accès (ADR-006). Aucune donnée personnelle (ENF-09). |
| CHAPITRE | <u>id_chapitre</u>, rang, titre, texte_explication | Le rang ordonne le parcours (RG-02). L'explication est en relation 1,1 avec le chapitre (RG-03) : elle devient une propriété. |
| ILLUSTRATION | <u>id_illustration</u>, url, url_allegee, texte_alternatif, ordre | Image d'une explication, avec sa version allégée pour le mode sobre (ENF-05) et son alternative textuelle (ENF-03). |
| MODALITÉ | <u>code_modalite</u>, libelle | Lecture, ear training ; les dictées viendront après le MVP. |
| LESSON | <u>id_lesson</u>, titre, statut, ordre | Statut : brouillon ou publiée (RG-16). L'ordre range les Lessons dans leur chapitre (US-06). |
| QUESTION | <u>id_question</u>, enonce, sequence_musicale, ordre | La séquence suit le format JSON d'ADR-009 : jouée en ear training, où elle est obligatoire (RG-07) ; affichée en notation en lecture [à confirmer]. |
| OPTION | <u>id_option</u>, libelle, est_correcte | Une réponse proposée. |

### Associations

| Association | Cardinalités | Propriétés | Justification |
|---|---|---|---|
| CONTENIR | CHAPITRE 1,n — LESSON 1,1 | — | Au moins une Lesson par chapitre (RG-03) ; une Lesson dans un seul chapitre (RG-04) |
| RELEVER DE | LESSON 1,1 — MODALITÉ 0,n | — | Une seule modalité par Lesson (RG-04) |
| AUTORISER | CHAPITRE 1,n — MODALITÉ 0,n | — | Les modalités proposées par chaque chapitre (RG-05) |
| COMPOSER | LESSON 0,n — QUESTION 1,1 | — | Un brouillon peut être vide ; 5 à 10 questions à la publication (RG-06, RG-16) |
| PROPOSER | QUESTION 1,n — OPTION 1,1 | — | Au moins 2 options par question, voir les contraintes (RG-07) |
| ILLUSTRER | CHAPITRE 0,n — ILLUSTRATION 1,1 | — | Une explication peut être illustrée (US-07) |
| RÉUSSIR | APPRENANT 0,n — LESSON 0,n | date_reussite, score | Lesson validée (RG-09). Une seule occurrence par couple apprenant-Lesson : la première réussite (RG-10) |
| VALIDER | APPRENANT 0,n — CHAPITRE 0,n | date_validation | La validation d'un chapitre est mémorisée, pas recalculée : elle survit à l'ajout ou à la suppression d'une Lesson (RG-11, RG-12) |

### Contraintes que les cardinalités n'expriment pas

| Contrainte | Règle | Où elle est garantie |
|---|---|---|
| **Inclusion (I)** : la modalité d'une Lesson fait partie de celles qu'autorise son chapitre | RG-05 | MLD : clé étrangère composite (§6) |
| 5 à 10 questions par Lesson publiée | RG-06 | Domaine (Course authoring), et contrainte au modèle physique |
| Au moins 2 options, exactement une correcte ; séquence obligatoire en ear training | RG-07 | Domaine, et contrainte au modèle physique |
| Au plus une réussite par couple apprenant-Lesson, la première | RG-10 | Identifiant de l'association (§6) |
| Un chapitre est validé seulement quand toutes ses Lessons publiées sont réussies | RG-11 | Domaine (`Progression`) : règle dynamique, vérifiée au moment de la réussite |

### Données calculées, absentes du MCD

| Donnée | Calcul | Règle |
|---|---|---|
| Niveau de l'apprenant | Rang le plus élevé parmi ses chapitres validés, 0 s'il n'y en a aucun | RG-13 |
| État d'un chapitre pour un apprenant | « Validé » s'il existe une validation ; « Débloqué » si c'est le chapitre 1 ou si le chapitre précédent est validé ; sinon « Verrouillé » | RG-02, RG-11, US-05 |
| État d'une Lesson pour un apprenant | « Validée » s'il existe une réussite, sinon « À faire » | RG-09, US-06 |
| Nombre de Lessons validées | Nombre de réussites de l'apprenant | US-13 |

Une donnée calculable ne se stocke pas au niveau conceptuel. Stocker le niveau pour la performance serait une dénormalisation, à décider au modèle physique après une mesure.

---

## 5. Données hors MCD (Redis)

Données à courte durée de vie, en clé-valeur avec expiration (ADR-011). Chaque service a son utilisateur Redis, limité par les ACL à son préfixe : `identity:` ou `learning:` (ADR-012).

| Service  | Clé                                     | Valeur                                                                                            | Expiration                                          | Référence       |
|----------|-----------------------------------------|---------------------------------------------------------------------------------------------------|-----------------------------------------------------|-----------------|
| Identity | `identity:refresh:{empreinte du jeton}` | id_compte                                                                                         | 30 jours                                            | ADR-006         |
| Identity | `identity:refresh-compte:{id_compte}`   | Ensemble des empreintes de jetons du compte, pour tout révoquer d'un coup (suppression du compte) | 30 jours                                            | ADR-006, US-04  |
| Identity | `identity:echecs:{id_compte}`           | Nombre d'échecs de connexion                                                                      | 15 minutes                                          | ADR-006, US-04  |
| Identity | `identity:verrou:{id_compte}`           | Présence de la clé = connexion bloquée                                                            | 15 minutes                                          | ADR-006, ENF-10 |
| Learning | `learning:tentative:{id_tentative}`     | Aggregate `Attempt` en JSON : questions copiées (ADR-002) et réponses                             | 30 minutes d'inactivité, relancées à chaque réponse | ADR-012         |

---

## 6. MLD (modèle logique relationnel)

Notation : **clé primaire** en gras, `#` devant une clé étrangère.

### Base Identity

- COMPTE (**id_compte**, email, pseudo, mot_de_passe_hache, role, mode_sobre, date_creation)

### Base Learning

- APPRENANT (**id_apprenant**)
- CHAPITRE (**id_chapitre**, rang, titre, texte_explication)
- ILLUSTRATION (**id_illustration**, url, url_allegee, texte_alternatif, ordre, #id_chapitre)
- MODALITE (**code_modalite**, libelle)
- CHAPITRE_MODALITE (**#id_chapitre, #code_modalite**)
- LESSON (**id_lesson**, titre, statut, ordre, questions, #id_chapitre, #code_modalite)
  - (#id_chapitre, #code_modalite) référence CHAPITRE_MODALITE : la contrainte d'inclusion RG-05 devient déclarative.
- REUSSITE (**#id_apprenant, #id_lesson**, date_reussite, score)
- VALIDATION_CHAPITRE (**#id_apprenant, #id_chapitre**, date_validation)

Les associations porteuses de propriétés deviennent des tables nommées d'après le fait qu'elles mémorisent (RÉUSSIR → REUSSITE, VALIDER → VALIDATION_CHAPITRE, AUTORISER → CHAPITRE_MODALITE).

### Écart volontaire à la transformation standard : questions et options en JSONB

La transformation standard du MCD donnerait deux tables, QUESTION et OPTION, reliées à LESSON par des clés étrangères. Le MLD s'en écarte : les questions et leurs options sont stockées dans la colonne `questions` de LESSON, en JSONB (ADR-011).

- **Pourquoi** : la forme d'une question varie selon la modalité ; une Lesson se lit, se publie et se copie dans une tentative toujours en entier (ADR-002) ; les séquences musicales sont déjà du JSON (ADR-009).
- **Ce que ça coûte** : RG-06 et RG-07 ne reposent plus sur des clés étrangères. Le domaine les vérifie à la publication, et le modèle physique les double par des contraintes sur le JSON.
- **Ce qui ne change pas** : les entités QUESTION et OPTION restent dans le MCD, car les règles de gestion en parlent. Leurs identifiants restent dans le JSON : une tentative s'y réfère.

### Pas de clé étrangère entre les deux bases

`id_apprenant` reprend `id_compte` sans clé étrangère, puisque les bases sont séparées (ADR-005).

- **À la création** : une ligne APPRENANT est créée à la première réussite. L'identifiant vient d'un jeton signé par Identity, donc d'un compte qui existe.
- **À la suppression d'un compte** (US-04, ENF-11) : Identity appelle Learning, qui supprime la ligne APPRENANT ; ses réussites et ses validations partent en cascade (ADR-005).

---

## 7. Contraintes à traduire au modèle physique

À reprendre dans le ticket du modèle physique, après le cours « BDD relationnelles avancées » du 26/01.

| Base | Contrainte | Règle | Mécanisme envisagé |
|---|---|---|---|
| Identity | E-mail unique, sans tenir compte de la casse | RG-01 | Index unique sur l'e-mail en minuscules |
| Identity | Rôle parmi apprenant et administrateur | RG-14 | `CHECK` |
| Learning | Rang de chapitre unique | RG-02 | `UNIQUE` |
| Learning | Statut parmi brouillon et publiée | RG-16 | `CHECK` |
| Learning | 5 à 10 questions pour une Lesson publiée | RG-06 | `CHECK` sur la longueur du tableau JSON, conditionné au statut |
| Learning | Au moins 2 options, exactement une correcte, séquence en ear training | RG-07 | Fonction de validation du JSON, appelée par un `CHECK` ou un déclencheur |
| Learning | Score entre 75 et 100, puisque seules les réussites sont gardées | RG-09, RG-10 | `CHECK`, à garder en phase avec le seuil du domaine (`PASSING_THRESHOLD`) |
| Learning | Une réussite ne se modifie pas | RG-10, RG-15 | Déclencheur qui refuse la mise à jour |
| Learning | Un chapitre garde au moins une Lesson | RG-03 | Déclencheur qui refuse la suppression de la dernière Lesson d'un chapitre |
| Learning | Suppression d'une Lesson : ses réussites partent avec elle | RG-17 | `ON DELETE CASCADE` |
| Learning | Suppression d'un apprenant : réussites et validations partent avec lui | ENF-11 | `ON DELETE CASCADE` |

---

## 8. Correspondance avec le code

| MCD | Code | Contexte |
|---|---|---|
| COMPTE | `Account` (à créer) | Authentication (service Identity) |
| APPRENANT | `Learner` | Learning |
| CHAPITRE | `Chapter` | Learning, Course authoring |
| MODALITÉ | `Modality` | Course authoring |
| LESSON, QUESTION, OPTION | `Lesson`, `Question`, `Option` | Course authoring (création), Learning (copie dans `Attempt`) |
| RÉUSSIR, VALIDER | `Progression` | Learning |
