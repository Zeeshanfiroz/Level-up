import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { getServerEnv } from "./env";
import { isNetlify } from "./env-schema";

const databaseGlobal = globalThis as unknown as {
  levelupDatabase?: PrismaClient;
};

export function getDatabase() {
  const serverless = isNetlify(process.env);
  databaseGlobal.levelupDatabase ??= new PrismaClient({
    adapter: new PrismaPg({
      connectionString: getServerEnv().DATABASE_URL,
      max: serverless ? 2 : 10,
      connectionTimeoutMillis: serverless ? 10000 : 5000,
    }),
  });
  return databaseGlobal.levelupDatabase;
}
