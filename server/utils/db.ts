import { existsSync, writeFileSync } from 'fs';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from '../database/schema';
import { migrate } from "drizzle-orm/libsql/migrator";
import path from 'path';



export const tables = schema;

const runtimeConfig = useRuntimeConfig();

if (!existsSync(runtimeConfig.database.url?.replace("file:", ""))) {
  console.log('Creating database file...');
  writeFileSync(runtimeConfig.database.url?.replace("file:", ""), "");
}

const drizzleConnection = drizzle({ connection: { url: runtimeConfig.database.url }, schema, logger: runtimeConfig.database.logger, casing: 'snake_case' });

migrate(drizzleConnection, { migrationsFolder: './server/database/migrations' }).then(() => {
  console.log('Database migrated successfully');
}).catch((error) => {
  console.error('Error migrating database:', error);
});

export const db = drizzleConnection;


