import { drizzle } from 'drizzle-orm/libsql';

import * as schema from '../database/schema';


export const tables = schema;

const runtimeConfig = useRuntimeConfig();

export const db = drizzle({ connection: {url: runtimeConfig.database.url}, schema, logger: runtimeConfig.database.logger, casing: 'snake_case' });


