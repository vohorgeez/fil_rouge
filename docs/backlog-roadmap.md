# Backlog et roadmap du MVP

Fil rouge App Full-Stack, B3 Développement Ynov. Mathieu Vergez. v1 du 28/12/2026

Ce document découpe la spécification v1.1 (`specification_mvp.md`) et l'architecture (`Architecture.md`) en éléments de travail estimés, puis les range en six jalons datés. Les critères d'acceptation de chaque user story restent ceux de la spécification.

## 1. Hypothèses

- **Date de rendu inconnue** au 28/12/2026 (cadrage, §4 : "à confirmer"). La roadmap vise une application déployée et recettée le **30/05/2027**, ce qui laisse juin en marge et juillet pour le dossier de certification (dépôt le 19/08/2027). A recaler dès que la date est connue (question posée au cours du 05/01, F-08).
- **Capacité** : environ 7 h par semaine sur le fil rouge, en plus des préparations de cours. Le total estimé (§4) se rapporte à cette capacité ; si elle baisse, les éléments *Should* et *Could* sortent en premier.
- **Tranches verticales** : à partir du jalon J2, chaque jalon livre une fonctionnalité de bout en bout (API, base, écran), démontrable à sa date de fin.
- **Ordre des risques** : le prototype audio (risque n°1 du cadrage) passe au jalon J1, avant tout écran de Lesson.
- **Estimations** en heures, arrondies à l'heure. Le temps réel est noté à la clôture de chaque élément ; l'écart est commenté chaque fin de mois.
- **Revue de code** : chaque élément passe par une pull request, relue avant fusion (contrainte du syllabus).

## 2. Roadmap

```mermaid
gantt
    title Roadmap du MVP (hypothèse de rendu le 30/05/2027)
    dateFormat YYYY-MM-DD
    axisFormat %d/%m
    section Jalons
    Cadrage validé                  :milestone, j0, 2027-01-05, 0d
    J1 Socle et prototype audio     :j1, 2027-01-06, 2027-01-31
    J2 Compte                       :j2, 2027-02-01, 2027-02-28
    J3 Parcours                     :j3, 2027-03-01, 2027-03-28
    J4 Lessons et progression       :j4, 2027-03-29, 2027-04-25
    J5 Administration et transverse :j5, 2027-04-26, 2027-05-16
    J6 Exploitation et recette      :j6, 2027-05-17, 2027-05-30
    Rendu visé                      :milestone, r, 2027-05-30, 0d
    section Cours qui alimentent
    Backend et microservices        :milestone, c1, 2027-01-29, 0d
    Qualité et testing              :milestone, c2, 2027-02-01, 0d
    DevOps et déploiement continu   :milestone, c3, 2027-02-15, 0d
    Clean code et refactoring       :milestone, c4, 2027-02-16, 0d
    Echange de données              :milestone, c5, 2027-03-01, 0d
    Développement mobile            :milestone, c6, 2027-03-22, 0d
```

| Jalon                           | Dates         | Ce qui est démontrable à la fin                                                                                                                   |
|---------------------------------|---------------|---------------------------------------------------------------------------------------------------------------------------------------------------|
| J0                              | 05/01         | Cadrage, spécification et architecture validés au cours fil rouge                                                                                 |
| J1 Socle et prototype audio     | 06/01 → 31/01 | Monorepo, CI verte avec couverture, domaine Learning aligné sur la spec v1.1, une séquence jouée sur un téléphone Android avec sa latence mesurée |
| J2 Compte                       | 01/02 → 28/02 | Inscription, connexion et déconnexion depuis l'application, environnement de tests complet en Docker Compose, analyse statique dans la CI         |
| J3 Parcours                     | 01/03 → 28/03 | Parcours, chapitres et explications affichés depuis l'API, contenu du MVP rédigé                                                                  |
| J4 Lessons et progression       | 29/03 → 25/04 | Une Lesson de lecture et une d'ear training jouées de bout en bout, progression enregistrée, chapitre suivant débloqué                            |
| J5 Administration et transverse | 26/04 → 16/05 | Un administrateur crée et publie une Lesson jouable aussitôt, suppression de compte, mode sobre                                                   |
| J6 Exploitation et recette      | 17/05 → 30/05 | Application déployée et supervisée, PV de recette signé, démo faite                                                                               |

## 3. Backlog

Colonnes : *Origine* = user story, exigence, ADR ou compétence du titre visée ; *Est.* = estimation ; *Réel* = temps passé, noté à la clôture.

### J1 · Socle et prototype audio (06/01 → 31/01)

| ID   | Elément                                                                                                                                                                                        | Origine                  | Est. (h) | Dépend de | Réel (h) |
|------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------------------|----------|-----------|----------|
| B-01 | Monorepo en workspaces npm : `services/identity`, `services/learning`, `apps/mobile`, scripts communs                                                                                          | ADR-007                  | 2        |           |          |
| B-02 | Migrer le code du 22/10 vers `services/learning` et l'aligner sur la spec v1.1 : déverrouillage par chapitre (`ChapterLocked`), une seule bonne réponse, `findById`, progression par chapitres | Architecture §4          | 6        | B-01      |          |
| B-03 | CI GitHub Actions : lint ESLint, vérification des types, tests, couverture minimale de 70 %                                                                                                    | Cadrage §4, C1.05, C3.07 | 4        | B-01      |          |
| B-04 | Test d'architecture : le domaine n'importe ni l'application ni l'infrastructure                                                                                                                | ADR-008, C1.02           | 2        | B-02      |          |
| B-05 | Squelette de l'application Expo (build de développement), navigation entre écrans vides                                                                                                        | ADR-004                  | 3        | B-01      |          |
| B-06 | Prototype audio : jouer une séquence JSON avec la banque d'échantillons sur Android, mesurer la latence                                                                                        | ADR-009, ADR-010, ENF-12 | 6        | B-05      |          |

### J2 · Compte (01/02 → 28/02)

| ID   | Elément                                                                                              | Origine                       | Est. (h) | Dépend de  | Réel (h) |
|------|------------------------------------------------------------------------------------------------------|-------------------------------|----------|------------|----------|
| B-07 | Adapter PostgreSQL d'Identity : table COMPTE, migrations, index unique sur l'e-mail                  | Modèle de données, RG-01      | 3        | B-01       |          |
| B-08 | US-01 S'inscrire : API, hachage Argon2id                                                             | US-01, ENF-07                 | 4        | B-07       |          |
| B-09 | US-02 Se connecter : jeton d'accès JWT, jeton de rafraîchissement dans Redis, blocage après 5 échecs | US-02, ADR-006, ENF-10        | 6        | B-08       |          |
| B-10 | US-03 Se déconnecter                                                                                 | US-03                         | 1        | B-09       |          |
| B-11 | Ecrans d'inscription et de connexion, accessibles (contrastes, libellés TalkBack, cibles de 48 dp)  | US-01, US-02, ENF-01 à ENF-04 | 6        | B-05, B-09 |          |
| B-12 | Environnement de tests multi-tiers en Docker Compose : services, bases, données de test              | C4.05                         | 3        | B-07       |          |
| B-13 | Analyse statique SonarQube Cloud dans la CI                                                          | C1.05                         | 2        | B-03       |          |

### J3 · Parcours (01/03 → 28/03)

| ID   | Elément                                                                                                                                                                              | Origine                      | Est. (h) | Dépend de        | Réel (h) |
|------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|------------------------------|----------|------------------|----------|
| B-14 | Adapters PostgreSQL de Learning : CHAPITRE, LESSON (questions en JSONB), REUSSITE, VALIDATION_CHAPITRE ; déclencheur de RG-03 ; erreurs d'accès aux données journalisées par gravité | ADR-011, RG-03, C1.04, C1.10 | 6        | B-02             |          |
| B-15 | US-05 Voir le parcours (`GetPath`)                                                                                                                                                   | US-05                        | 2        | B-14             |          |
| B-16 | US-06 et US-07 Ouvrir un chapitre, lire son explication (`OpenChapter`)                                                                                                              | US-06, US-07                 | 2        | B-14             |          |
| B-17 | Ecrans parcours, chapitre et explication, états écrits en toutes lettres                                                                                                             | US-05 à US-07, ENF-02        | 6        | B-11, B-15, B-16 |          |
| B-18 | Rédiger le contenu du MVP : explications des chapitres 1 et 2, 9 Lessons en JSON                                                                                                     | Cadrage §5                   | 8        |                  |          |

### J4 · Lessons et progression (29/03 → 25/04)

| ID   | Elément                                                                                         | Origine                     | Est. (h) | Dépend de  | Réel (h) |
|------|-------------------------------------------------------------------------------------------------|-----------------------------|----------|------------|----------|
| B-19 | Adapter Redis des tentatives : expiration de 30 min d'inactivité, utilisateur Redis par service | ADR-012                     | 3        | B-02       |          |
| B-20 | US-08 et US-09 Démarrer une Lesson, répondre aux questions (`StartAttempt`, `AnswerQuestion`)   | US-08, US-09, RG-07 à RG-09 | 4        | B-14, B-19 |          |
| B-21 | US-10 Quitter une Lesson en cours (`AbandonAttempt`)                                            | US-10                       | 1        | B-20       |          |
| B-22 | US-11 et US-12 Valider une Lesson, débloquer le chapitre suivant (`WhenLessonSucceeded`)        | US-11, US-12, RG-10 à RG-12 | 3        | B-20       |          |
| B-23 | Ecran de Lesson de lecture : partition affichée, QCM, résultat écrit en toutes lettres          | US-08, ENF-02               | 6        | B-17, B-20 |          |
| B-24 | Ecran de Lesson d'ear training : écoute de la séquence, QCM                                     | US-09, ENF-12               | 4        | B-06, B-23 |          |
| B-25 | US-13 Consulter ma progression : API et écran                                                   | US-13                       | 3        | B-22       |          |

### J5 · Administration et transverse (26/04 → 16/05)

| ID   | Elément                                                                                   | Origine                       | Est. (h) | Dépend de   | Réel (h) |
|------|-------------------------------------------------------------------------------------------|-------------------------------|----------|-------------|----------|
| B-26 | US-14 Créer une Lesson en brouillon, la publier : API et écran administrateur             | US-14, RG-04 à RG-07, RG-16   | 6        | B-20        |          |
| B-27 | US-15 Modifier une Lesson                                                                 | US-15, RG-15                  | 3        | B-26        |          |
| B-28 | US-16 Prévisualiser une Lesson                                                            | US-16                         | 2        | B-26        |          |
| B-29 | US-04 Supprimer mon compte : appel d'Identity vers Learning, effacement des données       | US-04, ADR-005, ENF-11, C4.04 | 3        | B-09, B-14 |          |
| B-30 | US-18 Mode sobre : pas de préchargement des sons, pas d'animation, illustrations allégées | US-18, ENF-05, C3.06          | 3        | B-23        |          |
| B-31 | US-19 Respecter la taille de texte du système                                             | US-19, ENF-04                 | 1        | B-17        |          |
| B-32 | US-17 Supprimer une Lesson (*Could*)                                                      | US-17, RG-17                  | 1        | B-26        |          |
| B-33 | Analyse des risques de sécurité de l'application, audit RGAA des écrans réalisés          | C1.08, C1.07                  | 3        | B-25        |          |

### J6 · Exploitation et recette (17/05 → 30/05)

| ID   | Elément                                                                                           | Origine                   | Est. (h) | Dépend de | Réel (h) |
|------|---------------------------------------------------------------------------------------------------|---------------------------|----------|-----------|----------|
| B-34 | Déploiement continu de l'API sur Scalingo depuis la CI, HTTPS                                     | Cadrage §4, ENF-08, C2.11 | 4        | B-03      |          |
| B-35 | Monitoring : Prometheus et un tableau de bord Grafana                                             | Cadrage §4                | 4        | B-34      |          |
| B-36 | Checklist de mise en production, bon à intégrer et engagements de service                         | C2.11                     | 1        | B-34      |          |
| B-37 | Test de charge de l'API déployée, dimensionnement justifié                                        | C1.06                     | 2        | B-34      |          |
| B-38 | Mesures de qualité du code objet : charte de nommage, taux de réutilisation, taux de commentaires | C1.09                     | 2        | B-13      |          |
| B-39 | Recette : cahier de recette, PV de réception signé par l'intervenant                              | C2.09                     | 2        | B-33      |          |
| B-40 | Démonstration et bordereau de recette                                                             | C2.10                     | 2        | B-39      |          |
| B-41 | Mise à jour de la documentation : diagrammes C4, ADR, README                                      | Cadrage §5                | 2        | B-40      |          |

## 4. Charge

| Jalon                           | Semaines | Est. (h) | Moyenne par semaine (h) |
|---------------------------------|----------|----------|-------------------------|
| J1 Socle et prototype audio     | 4        | 23       | 5,8                     |
| J2 Compte                       | 4        | 25       | 6,3                     |
| J3 Parcours                     | 4        | 24       | 6,0                     |
| J4 Lessons et progression       | 4        | 24       | 6,0                     |
| J5 Administration et transverse | 3        | 22       | 7,3                     |
| J6 Exploitation et recette      | 2        | 19       | 9,5                     |
| **Total**                       | **21**   | **137**  | **6,5**                 |

Le jalon J6 est le plus chargé par semaine : si le jalon J5 déborde, B-32 (*Could*) puis B-27 et B-28 (*Should*) passent après le rendu.

## 5. Hors backlog

Ces travaux ont leur propre ticket et ne sont pas comptés ci-dessus : maquettes accessibles (F-06), validation du cadrage (F-08), préparations de cours (P-09 à P-22), mise à niveau TypeScript et React (P-12).