import { loadEnv } from "../src/lib/load-env";

loadEnv();

async function main() {
  const { processPendingJobs } = await import("../src/lib/jobs");
  const { prisma } = await import("../src/lib/prisma");
  try {
    const result = await processPendingJobs();
    console.log(
      `Processed ${result.processed} job(s), failed ${result.failed}, deferred ${result.deferred}, reminders sent ${result.remindersSent}.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
