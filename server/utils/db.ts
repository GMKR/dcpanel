import { drizzle } from 'drizzle-orm/libsql';

import * as schema from '../database/schema';


export const tables = schema;


export const db = drizzle({ connection: {url: process.env.DATABASE_URL!}, schema, logger: process.env.DATABASE_LOGGER === 'true', casing: 'snake_case' });


