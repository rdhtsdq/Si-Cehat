import { spawnSync } from "node:child_process";
import { pgSql } from "./index";

function runStep(label: string, command: string, args: string[]) {
  console.log(`\n==> ${label}...`);
  const result = spawnSync(command, args, {
    stdio: "inherit",
    env: process.env,
  });
  if (result.status !== 0) {
    throw new Error(`${label} failed with exit code ${result.status ?? 1}`);
  }
}

async function main() {
  const forceProd = process.argv.includes("--force");
  if (process.env.NODE_ENV === "production" && !forceProd) {
    throw new Error(
      "Refusing to run db:fresh in production without --force flag."
    );
  }

  console.log("==> Resetting PostgreSQL public schema...");
  await pgSql.unsafe("DROP SCHEMA IF EXISTS public CASCADE;");
  await pgSql.unsafe("CREATE SCHEMA public;");
  await pgSql.end();
  console.log("Schema public reset successfully.");

  runStep("Pushing Drizzle schema", "bunx", ["drizzle-kit", "push", "--force"]);
  runStep("Seeding baseline data", "bun", ["run", "src/server/db/seed.ts"]);

  console.log("\n✅ Migrate fresh & seed selesai!");
}

main().catch(async (err) => {
  const details =
    err instanceof AggregateError
      ? err.errors.map((e) => (e instanceof Error ? e.message : String(e))).join("; ")
      : err instanceof Error
        ? err.message || String(err)
        : String(err);
  console.error("\n❌ db:fresh gagal:", details || err);
  try {
    await pgSql.end();
  } catch {}
  process.exit(1);
});
