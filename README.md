# Fil rouge : Solfy, application d'apprentissage du solfège

Projet fil rouge du B3 Développement (Ynov). Documentation dans [`docs/`](docs/) : cadrage, spécification du MVP, architecture et ADR, modèle de données.

## Infrastructure locale

Prérequis : Docker Desktop (ou Docker Engine avec le plugin Compose).

```sh
cp .env.example .env    # puis remplacer chaque mot de passe
docker compose up -d --build
docker compose ps       # postgres, redis et identity doivent être "healthy"
curl http://localhost:3000/health
```

Réponse attendue : `{"status":"up","postgres":"up","redis":"up"}`. Si une dépendance tombe, `/health` répond 503 et indique laquelle.

| Conteneur  | Rôle                                                                             | Exposé sur la machine |
|------------|----------------------------------------------------------------------------------|-----------------------|
| `postgres` | Une instance, une base par service : `identity` et `learning` (ADR-005, ADR-011) | Non                   |
| `redis`    | Persistance AOF (ADR-011)                                                        | Non                   |
| `identity` | Squelette du service Identity (Express 5, TypeScript)                            | `127.0.0.1:3000`      |

### Vérifications

```sh
# Chaque utilisateur ne peut se connecter qu'à sa base : la commande doit échouer
# ("User does not have CONNECT privilege").
docker compose exec postgres psql -U identity -d learning -c "select 1"

# Persistance : les données survivent à down puis up...
docker compose down && docker compose up -d

# ...et down -v efface les volumes (le script d'initialisation se rejoue alors).
docker compose down -v

# Le service tourne sous un utilisateur non-root.
docker compose exec identity whoami # node

# Journeaux d'un conteneur
docker compose logs -f identity
```

Le script `infra/postgres/init/01-bases-par-service.sh` ne s'exécute que si le volume de PostgreSQL est vide : après l'avoir modifié, relancer avec `docker compose down -v`.