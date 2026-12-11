import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.ts";
import { env } from "./env.ts";
import { logger } from "./logger.ts";

const adapter = new PrismaPg(
  { connectionString: env.DATABASE_URL },
  {
    onPoolError: (err) => {
      logger.error({ err }, "Unexpected PostgreSQL pool error");
    },
  },
);

export const prisma = new PrismaClient({ adapter });

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}
