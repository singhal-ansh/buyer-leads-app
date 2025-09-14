// src/lib/schema.ts
import { pgTable, text, timestamp, integer, jsonb } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';
import { sql } from 'drizzle-orm';
import { z } from 'zod';

// Users table
export const users = pgTable('user', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  name: text('name'),
  email: text('email').notNull().unique(),
  emailVerified: timestamp('emailVerified', { mode: 'date' }),
  image: text('image'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Buyers table
export const buyers = pgTable('buyer', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  fullName: text('full_name').notNull(),
  email: text('email'),
  phone: text('phone').notNull(),
  city: text('city').notNull(),
  propertyType: text('property_type').notNull(),
  bhk: text('bhk'),
  purpose: text('purpose').notNull(),
  budgetMin: integer('budget_min'),
  budgetMax: integer('budget_max'),
  timeline: text('timeline').notNull(),
  source: text('source').notNull(),
  status: text('status').default('New').notNull(),
  notes: text('notes'),
  tags: text('tags').array(),
  ownerId: text('owner_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Buyer history table
export const buyerHistory = pgTable('buyer_history', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  buyerId: text('buyer_id').references(() => buyers.id, { onDelete: 'cascade' }).notNull(),
  changedBy: text('changed_by').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  changedAt: timestamp('changed_at').defaultNow().notNull(),
  diff: jsonb('diff').notNull(),
});

// Zod validation schema
export const buyerZodSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters').max(80, 'Full name must be less than 80 characters'),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  phone: z.string().regex(/^\d{10,15}$/, 'Phone must be 10-15 digits'),
  city: z.enum(['Chandigarh', 'Mohali', 'Zirakpur', 'Panchkula', 'Other']),
  propertyType: z.enum(['Apartment', 'Villa', 'Plot', 'Office', 'Retail']),
  bhk: z.enum(['1', '2', '3', '4', 'Studio']).optional(),
  purpose: z.enum(['Buy', 'Rent']),
  budgetMin: z.number().min(0, 'Budget must be positive').optional(),
  budgetMax: z.number().min(0, 'Budget must be positive').optional(),
  timeline: z.enum(['0-3m', '3-6m', '>6m', 'Exploring']),
  source: z.enum(['Website', 'Referral', 'Walk-in', 'Call', 'Other']),
  status: z.enum(['New', 'Qualified', 'Contacted', 'Visited', 'Negotiation', 'Converted', 'Dropped']),
  notes: z.string().max(1000, 'Notes must be less than 1000 characters').optional(),
  tags: z.array(z.string()).optional(),
}).refine((data) => {
  if (['Apartment', 'Villa'].includes(data.propertyType)) {
    return data.bhk !== undefined;
  }
  return true;
}, {
  message: "BHK is required for Apartments and Villas",
  path: ["bhk"]
}).refine((data) => {
  if (data.budgetMin && data.budgetMax) {
    return data.budgetMax >= data.budgetMin;
  }
  return true;
}, {
  message: "Budget max must be greater than or equal to budget min",
  path: ["budgetMax"]
});

// CSV import schema
export const csvBuyerSchema = z.object({
  fullName: z.string().min(1, 'Full name is required'),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().regex(/^\d{10,15}$/, 'Phone must be 10-15 digits'),
  city: z.enum(['Chandigarh', 'Mohali', 'Zirakpur', 'Panchkula', 'Other']),
  propertyType: z.enum(['Apartment', 'Villa', 'Plot', 'Office', 'Retail']),
  bhk: z.enum(['1', '2', '3', '4', 'Studio']).optional(),
  purpose: z.enum(['Buy', 'Rent']),
  budgetMin: z.string().optional().transform(val => val ? parseInt(val) : undefined),
  budgetMax: z.string().optional().transform(val => val ? parseInt(val) : undefined),
  timeline: z.enum(['0-3m', '3-6m', '>6m', 'Exploring']),
  source: z.enum(['Website', 'Referral', 'Walk-in', 'Call', 'Other']),
  status: z.enum(['New', 'Qualified', 'Contacted', 'Visited', 'Negotiation', 'Converted', 'Dropped']).default('New'),
  notes: z.string().optional(),
  tags: z.string().optional().transform(val => val ? val.split(',').map(t => t.trim()) : []),
}).refine((data) => {
  if (['Apartment', 'Villa'].includes(data.propertyType)) {
    return data.bhk !== undefined;
  }
  return true;
}, {
  message: "BHK is required for Apartments and Villas",
}).refine((data) => {
  if (data.budgetMin && data.budgetMax) {
    return data.budgetMax >= data.budgetMin;
  }
  return true;
}, {
  message: "Budget max must be greater than or equal to budget min",
});

// Add this to your existing src/lib/schema.ts file
export async function createEnumConstraints(db: any) {
  // City enum
  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE city_enum AS ENUM ('Chandigarh', 'Mohali', 'Zirakpur', 'Panchkula', 'Other');
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;
  `);
  await db.execute(sql`ALTER TABLE buyer ALTER COLUMN city TYPE city_enum USING city::city_enum`);

  // Property type enum
  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE property_type_enum AS ENUM ('Apartment', 'Villa', 'Plot', 'Office', 'Retail');
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;
  `);
  await db.execute(sql`ALTER TABLE buyer ALTER COLUMN property_type TYPE property_type_enum USING property_type::property_type_enum`);

  // BHK enum
  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE bhk_enum AS ENUM ('1', '2', '3', '4', 'Studio');
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;
  `);
  await db.execute(sql`ALTER TABLE buyer ALTER COLUMN bhk TYPE bhk_enum USING bhk::bhk_enum`);

  // Purpose enum
  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE purpose_enum AS ENUM ('Buy', 'Rent');
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;
  `);
  await db.execute(sql`ALTER TABLE buyer ALTER COLUMN purpose TYPE purpose_enum USING purpose::purpose_enum`);

  // Timeline enum
  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE timeline_enum AS ENUM ('0-3m', '3-6m', '>6m', 'Exploring');
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;
  `);
  await db.execute(sql`ALTER TABLE buyer ALTER COLUMN timeline TYPE timeline_enum USING timeline::timeline_enum`);

  // Source enum
  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE source_enum AS ENUM ('Website', 'Referral', 'Walk-in', 'Call', 'Other');
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;
  `);
  await db.execute(sql`ALTER TABLE buyer ALTER COLUMN source TYPE source_enum USING source::source_enum`);

  // Status enum
  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE status_enum AS ENUM ('New', 'Qualified', 'Contacted', 'Visited', 'Negotiation', 'Converted', 'Dropped');
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;
  `);
  await db.execute(sql`ALTER TABLE buyer ALTER COLUMN status TYPE status_enum USING status::status_enum`);
}

// Type exports
export type InsertUser = typeof users.$inferInsert;
export type SelectUser = typeof users.$inferSelect;
export type InsertBuyer = typeof buyers.$inferInsert;
export type SelectBuyer = typeof buyers.$inferSelect;
export type InsertBuyerHistory = typeof buyerHistory.$inferInsert;
export type SelectBuyerHistory = typeof buyerHistory.$inferSelect;
export type BuyerFormData = z.infer<typeof buyerZodSchema>;
export type CsvBuyerData = z.infer<typeof csvBuyerSchema>;
export type createEnumConstraintsType = typeof createEnumConstraints;