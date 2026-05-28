import { runGather } from "../gatherer.js";

try {
  const result = await runGather();
  console.log(
    JSON.stringify(
      {
        ok: true,
        run: result.run,
        failures: result.failures,
      },
      null,
      2,
    ),
  );
} catch (error) {
  console.error(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : String(error) }, null, 2));
  process.exitCode = 1;
}
