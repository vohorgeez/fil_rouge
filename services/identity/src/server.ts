// Squelette du service Identity : une seule route, /health, qui vérifie PostreSQL et Redis.
// Les adaptateurs (comptes, jetons) viendront avec l'implémentation ; ici on valide l'infrastructure.
import express from "express";
import pg from "pg";
import { createClient } from "redis";

const port = Number(process.env.PORT ?? 3000);
const CHECK_TIMEOUT_MS = 1000 ;

// node-postgres lit PGHOST, PGPORT, PGDATABASE, PGUSER et PGPASSWORD dans l'environnement.
const pool = new pg.Pool({ max: 5, connectionTimeoutMillis: CHECK_TIMEOUT_MS });
pool.on("error", (err) => console.error("[postgres]", err.message));

const redis = createClient({
    socket: {
        host: process.env.REDIS_HOST ?? "localhost",
        port: Number(process.env.REDIS_PORT ?? 6379),
    },
    password: process.env.REDIS_PASSWORD,
    // Sans file d'attente hors connexion, une commande échoue tout de suite si Redis est injoignable,
    // au lieu d'attendre la reconnexion : /health répond "down" au lieu de rester bloqué.
    disableOfflineQueue: true,
});
redis.on("error", (err: Error) => console.error("[redis]", err.message));
redis.connect().catch((err: Error) => console.error("[redis] connexion initiale :", err.message));

type State = "up" | "down";

async function check(probe: () => Promise<unknown>): Promise<State> {
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), CHECK_TIMEOUT_MS);
    });
    try {
        await Promise.race([probe(), timeout]);
        return "up";
    } catch {
        return "down";
    } finally {
        clearTimeout(timer);
    }
}

const app = express();

app.get("/health", async (_req, res) => {
    const [postgres, redisState] = await Promise.all([
        check(() => pool.query("SELECT 1")),
        check(() => redis.ping()),
    ]);
    const ok = postgres === "up" && redisState === "up";
    res.status(ok ? 200 : 503).json({ status: ok ? "up" : "down", postgres, redis: redisState });
});

const server = app.listen(port, () => console.log(`[identity] à l'écoute sur le port ${port}`));

// Arrêt propre : docker compose stop envoie SIGTERM.
async function shutdown(signal: string): Promise<void> {
    console.log(`[identity] ${signal} reçu, arrêt`);
    server.close();
    await Promise.allSettled([pool.end(), redis.isOpen ? redis.close() : Promise.resolve()]);
    process.exit(0);
}
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));