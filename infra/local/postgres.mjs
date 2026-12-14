import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import EmbeddedPostgres from "embedded-postgres";

const root = dirname(fileURLToPath(import.meta.url));
const databaseDir = join(root, process.env.LOCAL_PG_DIR ?? "data/pg17");
const port = Number(process.env.LOCAL_PG_PORT ?? 55433);
const user = process.env.LOCAL_PG_USER ?? "synapse";
const password = process.env.LOCAL_PG_PASSWORD;
if (!password) {
  console.error("Set LOCAL_PG_PASSWORD before starting the embedded database.");
  process.exit(1);
}
const database = process.env.LOCAL_PG_DATABASE ?? "synapse";

const pg = new EmbeddedPostgres({
  databaseDir,
  user,
  password,
  port,
  persistent: true,
  autoRehydrateSymlinks: true,
  onLog: (message) => console.log(`[postgres] ${message}`),
});

if (!existsSync(join(databaseDir, "PG_VERSION"))) {
  await pg.initialise();
}

await pg.start();

try {
  await pg.createDatabase(database);
  console.log(`[postgres] created database ${database}`);
} catch (error) {
  if (!String(error).toLowerCase().includes("already exists")) throw error;
  console.log(`[postgres] database ${database} already present`);
}

console.log(
  `[postgres] ready on 127.0.0.1:${port} (user=${user}, database=${database})`,
);

async function stop() {
  await pg.stop();
  process.exit(0);
}

process.on("SIGINT", stop);
process.on("SIGTERM", stop);
await new Promise(() => {});
