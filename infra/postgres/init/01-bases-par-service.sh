#!/bin/sh
# Une base et un utilisateur par service (ADR-005, ADR-011).
# Chaque utilisateur ne peut se connecter qu'à sa propre base : l'isolation est garantie par PostgreSQL.
# Exécuté par l'image officielle au premier démarrage, quand le volume est vide.

: "${IDENTITY_DB_PASSWORD:?IDENTITY_DB_PASSWORD manquant}"
: "${LEARNING_DB_PASSWORD:?LEARNING_DB_PASSWORD manquant}"

psql -v ON_ERROR_STOP=1 \
    --username "$POSTGRES_USER" \
    --dbname postgres \
    -v identity_password="$IDENTITY_DB_PASSWORD" \
    -v learning_password="$LEARNING_DB_PASSWORD" <<'EOSQL'
CREATE ROLE identity LOGIN PASSWORD :'identity_password';
CREATE ROLE learning LOGIN PASSWORD :'learning_password';

CREATE DATABASE identity OWNER identity;
CREATE DATABASE learning OWNER learning;

-- Par défaut, PUBLIC (tout le monde) a le droit CONNECT sur chaque base.
-- On le retire : seul le propriétaire (et le superutilisateur) peut s'y connecter.
REVOKE CONNECT, TEMPORARY ON DATABASE identity FROM PUBLIC;
REVOKE CONNECT, TEMPORARY ON DATABASE learning FROM PUBLIC;
EOSQL