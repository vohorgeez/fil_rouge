# Document d'architecture : application d'apprentissage du solfège et de l'oreille musicale

## 1. Contexte et objectifs

L'application aide un apprenant (élève, autodidacte, curieux) à progresser en solfège et en oreille musicale par des leçons courtes, sur le modèle de Duolingo. Un administrateur compose et publie les leçons. L'apprenant les démarre, répond aux questions une par une et progresse de niveau en niveau.

Dans le MVP, deux surfaces partagent le même modèle (ADR-004) :
- une **application mobile** Android, pour l'entraînement quotidien ;
- l'**API HTTP**, répartie en deux services, Identity et Learning (ADR-005).

Un site web pourra s'ajouter plus tard comme nouvel adaptateur primaire de la même API ; il est hors du MVP.

**Objectifs d'architecture**

| Objectif | Moyen |
|---|---|
| Une règle métier s'applique de la même façon sur le site et sur le mobile | Les règles vivent dans le domaine, pas dans les contrôleurs ni dans les clients |
| Tester les règles sans base de données | Architecture hexagonale : le cœur ne dépend que de ports (interfaces), les tests utilisent des adapters en mémoire |
| Pouvoir changer de base de données | Seuls les adapters de repository connaissent la base |
| Rendre les états interdits impossibles | Aggregates et value objects qui valident tout à la construction |
| Les bonnes réponses ne quittent jamais le serveur | La correction se fait dans l'aggregate, côté serveur |

### Vues C4

Le modèle C4 décrit le logiciel à quatre niveaux de zoom : contexte, conteneurs, composants, code. Les deux premiers niveaux suivent ; le diagramme de composants du §3 est le niveau 3 du service Learning.

**Niveau 1 · Contexte**

```mermaid
flowchart TB
  LEARNER["Apprenant<br/>[Personne]<br/>Elève, autodidacte ou curieux :<br/>suit les leçons et progresse"]
  ADMIN["Administrateur<br/>[Personne]<br/>Compose et publie les leçons"]
  SOLFY["Solfy<br/>[Système logiciel]<br/>Apprentissage du solfège et<br/>de l'oreille musicale par leçons courtes"]
  LEARNER -- "Suit des leçons,<br/>consulte sa progression" --> SOLFY
  ADMIN -- "Crée, prévisualise<br/>et publie des leçons" --> SOLFY
  classDef person fill:#FFE3D1,stroke:#733D25,color:#211B2C
  classDef system fill:#FFA267,stroke:#211B2C,color:#211B2C
  class LEARNER,ADMIN person
  class SOLFY system
```

Aucun système externe dans le MVP : l'authentification est construite en interne (ADR-006) et le son est produit sur l'appareil à partir d'échantillons embarqués (ADR-010).

**Niveau 2 · Conteneurs**

```mermaid
flowchart TB
  LEARNER["Apprenant<br/>[Personne]"]
  ADMIN["Administrateur<br/>[Personne]"]
  subgraph SOLFY["Solfy [Système logiciel]"]
    APP["Application mobile<br/>[Android, React Native, Expo, TypeScript]<br/>Ecrans de l'apprenant et de l'administrateur :<br/>joue les séquences avec la banque d'échantillons embarquée"]
    ID["Service Identity<br/>[Node.js, TypeScript, Express 5]<br/>Comptes, connexion, jetons,<br/>verrouillage, préférences"]
    LR["Service Learning<br/>[Node.js, TypeScript, Express 5]<br/>Parcours, leçons, tentatives, progression ;<br/>module Course authoring"]
    IDDB[("Base Identity<br/>[PostgreSQL]<br/>Comptes")]
    LRDB[("Base Learning<br/>[PostgreSQL]<br/>Chapitres, leçons, réussites,<br/>validations de chapitre")]
    REDIS[("Cache<br/>[Redis]<br/>identity:* jetons de rafraîchissement, échecs de connexion<br/>learning:* tentatives en cours")]
  end
  LEARNER -- "Utilise" --> APP
  ADMIN -- "Utilise --> APP
  APP -- "S'inscrit, se connecte, renouvelle ses jetons,<br/>supprime son compte<br/>[HTTPS, REST/JSON]" --> ID
  APP -- "Lit le parcours, joue et crée des leçons<br/>[HTTPS, REST/JSON, jeton JWT]" --> LR
  ID -- "Demande l'effacement des données<br/>d'un compte supprimé<br/>[HTTP interne]" --> LR
  ID -- "Lit et écrit<br/>[SQL] --> IDDB
  LR -- "Lit et écrit<br/>[SQL] --> LRDB
  ID -- "Clés identity:*<br/>[RESP]" --> REDIS
  LR -- "Clés learning:*<br/>[RESP]" --> REDIS
  classDef person fill:#FFE3D1,stroke:#733D25,color:#211B2C
  classDef container fill:#FFA267,stroke:#211B2C,color:#211B2C
  classDef store fill:#F5F0F8,stroke:#4A4054,color:#211B2C
  class LEARNER,ADMIN person
  class APP,ID,LR container
  class IDDB,LRDB,REDIS store
  style SOLFY fill:#FFFFFF,stroke:#4A4054,stroke-dasharray:6 4
```

Learning vérifie lui-même les jetons d'accès avec la clé publique d'Identity, sans l'appeler à chaque requête (ADR-005). Chaque service a son utilisateur Redis, limité à ses propres clés (ADR-012), et aucun service ne lit la base de l'autre.

## 2. Modélisation stratégique

Le détail (mur d'event storming, glossaire complet, sous-domaines) se trouve dans [`strategique.md`](strategique.md). Résumé :

**Contextes**

| Contexte | Type | Choix |
|---|---|---|
| **Learning** (Apprentissage) | Cœur | DDD complet, objet de ce document |
| **Course authoring** (Création de cours) | Support | Modèle simple, validations testées |
| **Authentication** (Authentification) | Générique | Construite en interne, service Identity (ADR-005, ADR-006) |
| Stockage des médias | Générique | Service externe, plus un adapter ; les séquences musicales n'en font plus partie (ADR-009) |

**Langage commun : le métier et le code**

| Métier            | En code             | Définition                                                                                                                                 |
|-------------------|---------------------|--------------------------------------------------------------------------------------------------------------------------------------------|
| Tentative         | `Attempt`           | Un passage d'un apprenant sur une leçon, de son démarrage à sa fin                                                                         |
| Cours, leçon      | `Lesson`            | ⚠ En Création : un contenu qu'on compose, brouillon puis publié. En Apprentissage : une leçon qu'on démarre, puis qu'on réussit ou échoue  |
| Apprenant         | `Learner`           | ⚠ En Authentification : un compte avec un rôle. En Apprentissage : une personne qui progresse                                              |
| Question          | `Question`          | Un énoncé et ses options                                                                                                                   |
| Option            | `Option`            | Une réponse proposée (au moins 2 par question, RG-07)                                                                                      |
| Bonne réponse     | `correctOption`     | L'option attendue : exactement une par question (RG-07)                                                                                    |
| Réponse           | `Answer`            | L'option choisie par l'apprenant, correcte ou non                                                                                          |
| Score             | `Score`             | Pourcentage de réponses correctes, de 0 à 100                                                                                              |
| Seuil de réussite | `PASSING_THRESHOLD` | 75 %, le même pour toutes les leçons                                                                                                       |
| Chapitre débloqué | `isUnlocked()`      | Le chapitre 1, ou un chapitre dont le précédent est validé : ses leçons peuvent être démarrées (RG-02, RG-11)                              |
| Progression       | `Progression`       | Les leçons réussies d'un apprenant                                                                                                         |

**Carte des contextes**

```mermaid
flowchart LR
  CREA["Course authoring<br/>support"]
  APP["Learning<br/>cœur"]
  AUTH["Authentication<br/>générique"]
  MEDIA["Stockage des médias<br/>externe"]

  CREA -->|"client-fournisseur<br/>leçons publiées"| APP
  AUTH -->|"conformiste<br/>identité et rôle"| CREA
  AUTH -->|"conformiste<br/>identité et rôle"| APP
  CREA -->|"couche anticorruption"| MEDIA
```

## 3. Architecture hexagonale

### Diagramme de composants

Niveau 3 du modèle C4 : les composants du service Learning.

```mermaid
flowchart TB
  subgraph LEARNING["Learning (cœur)"]
    direction TB
    CTRL["AttemptController<br/>«adapter primaire» · prévu"]
    UC["AnswerQuestion<br/>«cas d'usage»"]
    H["WhenLessonSucceeded<br/>«handler»"]

    subgraph DOMAIN["Domaine"]
      ATT["Attempt<br/>«aggregate»"]
      PROG["Progression<br/>«aggregate»"]
      VO["Score · AttemptId · LessonId<br/>QuestionId · OptionId · LearnerId<br/>«value objects»"]
    end

    AR["AttemptRepository<br/>«port»"]
    PR["ProgressionRepository<br/>«port»"]
    BUS["EventBus<br/>«port»"]

    IMA["InMemoryAttemptRepository<br/>«adapter secondaire»"]
    IMP["InMemoryProgressionRepository<br/>«adapter secondaire»"]
    IMB["InMemoryEventBus<br/>«adapter secondaire»"]
  end

  CTRL --> UC
  UC --> ATT
  UC --> AR
  UC --> BUS
  H --> PROG
  H --> PR
  IMA -.->|implémente| AR
  IMP -.->|implémente| PR
  IMB -.->|implémente| BUS
  IMB -.->|"LessonSucceeded"| H
```

*Flèche pleine : « utilise ». Pointillés : « implémente », ou transport d'un événement. Les flèches pleines pointent vers le cœur : le domaine n'importe rien de l'application ni de l'infrastructure.*

*Ce diagramme montre une seule tranche : "répondre à une question". Les sections suivantes couvrent tout le MVP.*

### Couches

Les deux services suivent la même structure en couches. Les dépendances vont toujours vers le domaine.

```mermaid
flowchart LR
  HTTP["Adapters primaires<br/>routes Express, schémas Zod<br/>(infrastructure/http)"]
  APPL["Application<br/>cas d'usage, handlers<br/>(app)"]
  PORTS["Ports<br/>interfaces<br/>(app/ports)"]
  SEC["Adapters secondaires<br/>PostgreSQL, Redis, Argon2id,<br/>JWT, HTTP interne<br/>(infrastructure)"]
  DOM["Domaine<br/>aggregates, value objects, événements, erreurs<br/>(domain)"]

  HTTP --> APPL
  APPL --> DOM
  APPL --> PORTS
  SEC -.->|implémente| PORTS
```

| Couche         | Contient                                                                                 | Peut importer               |
|----------------|------------------------------------------------------------------------------------------|-----------------------------|
| Domaine        | Aggregates, value objects, événements, erreurs métier                                    | Rien d'autre que le domaine |
| Application    | Cas d'usage, handlers, ports                                                             | Le domaine                  |
| Infrastructure | Adapters primaires (HTTP) et secondaires (bases, hachage, jetons, appels entre services) | L'application et le domaine |

Un test d'architecture vérifiera cette règle de dépendance : Express n'impose aucune structure (ADR-008), c'est donc au projet de la faire respecter.

### Cas d'usage du MVP

Un cas d'usage par intention de l'utilisateur. Les lectures sans règle métier (`Get...`) passent par un port de requête, sans charger d'aggregate.

| US           | Cas d'usage           | Service - module            | Aggregates                         | Ports                                                                                                    |
|--------------|-----------------------|-----------------------------|------------------------------------|----------------------------------------------------------------------------------------------------------|
| US-01        | `Register`            | Identity                    | `Account`                          | `AccountRepository`, `PasswordHasher`, `TokenIssuer`, `RefreshTokenStore`                                |
| US-02        | `LogIn`               | Identity                    | `Account`                          | `AccountRepository`, `PasswordHasher`, `LoginAttemptLimiter`, `TokenIssuer`, `RefreshTokenStore`         |
| US-02        | `RefreshSession` : nouveau jeton d'accès à partir du jeton de rafraîchissement (ADR-006) | Identity | - | `RefreshTokenStore`, `AccountRepository`, `TokenIssuer`                                   |
| US-03        | `LogOut`              | Identity                    | -                                  | `RefreshTokenStore`                                                                                      |
| US-04        | `DeleteAccount`       | Identity                    | `Account`                          | `AccountRepository`, `RefreshTokenStore`, `LearningDataEraser`                                           |
| US-04        | `EraseLearnerData` : point d'entrée interne appelé par Identity (ADR-005) | Learning - Learning | `Progression` | `ProgressionRepository`                                                           |
| US-05        | `GetPath`             | Learning - Learning         | `Progression` (lecture)            | `PathQueries`, `ProgressionRepository`                                                                   |
| US-06, US-07 | `OpenChapter` : explication, illustrations et Lessons du chapitre, avec leur état | Learning - Learning | `Progression` (lecture) | `PathQueries`, `ProgressionRepository`                          |
| US-08, US-09 | `StartAttempt`        | Learning - Learning         | `Attempt`, `Progression` (lecture) | `LessonCatalog`, `ProgressionRepository`, `AttemptRepository`, `EventBus`                                |
| US-08, US-09 | `AnswerQuestion`      | Learning - Learning         | `Attempt`                          | `AttemptRepository`, `EventBus`                                                                          |
| US-10        | `AbandonAttempt`      | Learning - Learning         | `Attempt`                          | `AttemptRepository`                                                                                      |
| US-11, US-12 | `WhenLessonSucceeded` (handler de `LessonSucceeded`) | Learning - Learning | `Progression` | `ProgressionRepository`, `LessonCatalog`, `Clock`, `EventBus`                                          |
| US-13        | `GetProgression`      | Learning - Learning         | `Progression` (lecture)            | `ProgressionRepository`, `PathQueries`                                                                   |
| US-14        | `CreateLessonDraft`   | Learning - Course authoring | `Lesson`                           | `LessonRepository`, `ChapterRepository`                                                                  |
| US-14        | `PublishLesson`       | Learning - Course authoring | `Lesson`                           | `LessonRepository`                                                                                       |
| US-15        | `UpdateLesson`        | Learning - Course authoring | `Lesson`                           | `LessonRepository`, `ChapterRepository`                                                                  |
| US-16        | `GetLessonForPreview` | Learning - Course authoring | -                                  | `LessonRepository`                                                                                       |
| US-17        | `DeleteLesson`        | Learning - Course authoring | `Lesson`                           | `LessonRepository`                                                                                       |
| US-18        | `SetSoberMode`        | Identity                    | `Account`                          | `AccountRepository`                                                                                      |
| US-19        | - (réglage du téléphone, géré par l'application seule) | - | - | -                                                                                                                                  |

**Prévisualisation (US-16).** L'administrateur reçoit la Lesson complète, bonnes réponses comprises, et la joue sur son téléphone : aucune tentative n'est créée, donc rien n'est enregistré. La règle "les bonnes réponses ne quittent jamais le serveur" (§1) protège les apprenants ; la route de prévisualisation est réservée au rôle administrateur.

### Ports et adapters

Un repository par **aggregate**, pas un par table : on ne peut pas ajouter une réponse sans passer par `Attempt`. Une recherche qui ne trouve rien renvoie `null` ; c'est le cas d'usage qui décide de l'erreur métier (par exemple `AttemptNotFound`). Une suppression d'un élément absent ne lève pas d'erreur.

**Service Learning, module Learning**

| Port                    | Méthodes                                                             | Introuvable                                                                           | Adapter de test                 | Adapter de production                                                |
|-------------------------|----------------------------------------------------------------------|---------------------------------------------------------------------------------------|---------------------------------|----------------------------------------------------------------------|
| `AttemptRepository`     | `findById(id)`, `save(attempt)`, `delete(id)`                        | `findById` renvoie `null` (absente ou expirée)                                        | `InMemoryAttemptRepository`     | Redis (ADR-012) ; `save` relance l'expiration                        |
| `ProgressionRepository` | `load(learnerId)`, `save(progression)`, `deleteByLearner(learnerId)` | `load` renvoie une progression vide : un apprenant sans activité n'est pas une erreur | `InMemoryProgressionRepository` | PostgreSQL : APPRENANT, REUSSITE, VALIDATION_CHAPITRE                |
| `LessonCatalog`         | `findPublished(lessonId)`, `publishedLessonIds(chapterId)`           | `findPublished` renvoie `null` pour une Lesson absente ou en brouillon (RG-16)        | `InMemoryLessonCatalog`         | PostgreSQL : LESSON, CHAPITRE                                        |
| `PathQueries`           | `listChapters()`, `getChapter(chapterId)`, `countPublishedLessons()` | `getChapter` renvoie `null`                                                           | `InMemoryPathQueries`           | PostgreSQL : CHAPITRE, ILLUSTRATION, LESSON                          |
| `Clock`                 | `now()`                                                              | -                                                                                     | `FixedClock`                    | `SystemClock`                                                        |
| `EventBus` (partagé)    | `publish(events)`                                                    | -                                                                                     | `InMemoryEventBus`              | `InMemoryEventBus` : les deux aggregates vivent dans le même service |

`LessonCatalog` et `PathQueries` lisent les données de Course authoring sans passer par l'aggregate `Lesson` : Learning n'a besoin que des Lessons publiées, en lecture.

**Service Learning, module Course authoring**

| Port                | Méthodes                                                                  | Introuvable               | Adapter de test             | Adapter de production                                                                                  |
|---------------------|---------------------------------------------------------------------------|---------------------------|-----------------------------|--------------------------------------------------------------------------------------------------------|
| `LessonRepository`  | `findById(id)`, `save(lesson)`, `delete(id)`, `countInChapter(chapterId)` | `findById` renvoie `null` | `InMemoryLessonRepository`  | PostgreSQL : LESSON ; la suppression emporte les réussites (RG-17)                                     |
| `ChapterRepository` | `findById(chapterId)`                                                     | Renvoie `null`            | `InMemoryChapterRepository` | PostgreSQL : CHAPITRE, CHAPITRE_MODALITE ; lecture seule, les chapitres sont livrés avec l'application |

**Service Identity**

| Port                  | Méthodes                                                                     | Introuvable                                                                                      | Adapter de test               | Adapter de production                        |
|-----------------------|------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------|-------------------------------|----------------------------------------------|
| `AccountRepository`   | `findById(id)`, `findByEmail(email)`, `save(account)`, `delete(id)`          | Les recherches renvoient `null` ; `findByEmail` ignore la casse (RG-01)                          | `InMemoryAccountRepository`   | PostgreSQL : COMPTE                          |
| `PasswordHasher`      | `hash(password)`, `verify(hash, password)`                                   | -                                                                                                | `FakePasswordHasher`          | Argon2id (ADR-006)                           |
| `TokenIssuer`         | `issueAccessToken(account)`                                                  | -                                                                                                | `FakeTokenIssuer`             | JWT signé en EdDSA, 15 minutes (ADR-006)      |
| `RefreshTokenStore`   | `issue(accountId)`, `rotate(token)`, `revoke(token)`, `revokeAll(accountId)` | `rotate` renvoie `null` pour un jeton inconnu ou expiré                                          | `InMemoryRefreshTokenStore`   | Redis, empreinte SHA-256, 30 jours (ADR-006) |
| `LoginAttemptLimiter` | `isLocked(accountId)`, `recordFailure(accountId)`, `reset(accountId)`        | -                                                                                                | `InMemoryLoginAttemptLimiter` | Redis, expiration de 15 minutes (ENF-10)     |
| `LearningDataEraser`  | `eraseLearner(accountId)`                                                    | Lève une erreur si Learning ne répond pas : la suppression du compte est alors refusée (ADR-005) | `FakeLearningDataEraser`      | Appel REST interne vers Learning             |

Chaque port a donc au moins deux adapters : un en mémoire pour les tests, un pour la production. C'est ce qui rend l'accès aux données indépendant du mode de stockage.

### Règles de gestion et composants qui les garantissent

Les règles de la spécification v1.1. Le domaine est la source de vérité ; la base double certaines règles en dernière ligne de défense (`modele_donnees.md`, §7).

| Règle | Résumé                                                                                        | Garantie par                                                                                                                              | Doublée en base par                               |
|-------|-----------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------|
| RG-01 | E-mail unique                                                                                 | `Register` (`findByEmail`)                                                                                                                | Index unique sur l'e-mail en minuscules           |
| RG-02 | Chapitres ordonnés, le 1 débloqué à l'inscription                                             | `Progression.isUnlocked(rang)` : le chapitre 1 l'est toujours                                                                             | `UNIQUE` sur le rang                              |
| RG-03 | Une explication et au moins une Lesson par chapitre                                           | Données livrées avec l'application ; `DeleteLesson` refuse la dernière Lesson d'un chapitre (`LastLessonOfChapter`)                       | Déclencheur                                       |
| RG-04 | Une Lesson dans un chapitre, avec une modalité                                                | `Lesson` : chapitre et modalité obligatoires à la création                                                                                | Clés étrangères `NOT NULL`                        |
| RG-05 | Modalité autorisée par le chapitre                                                            | `CreateLessonDraft`, `UpdateLesson` : `Chapter.allows(modalite)`                                                                          | Clé étrangère composite vers CHAPITRE_MODALITE    |
| RG-06 | 5 à 10 questions pour une Lesson publiée                                                      | `Lesson.publish()`                                                                                                                        | `CHECK` sur le JSON                               |
| RG-07 | Au moins 2 options, exactement une correcte ; séquence obligatoire en ear training            | Value object `Question` à la construction ; `Lesson.publish()`                                                                            | Fonction de validation du JSON                    |
| RG-08 | Tentative éphémère                                                                            | `AnswerQuestion` supprime la tentative terminée ; `AbandonAttempt` ; expiration Redis (ADR-012)                                           | -                                                 |
| RG-09 | Validée à 75 %, et le reste                                                                   | `Score.isSuccessful()` ; `Progression.recordSuccess()` ne retire jamais une réussite                                                      | `CHECK` sur le score                              |
| RG-10 | Seule la première réussite est gardée, en résumé                                              | `Progression.recordSuccess()` ignore les suivantes                                                                                        | Clé primaire de REUSSITE                          |
| RG-11 | Chapitre validé quand toutes ses Lessons publiées le sont ; le suivant est débloqué           | `WhenLessonSucceeded` fournit la liste des Lessons publiées ; `Progression.recordSuccess()` valide le chapitre et émet `ChapterValidated` | -                                                 |
| RG-12 | Ajouter ou retirer une Lesson ne retire pas une validation                                    | `Progression` ne supprime jamais une validation de chapitre                                                                               | VALIDATION_CHAPITRE est mémorisée, pas recalculée |
| RG-13 | Niveau = rang du dernier chapitre validé                                                      | `Progression.level`, calculé                                                                                                              | - (donnée calculée)                               |
| RG-14 | Seul un administrateur gère les Lessons ; comptes administrateurs créés hors de l'application | Adapter HTTP : contrôle du rôle porté par le jeton ; script en ligne de commande d'Identity (ADR-006)                                     | `CHECK` sur le rôle                               |
| RG-15 | Modifier une Lesson ne change pas les scores passés                                           | Le résumé de réussite garde son score ; la tentative en cours garde sa copie des questions (ADR-002)                                      | -                                                 |
| RG-16 | Brouillon, puis publication                                                                   | `Lesson.publish()` ; `LessonCatalog` ne voit que les Lessons publiées                                                                     | `CHECK` sur le statut                             |
| RG-17 | Supprimer une Lesson supprime ses réussites                                                   | `DeleteLesson`                                                                                                                            | `ON DELETE CASCADE`                               |

### Arborescence

Structure cible (ADR-007). Le service Identity existe avec son squelette (`/health`) ; le code de Learning est encore dans `src/` à la racine, il migrera dans `services/learning` avec l'alignement du domaine sur la spécification v1.1.

```
services/
├── identity/
|   └── src/
|       ├── domain/             Account, errors
|       ├── app/                Register, LogIn, RefreshSession, LogOut, DeleteAccount, SetSoberMode
|       |   └── ports/          AccountRepository, PasswordHasher, TokenIssuer, RefreshTokenStore, LoginAttemptLimiter, LearningDataEraser
|       ├── infrastructure/     adapters PostgreSQL, Redis, Argon2id, JWT, appel à Learning
|       |   └── http/           routes Express, schémas Zod
|       └── server.ts           composition des dépendances
└── learning/
    ├── src/
    |   ├── learning/           contexte coeur
    |   |   ├── domain/         Attempt, Progression, Score, ids, errors, events
    |   |   ├── app/            StartAttempt, AnswerQuestion, AbandonAttempt, WhenLessonSucceeded, GetPath, OpenChapter, GetProgression, EraseLearnerData
    |   |   |   └── ports/      AttemptRepository, ProgressionRepository, LessonCatalog, PathQueries, Clock
    |   |   └── infrastructure/ adapters en mémoire, Redis, PostgreSQL ; http/
    |   ├── authoring/          contexte Course authoring, même découpage (Lesson, Chapter ; CreateLessonDraft, PublishLesson, UpdateLesson, GetLessonForPreview, DeleteLesson ; LessonRepository, ChapterRepository)
    |   ├── shared/             DomainEvent, EventBus, InMemoryEventBus
    |   └── server.ts
    └── tests/                  tests du domaine et des cas d'usage, sans base
```

## 4. Modèle du contexte cœur : l'aggregate `Attempt`

Ce chapitre décrit le modèle cible, aligné sur la spécification v1.1. Le code écrit le 22 octobre reste à aligner : déverrouillage par chapitre au lieu du niveau requis, une seule bonne réponse, port `findById`, progression par chapitres.

### Contenu

```mermaid
flowchart TB
  subgraph AGG["AGGREGATE Attempt · frontière de cohérence"]
    ROOT["Attempt (racine)<br/>start() · answer()"]
    Q["Questions de la leçon<br/>copiées au démarrage<br/>QuestionId · OptionId[] · bonne réponse"]
    ANS["Answer[] (privée)<br/>QuestionId · OptionId · correcte ?"]
    ST["statut : inProgress / completed<br/>Score final"]
    ROOT --> Q
    ROOT --> ANS
    ROOT --> ST
  end
  EXT["LearnerId · LessonId<br/>identifiants seulement"]
  ROOT -.-> EXT
```

`Attempt` garde l'apprenant et la leçon **par identifiant**, jamais l'objet entier. La liste des réponses est `private` : la seule façon de la modifier est `answer()`. La tentative en cours est enregistrée dans Redis et disparaît à sa fin (ADR-012).

### Value objects

| Value object | Règle |
|---|---|
| `Score` | Entier de 0 à 100, sinon `InvalidScoreError`. `isSuccessful()` vaut vrai si le score est ≥ 75. `fromAnswers(correct, total)` arrondit à l'inférieur |
| `AttemptId` | `new()` génère un UUID ; `from()` reconstruit et refuse une chaîne vide |
| `LessonId`, `QuestionId`, `OptionId`, `LearnerId` | `from()` refuse une chaîne vide. Valeur `private` : TypeScript refuse de confondre deux identifiants |

### Règles de création (factory `Attempt.start()`)

| Règle                                                                                                          | Erreur métier        |
|----------------------------------------------------------------------------------------------------------------|----------------------|
| La leçon doit être publiée                                                                                     | `LessonNotPublished` |
| Le chapitre de la leçon est débloqué pour l'apprenant (`Progression.isUnlocked()`, vérifié par `StartAttempt`) | `ChapterLocked`      |
| La leçon a au moins une question                                                                               | `EmptyLesson`        |

### Invariants (vérifiés dans `answer()`)

| Invariant | Erreur métier |
|---|---|
| On ne répond plus à une tentative terminée | `AttemptAlreadyCompleted` |
| La question appartient à la leçon | `QuestionNotInLesson` |
| Une question ne reçoit qu'une seule réponse | `QuestionAlreadyAnswered` |
| L'option appartient à la question | `OptionNotInQuestion` |

Chaque invariant a son test dans `tests/learning/domain/Attempt.test.ts`. Le test vérifie que l'opération est refusée **et** que l'état n'a pas changé.

**Règle automatique** : dès que toutes les questions ont une réponse, la tentative se termine d'elle-même, calcule son `Score` et annonce le résultat. Un score sous 75 % n'est pas une erreur, c'est un résultat (`LessonFailed`).

### Domain events

| Événement          | Produit par                                                                                | Écouté par                                                      |
|--------------------|--------------------------------------------------------------------------------------------|-----------------------------------------------------------------|
| `LessonStarted`    | `Attempt.start()`                                                                          | —                                                               |
| `QuestionAnswered` | `Attempt.answer()`, à chaque réponse                                                       | —                                                               |
| `LessonSucceeded`  | Fin automatique, score ≥ 75 %                                                              | `WhenLessonSucceeded`, qui met à jour la `Progression`          |
| `LessonFailed`     | Fin automatique, score < 75 %                                                              | —                                                               |
| `ChapterValidated` | `Progression.recordSuccess()`, quand toutes les Lessons publiées du chapitre sont réussies | L'application, qui annonce le chapitre suivant débloqué (US-12) |

L'aggregate **note** ses événements ; le cas d'usage les retire avec `pullEvents()` et les publie après l'enregistrement.

### Le second aggregate : `Progression`

Il porte l'histoire de l'apprenant sur plusieurs tentatives : la première réussite de chaque leçon (date et score, RG-10) et les chapitres validés (RG-11).

- `recordSuccess(lessonId, score, date, leçonsPubliéesDuChapitre)` ignore une leçon déjà réussie : pas de régression, et recevoir deux fois le même événement ne change rien. Quand toutes les leçons publiées du chapitre sont réussies, il valide le chapitre et note `ChapterValidated`.
- `isUnlocked(rang)` : vrai pour le chapitre 1, ou si le chapitre précédent est validé (RG-02, RG-11).
- `level` : le rang du dernier chapitre validé, calculé (RG-13).
- Une validation de chapitre n'est jamais retirée, même si une leçon est ajoutée ou supprimée ensuite (RG-12).

## 5. Séquence d'un cas d'usage : « l'apprenant répond à une question »

```mermaid
sequenceDiagram
  actor L as Apprenant
  participant C as AttemptController<br/>(adapter primaire)
  participant U as AnswerQuestion<br/>(cas d'usage)
  participant R as AttemptRepository<br/>(port)
  participant A as Attempt<br/>(aggregate)
  participant B as EventBus<br/>(port)

  L->>C: POST /attempts/A-7/answers (q2, option b)
  C->>U: execute("A-7", "q2", "b")
  U->>R: findById(AttemptId A-7)
  R-->>U: attempt
  U->>A: answer(q2, b)
  alt question déjà répondue
    A-->>U: QuestionAlreadyAnswered
    U-->>C: erreur métier
    C-->>L: 409 Conflict
  else réponse enregistrée
    A-->>U: ok, QuestionAnswered noté
    U->>R: save(attempt), ou delete si elle est terminée (ADR-012)
    U->>B: publish(attempt.pullEvents())
    U-->>C: ok
    C-->>L: 201 Created
  end
```

**Erreurs métier et codes HTTP** (traduction faite par le contrôleur, jamais par le domaine)

| Erreur                                                    | HTTP                     | Raison                                                                                |
|-----------------------------------------------------------|--------------------------|---------------------------------------------------------------------------------------|
| `QuestionAlreadyAnswered`, `AttemptAlreadyCompleted`      | 409 Conflict             | Conflit avec l'état actuel de la tentative                                            |
| `QuestionNotInLesson`, `OptionNotInQuestion`, `InvalidID` | 422 Unprocessable Entity | Requête bien formée mais incohérente                                                  |
| `ChapterLocked`                                           | 403 Forbidden            | L'apprenant n'a pas encore débloqué le chapitre de cette leçon                        |
| `AttemptNotFound`                                         | 404 Not Found            | Tentative absente ou expirée (ADR-012) : l'application affiche "Votre leçon a expiré" |
| `LessonNotPublished`                                      | 404 Not Found            | Une leçon non publiée n'existe pas pour l'apprenant                                   |

## 6. Décisions

Chaque ADR consigne une décision d'architecture et sa justification, comme le prévoit la norme ISO/IEC/IEEE 42010 (description d'architecture). À partir de l'ADR-004, les critères de décision reprennent les caractéristiques de qualité de la norme ISO/IEC 25010.

### ADR-001 · Deux aggregates reliés par un événement

Statut : acceptée (2026-10-22)

**Contexte**
Réussir une leçon change deux choses : l'état de la tentative et le niveau de l'apprenant. Le niveau dépend de toutes les tentatives passées, la tentative ne connaît qu'elle-même.

**Décision**
`Attempt` et `Progression` sont deux aggregates distincts. `Attempt` publie `LessonSucceeded` ; le handler `WhenLessonSucceeded` met à jour la `Progression` dans une seconde transaction.

**Alternative écartée**
Un seul aggregate « Apprenant » contenant ses tentatives et son niveau : un aggregate géant, chargé en entier à chaque réponse, alors que l'invariant « une seule réponse par question » ne concerne que la tentative.

**Conséquences**
+ Une transaction par aggregate ; `Attempt` ne connaît pas `Progression`.
+ Le niveau se teste séparément.
− Cohérence à terme : le niveau monte un instant après la réussite.
− Le handler doit être idempotent : `recordSuccess()` ignore une leçon déjà réussie.

### ADR-002 · Copier les questions et les bonnes réponses dans la tentative au démarrage

Statut : acceptée (2026-10-22)

**Contexte**
Pour corriger chaque réponse, `Attempt` doit connaître les options et les bonnes réponses. Ces données appartiennent à la leçon, qui vient du contexte Création.

**Décision**
`Attempt.start()` reçoit la leçon et copie ses questions, options et bonnes réponses dans la tentative.

**Alternative écartée**
Relire la leçon à chaque réponse : la tentative dépendrait d'un autre aggregate, et une leçon modifiée en cours de route changerait la correction d'une tentative déjà commencée.

**Conséquences**
+ `answer()` corrige sans aucune dépendance externe : testable en mémoire.
+ Une tentative commencée n'est pas affectée par une modification de la leçon (point chaud du mur).
− Les données de la leçon sont dupliquées dans chaque tentative.

### ADR-003 · Arrondi du score à l'inférieur

Statut : acceptée (2026-10-22)

**Contexte**
Le score se calcule en pourcentage de bonnes réponses ; certains résultats ne tombent pas juste (2 sur 3 = 66,67 %). Le seuil de réussite est 75 %.

**Décision**
`Score.fromAnswers()` arrondit à l'inférieur.

**Alternative écartée**
L'arrondi au plus proche : 74,6 % deviendrait 75 % et l'apprenant réussirait grâce à l'arrondi.

**Conséquences**
+ On ne réussit jamais grâce à un arrondi.
− Un score affiché peut sembler sévère d'un point.

### ADR-004 · Surfaces du MVP : une appli Android en React Native avec Expo, et l'API

Statut : acceptée (2026-11-26)

**Contexte**
Le §1 de ce document, écrit le 22/10, prévoyait trois surfaces : un site web rendu côté serveur, une application mobile et l'API. La note de cadrage v3 (30/10) exclut la version web du MVP et retient une application mobile en React Native, Android au minimum (objectif d'apprentissage A1). L'application doit être accessible (ENF-01 à ENF-04 : TalkBack, cibles de 48 dp, taille de texte du système) et jouer du son avec une faible latence (ENF-12).

**Décision**
Le MVP comporte deux surfaces : une application Android écrite en React Native avec Expo, en TypeScript, et l'API REST. Le site web sort du MVP. L'application est construite avec un build de développement Expo, et non avec Expo Go, pour pouvoir intégrer des modules natifs, en particulier pour l'audio.

**Critères (ISO/IEC 25010)**
Portabilité (une base de code, Android d'abord, iOS possible ensuite), maintenabilité (TypeScript partagé avec l'API), utilisabilité et accessibilité (composants natifs exposés à TalkBack), efficacité de performance (audio).

**Alternatives écartées**
- Une application web progressive (PWA) : pas de build natif, mais un accès moins fiable à l'audio à faible latence et à l'accessibilité native d'Android ; le cadrage demande une application mobile.
- Flutter : performant, mais un second langage (Dart) et aucun partage de types avec l'API.
- React Native sans Expo : plus de contrôle, mais toute la configuration native (Gradle, signature, modules) est à faire à la main, pour un projet de 35 h.

**Conséquences**
+ TypeScript de bout en bout ; les contrats de l'API se partagent avec l'application (ADR-007).
+ Les composants React Native exposent les propriétés d'accessibilité lues par TalkBack et suivent la taille de texte du système par défaut.
+ Un site web pourra s'ajouter plus tard comme nouvel adaptateur primaire de la même API.
− Un build de développement est nécessaire dès qu'un module natif entre dans le projet : Expo Go ne suffit plus.
− Pas de version web pour les démonstrations : il faut un téléphone ou un émulateur Android.

### ADR-005 · Deux microservices : Identity et Learning

Statut : acceptée (2026-11-26)

**Contexte**
Le syllabus impose un backend en microservices, exposé en API REST ; le cadrage en limite le nombre à deux pour tenir les 35 h. La modélisation stratégique distingue trois contextes : Learning (cœur), Course authoring (support, fournisseur de Learning) et Authentication (générique). L'authentification est construite en interne (ADR-006).

**Décision**
Deux services, chacun propriétaire de sa base :
- **Identity** : comptes, connexion, jetons, verrouillage, préférences du compte (dont le mode sobre) ;
- **Learning** : le contexte Learning et le contexte Course authoring, en deux modules séparés du même service.

Learning vérifie lui-même les jetons d'accès avec la clé publique d'Identity, sans l'appeler à chaque requête. Aucun service ne lit la base de l'autre. Un seul échange direct entre eux : à la suppression d'un compte (ENF-11), Identity appelle d'abord un point d'entrée interne de Learning, qui efface les tentatives et la progression de l'apprenant, puis supprime le compte.

**Critères (ISO/IEC 25010)**
Maintenabilité (modularité : un service par frontière de contexte), sécurité (les données d'authentification sont isolées), fiabilité (Learning sert un apprenant déjà connecté même si Identity est indisponible).

**Alternatives écartées**
- Trois services, avec Course authoring à part : la publication d'une Lesson devrait traverser le réseau vers Learning, avec une synchronisation à gérer, pour un contexte aux règles simples ; et la limite du cadrage serait dépassée.
- Un monolithe modulaire : plus simple, mais contraire au syllabus.
- Un bus de messages pour la suppression de compte : plus découplé, mais une brique d'infrastructure de plus pour un seul échange.

**Conséquences**
+ La frontière entre les deux services suit une frontière de contexte : ils échangent très peu.
+ Course authoring reste un module à part dans Learning : on pourra l'extraire en service si ses règles grossissent.
− Si l'appel d'Identity à Learning échoue, la suppression du compte est refusée et doit être relancée : aucune donnée orpheline, au prix d'une suppression parfois à refaire.
− Deux services à déployer, superviser et tester.
− Learning fait confiance au rôle porté par le jeton pour ouvrir les fonctions de création de Lessons.

### ADR-006 · Authentification construite en interne

Statut : acceptée (2026-11-26)

**Contexte**
La modélisation stratégique classait l'authentification en sous-domaine générique « qu'on achète ». La spécification du MVP fixe pourtant des exigences précises : mots de passe hachés (ENF-07), verrouillage après 5 échecs en 15 minutes (ENF-10), effacement complet des données personnelles (ENF-11), données minimales et aucun traceur (ENF-09). Les comptes administrateurs sont créés hors de l'application (RG-14).

**Décision**
Le service Identity gère lui-même l'authentification :
- mots de passe hachés avec **Argon2id**, au minimum aux paramètres recommandés par l'OWASP (19 Mio de mémoire, 2 itérations, parallélisme de 1) ;
- jeton d'accès **JWT signé en EdDSA**, valable 15 minutes, portant l'identifiant et le rôle ;
- jeton de rafraîchissement opaque et aléatoire, valable 30 jours, conservé dans Redis sous forme hachée (SHA-256) et remplacé à chaque usage ;
- sur le téléphone, les jetons sont rangés dans le stockage sécurisé du système (Keystore d'Android) ;
- verrouillage : un compteur d'échecs par compte dans Redis, qui expire au bout de 15 minutes ; au cinquième échec, le compte est bloqué pour 15 minutes ;
- le même message d'erreur, que le compte existe ou non ;
- les comptes administrateurs sont créés par un script en ligne de commande du service.

**Critères (ISO/IEC 25010)**
Sécurité (confidentialité, intégrité, authenticité), conformité au RGPD, maintenabilité (des exigences vérifiables par des tests).

**Alternatives écartées**
- Un fournisseur d'identité hébergé (Auth0, Supabase Auth…) : moins de code, mais ENF-07 et ENF-10 deviendraient « déléguées au fournisseur », un sous-traitant traiterait des données personnelles, et la suppression d'un compte demanderait un appel de plus.
- Un serveur d'identité à installer (Keycloak) : complet, mais une brique lourde à exploiter pour deux rôles.
- bcrypt : éprouvé, mais limité aux 72 premiers octets du mot de passe ; Argon2id est conçu pour consommer de la mémoire, ce qui freine les attaques par carte graphique.
- Des sessions côté serveur, vérifiées à chaque requête : révocation immédiate, mais Learning devrait interroger Identity à chaque appel (ADR-005).

**Conséquences**
+ ENF-07, ENF-09, ENF-10 et ENF-11 sont tenues telles qu'écrites, et testables.
+ Learning vérifie les jetons seul, avec la clé publique.
− Un jeton d'accès reste valable jusqu'à 15 minutes après une déconnexion ou une suppression de compte.
− Le verrouillage par compte permet à un tiers qui connaît une adresse e-mail de bloquer ce compte pendant 15 minutes : compromis accepté.
− La sécurité de l'authentification est sous notre responsabilité : garde de la clé de signature, mises à jour des dépendances.
− Remplace, sur ce point, le §2 de ce document et la modélisation stratégique (« on achète »).

### ADR-007 · Monorepo avec les workspaces npm

Statut : acceptée (2026-11-26)

**Contexte**
Le projet comprend une application mobile et deux services, tous en TypeScript (ADR-004, ADR-005). L'application et les services partagent les contrats de l'API : la forme des requêtes et des réponses. Le domaine Learning vit aujourd'hui à la racine du dépôt (`src/learning`). Les règles de correction ne doivent jamais être embarquées dans l'application : les bonnes réponses ne quittent pas le serveur (§1).

**Décision**
Un seul dépôt, organisé en workspaces npm :

```
apps/mobile/           application React Native (Expo)
services/identity/     service Identity
services/learning/     service Learning (src/learning et tests/learning y migrent)
packages/contracts/    types des requêtes et réponses de l'API, sans logique
```

L'application ne dépend que de `packages/contracts`. Le domaine Learning n'est pas un paquet partagé : il reste à l'intérieur de son service.

**Critères (ISO/IEC 25010)**
Maintenabilité (un changement de contrat se fait en un seul commit, des deux côtés), compatibilité (un contrat typé, partagé), sécurité (le domaine n'est pas importable par l'application).

**Alternatives écartées**
- Un dépôt par application et par service : les contrats seraient des paquets à publier et à versionner, avec trois intégrations continues et des modifications éclatées sur plusieurs dépôts.
- pnpm, ou un outil de monorepo (Nx, Turborepo) : plus rapides, mais les liens symboliques de pnpm posent des difficultés connues au bundler de React Native, et un outil de plus n'apporte rien à cette taille de projet.

**Conséquences**
+ Une seule intégration continue, qui teste l'ensemble à chaque modification.
+ Le compilateur signale toute rupture de contrat entre l'application et un service.
− Le dépôt existant est à réorganiser : `src/learning` et `tests/learning` partent dans `services/learning`.
− Metro, le bundler de React Native, doit fonctionner avec les workspaces ; les versions récentes d'Expo le configurent elles-mêmes, à vérifier au premier sprint.

### ADR-008 · API REST avec Express 5

Statut : acceptée (2026-11-26)

**Contexte**
Le syllabus impose une API REST. Le §5 de ce document décrit déjà les échanges en REST (`POST /attempts/{id}/answers`) et la traduction des erreurs métier en codes HTTP. En architecture hexagonale, le framework web n'est qu'un adaptateur primaire. Le projet cumule déjà plusieurs nouveautés pour moi (hexagonal, DDD, React Native, audio) ; je connais Express.

**Décision**
Chaque service expose une API REST/JSON avec Express 5, cantonné à l'infrastructure (`infrastructure/http`) : il reçoit la requête, valide sa forme, appelle un cas d'usage, puis traduit la réponse ou l'erreur. Les routes sont préfixées par `/api/v1`. La validation se fait à deux niveaux :
- la forme (champs présents, types) à l'entrée, avec des schémas Zod ;
- les règles métier (RG-06, RG-07…) dans le domaine, qui reste la seule source de vérité.

**Critères (ISO/IEC 25010)**
Maintenabilité (le framework se remplace sans toucher au cœur), fiabilité (Express 5 transmet au gestionnaire d'erreurs les erreurs des fonctions asynchrones), maîtrise du risque sur 35 h.

**Alternatives écartées**
- NestJS : structure et injection de dépendances intégrées, mais il impose sa propre organisation en modules, qui brouille la frontière hexagonale que le projet doit rendre visible ; et il s'apprend.
- Fastify : plus rapide, validation intégrée, mais un outil de plus à apprendre sans besoin de performance identifié.
- GraphQL : souple pour le client, mais hors du cadre imposé, et plus complexe à sécuriser et à mettre en cache.

**Conséquences**
+ Le cœur ne connaît pas Express : changer de framework ne touche que l'adaptateur.
+ Les schémas Zod peuvent produire les types de `packages/contracts`.
− Aucune structure imposée : l'organisation repose sur les conventions du projet, à vérifier par un test d'architecture.
− Deux niveaux de validation : veiller à ne pas recopier les règles métier dans les schémas.

### ADR-009 · Format JSON des séquences musicales

Statut : acceptée (2026-11-26)

**Contexte**
Une question d'ear training porte une séquence de notes à faire entendre (RG-07). Le cadrage retenait le MIDI comme format source ; la modélisation stratégique prévoyait de stocker les fichiers MIDI dans un service de médias externe. Le contenu doit rester léger, modifiable par l'administrateur depuis l'application, et servir au son puis, plus tard, à l'affichage d'une partition. Le chapitre 2 travaille les intervalles : deux notes jouées l'une après l'autre (intervalle mélodique) ou ensemble (intervalle harmonique).

**Décision**
Une séquence est un objet JSON stocké avec la question :

```json
{
  "tempo": 60,
  "notes": [
    { "pitch": 60, "start": 0, "duration": 1 },
    { "pitch": 67, "start": 1, "duration": 1 }
  ]
}
```

- `pitch` : numéro de note MIDI (60 = do central) ;
- `start` et `duration` : en temps, au tempo indiqué ; deux notes de même `start` sonnent ensemble ;
- règles de validité, vérifiées dans le domaine : au moins une note, des durées positives, des hauteurs comprises dans l'étendue de la banque de sons (ADR-010).

**Critères (ISO/IEC 25010)**
Maintenabilité (lisible, testable, versionné avec les questions), efficacité (quelques dizaines d'octets par question, ENF-06), portabilité (convertible en fichier MIDI standard ou en partition).

**Alternatives écartées**
- Des fichiers MIDI (.mid) : format standard, mais binaire, stocké à part (service de médias), illisible dans une revue de code et plus difficile à valider.
- Une notation texte (« C4 G4 ») : compacte, mais un analyseur à écrire et à maintenir, et elle exprime mal les durées et la simultanéité.

**Conséquences**
+ Plus de service de médias pour l'audio : les séquences voyagent avec les questions.
+ Une seule source pour le son et, plus tard, pour la partition.
− Format maison : sa documentation et ses règles de validité sont à notre charge.
− Afficher une partition demandera des informations absentes aujourd'hui (armure, mesure) : le format évoluera, avec un numéro de version si besoin.

### ADR-010 · Son produit à partir d'une banque d'échantillons embarquée

Statut : proposée (2026-11-26), à confirmer par le prototype audio du premier sprint

**Contexte**
Le son doit démarrer moins de 200 ms après l'action « Écouter » (cible d'ENF-12), sans téléchargement de fichier audio lourd (ENF-06). Le cadrage identifiait le synthétiseur MIDI tiers comme un risque (latence, écarts entre plateformes). Les intervalles harmoniques exigent de jouer deux notes exactement en même temps (ADR-009).

**Décision**
L'application joue les séquences à partir d'une petite banque d'échantillons de piano, intégrée à l'application :
- un échantillon par demi-ton, de do 3 à do 6 (37 notes, numéros MIDI 48 à 84), sans transposition ;
- des fichiers mono et courts (environ 1,5 s), au format OGG Vorbis, lu nativement par Android ; budget total : moins de 1 Mo ;
- une banque sous licence libre (CC0 ou CC-BY), dont la source et la licence sont citées dans le dépôt ;
- une bibliothèque qui programme les sons sur l'horloge audio, pour démarrer deux notes au même instant ; candidate : `react-native-audio-api`, qui reproduit la Web Audio API ;
- en mode sobre (ENF-05), rien n'est préchargé : les échantillons d'une question sont chargés au premier « Écouter ».

**Critères (ISO/IEC 25010)**
Efficacité de performance (latence), utilisabilité (un timbre réaliste pour un public de musiciens), maintenabilité (aucun module natif à écrire), sobriété (poids embarqué borné).

**Alternatives écartées**
- La synthèse par oscillateurs : aucun fichier, mais un timbre de sinusoïde peu musical.
- Un module natif (synthétiseur MIDI d'Android, FluidSynth) : aucun échantillon à gérer, mais du code Kotlin et un pont vers React Native à écrire et à maintenir, pour une latence incertaine.
- Une SoundFont générale (General MIDI) : tous les instruments, mais des dizaines de mégaoctets.

**Conséquences**
+ Aucune transposition à la lecture : le timbre reste fidèle sur toute l'étendue.
+ ENF-06 est reformulée : le son n'est plus « synthétisé », il est produit sur l'appareil à partir d'échantillons embarqués.
− L'étendue est limitée à trois octaves : une séquence qui en sort est refusée à la création (ADR-009).
− En mode sobre, le premier son d'une question peut dépasser la cible de latence : à mesurer au prototype.
− Le prototype peut remettre en cause la bibliothèque candidate ; le principe de la banque embarquée, lui, est acquis.

### ADR-011 · Persistance : PostgreSQL et Redis

Statut : acceptée (2026-11-26), modifiée par ADR-012 (2026-12-11)

**Contexte**
Le syllabus impose une base multi-paradigmes (relationnelle et NoSQL). Chaque service est propriétaire de ses données (ADR-005). Les données du MVP n'ont pas les mêmes besoins : les règles de cohérence (e-mail unique, une Lesson dans un seul chapitre, tentatives conservées) appellent des contraintes et des transactions ; les données d'authentification à courte durée de vie appellent une expiration automatique.

**Décision**

| Donnée                                                                       | Service  | Base                                                        | Pourquoi                                                                                                                                                                                          | Ce que ça coûte                                                      |
|------------------------------------------------------------------------------|----------|-------------------------------------------------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------|
| Comptes : e-mail, pseudo, mot de passe haché, rôle, préférences (mode sobre) | Identity | PostgreSQL                                                  | Unicité de l'e-mail garantie par une contrainte (RG-01) ; transactions                                                                                                                            | —                                                                    |
| Jetons de rafraîchissement                                                   | Identity | Redis                                                       | Expiration native ; révocation par suppression de la clé                                                                                                                                          | Perdus si Redis redémarre sans persistance : persistance AOF activée |
| Compteurs d'échecs de connexion                                              | Identity | Redis                                                       | Incrément atomique, expiration au bout de 15 minutes (ENF-10)                                                                                                                                     | Un redémarrage remet les compteurs à zéro : acceptable               |
| Chapitres et Lessons                                                         | Learning | PostgreSQL, questions en JSONB                              | Ordre des chapitres et appartenance des Lessons en relationnel (RG-02 à RG-04) ; contenu des questions, de forme variable selon la modalité et porteur des séquences (ADR-009), en document JSONB | La forme du JSON est vérifiée par le domaine, pas par la base        |
| Tentative en cours                                                           | Learning | Redis (ADR-012, remplace la ligne "Tentatives et réponses") | Donnée éphémère : expiration native (RG-08)                                                                                                                                                       | Perdue si Redis s'arrête brutalement : persistance AOF               |
| Progression : première réussite de chaque Lesson, chapitres validés          | Learning | PostgreSQL                                                  | Aggregate `Progression`, lu à chaque ouverture du parcours ; seule la première réussite est gardée (RG-10)                                                                                        | -                                                                    |

Une seule instance PostgreSQL, avec une base par service ; aucun service ne lit la base de l'autre. L'outil d'accès aux données (SQL écrit à la main, query builder ou ORM) relève du modèle de données.

**Critères (ISO/IEC 25010)**
Fiabilité (intégrité, transactions), efficacité (expiration native plutôt que des purges programmées), maintenabilité (deux bases, chacune employée pour ce qu'elle fait de mieux).

**Alternatives écartées**
- MongoDB pour le contenu des Lessons : un modèle document naturel, mais une troisième base à exploiter, et l'appartenance des Lessons aux chapitres perdrait ses contraintes d'intégrité ; JSONB couvre le besoin de souplesse.
- Tout dans PostgreSQL : possible, mais l'expiration des compteurs et des jetons serait à programmer, et le syllabus impose le multi-paradigme.
- Les préférences dans Redis : rapide, mais elles doivent durer et suivre le compte (US-18).

**Conséquences**
+ Deux bases, chacune justifiée par un besoin précis : le relationnel pour l'intégrité, le clé-valeur pour l'éphémère.
+ La suppression d'un compte (ENF-11) se fait par identifiant dans chaque base.
− Deux technologies à installer, sauvegarder et superviser (Docker Compose, exporteurs Prometheus).
- Learning n'utilise pas Redis : le multi-paradigme repose sur le service Identity. *Levé par ADR-012.*

### ADR-012 · Tentative en cours dans Redis, avec expiration

Statut : acceptée (2026-12-11). Modifie ADR-011.

**Contexte**
La spécification v1.1 (arbitrages du 06/12) ne conserve que la première réussite d'une Lesson, sous forme de résumé ; une tentative abandonnée ou échouée disparaît (RG-08, RG-10). Les bonnes réponses ne quittent jamais le serveur (§1) : la tentative en cours, qui les contient (ADR-002), doit donc vivre côté serveur entre deux réponses. Or une application mobile peut disparaître sans prévenir (application fermée de force, réseau perdu, batterie vide), et les jetons sans session côté serveur (ADR-006) ne lui donnent aucune "fin de session" à détecter.

**Décision**
- L'aggregate `Attempt` en cours est enregistré dans Redis, en JSON, sous la clé `learning:tentative:{id}`.
- Expiration de 30 minutes, relancée à chaque enregistrement, donc à chaque réponse : c'est une durée d'inactivité, pas une durée totale.
- A la fin de la tentative, `AnswerQuestion` supprime la clé. Si la tentative est réussie, `WhenLessonSucceeded` enregistre le résumé dans PostgreSQL (RG-10).
- A l'abandon (US-10), l'application appelle `DELETE /api/v1/attempts/{id}` : la clé est supprimée tout de suite.
- Une tentative absente ou expirée donne `AttemptNotFound`, traduit en 404. L'application affiche "Votre leçon a expiré" et revient à la liste des leçons du chapitre.
- Chaque service a son utilisateur Redis, limité par les ACL à ses propres clés : `identity:*` pour Identity, `learning:*` pour Learning.

**Critères (ISO/IEC 25010)**
Fiabilité (RG-08 tenue sans purge programmée), sécurité (les bonnes réponses restent sur le serveur ; chaque service ne peut toucher que ses clés), efficacité (expiration native, aucune écriture relationnelle à chaque réponse), maintenabilité (seul l'adapter d'`AttemptRepository` change).

**Alternatives écartées**
- PostgreSQL, avec un statut "en cours" : une purge programmée à écrire, et RG-08 violée entre deux purges.
- La mémoire du processus Node : perdue à chaque redémarrage, et incompatible avec plusieurs instances du service.
- Le téléphone : les bonnes réponses quitteraient le serveur.
- Une expiration fixe depuis le démarrage : elle pénaliserait un apprenant lent mais actif.
- Une base logique Redis par service : simple, mais un service peut passer dans la base de l'autre d'une seule commande ; l'isolement ne serait qu'une convention, alors que les ACL le font respecter par Redis.

**Conséquences**
+ Une tentative abandonnée disparaît seule : aucune purge à écrire ni à surveiller.
+ Learning utilise Redis : le multi-paradigme ne repose plus seulement sur Identity (ADR-011).
+ Le port `AttemptRepository` garde son rôle ; seul son adapter change, en mémoire pour les tests et Redis en production.
- Une tentative en cours est perdue si Redis s'arrête brutalement entre deux écritures sur disque : la persistance AOF limite ce risque, et la perte reste bénigne (l'apprenant rejoue la Lesson).
- Après une suppression de compte (US-04), une tentative en cours peut subsister jusqu'à 30 minutes avant d'expirer. Elle ne contient que l'identifiant de l'apprenant et ses réponses.
- Deux utilisateurs Redis à configurer, avec leurs mots de passe. L'infrastructure locale (P-07) n'a encore qu'un mot de passe Redis : elle sera adaptée quand Learning se branchera sur Redis.

## 7. Vue technique du MVP (C4, niveau conteneurs)

```mermaid
flowchart TB
  L(["Apprenant<br/>[Personne]"])
  A(["Administrateur<br/>[Personne]"])

  subgraph SYS["Application d'apprentissage du solfège"]
    APP["Application mobile<br/>[React Native, Expo, TypeScript]<br/>écrans, lecture des sons (banque embarquée)"]
    PROXY["Reverse proxy<br/>[Caddy]<br/>HTTPS (ENF-08)"]
    ID["Service Identity<br/>[Node.js, Express 5]<br/>comptes, connexion, jetons, verrouillage"]
    LE["Service Learning<br/>[Node.js, Express 5]<br/>parcours, tentatives, progression, création de Lessons"]
    PG[("PostgreSQL<br/>[base relationnelle]<br/>une base par service")]
    RD[("Redis<br/>[base clé-valeur]<br/>jetons, compteurs d'échecs,<br/>tentatives en cours")]
  end

  MON["Prometheus et Grafana<br/>[supervision]"]

  L -->|utilise| APP
  A -->|utilise| APP
  APP -->|"REST/JSON sur HTTPS"| PROXY
  PROXY -->|"/api/v1/auth"| ID
  PROXY -->|"/api/v1, jeton d'accès"| LE
  ID -->|SQL| PG
  LE -->|SQL| PG
  ID -->|"commandes Redis"| RD
  LE -->|"commandes Redis"| RD
  ID -->|"suppression des données d'un apprenant<br/>REST interne"| LE
  MON -->|"collecte /metrics"| ID
  MON -->|"collecte /metrics"| LE
```

*Chaque boîte est un conteneur au sens du modèle C4 : une application ou une base qui s'exécute séparément. Docker Compose les lance tous, en local comme sur le serveur.*
