import { env } from "./config/env.js";
import { buildApp } from "./app.js";

async function main() {
  const app = await buildApp();

  try {
    await app.listen({ host: env.HOST, port: env.PORT });
    console.log(`Server running at http://${env.HOST}:${env.PORT}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

main();
