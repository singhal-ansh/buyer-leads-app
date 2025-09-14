// src/lib/db.ts
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

// Use explicit connection parameters
const client = postgres({
  host: 'db.iptordxgtfcpwizwouqc.supabase.co',
  port: 5432,
  database: 'postgres',
  username: 'postgres',
  password: 'ySRjCuR2XxcirgTv',
  ssl: 'require',
  prepare: false
});

export const db = drizzle(client, { schema });