import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { getServerEnv } from "./env";

const databaseGlobal = globalThis as unknown as {
  levelupDatabase?: PrismaClient;
};

export function getDatabase() {
  databaseGlobal.levelupDatabase ??= new PrismaClient({
    adapter: new PrismaPg({
      connectionString: getServerEnv().DATABASE_URL,
      max: 10,
      connectionTimeoutMillis: 5000,
    }),
  });
  return databaseGlobal.levelupDatabase;
}
