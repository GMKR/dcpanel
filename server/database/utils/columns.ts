import { sql } from "drizzle-orm";
import { integer, text } from "drizzle-orm/sqlite-core";
import { v7 as uuidv7 } from "uuid";

export const dbId = text().primaryKey().$defaultFn(() => uuidv7())

export const timestamps = {
  createdAt: integer({ mode: "timestamp_ms" }).default(sql`CURRENT_TIMESTAMP`),
  updatedAt: integer({ mode: "timestamp_ms" }).default(sql`CURRENT_TIMESTAMP`).$onUpdate(() => new Date())
}
