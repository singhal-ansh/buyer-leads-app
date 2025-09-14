// app/api/buyers/import/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { buyers, buyerHistory } from '@/lib/schema';
import Papa from 'papaparse';
import { ZodError } from 'zod';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { csvBuyerSchema, type InsertBuyer } from '@/lib/schema';

export async function POST(request: NextRequest) {
  try {
    const supabase = createRouteHandlerClient({ cookies });
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Check file size (max 200 rows as per assignment)
    const text = await file.text();
    const results = Papa.parse(text, {
      header: true,
      skipEmptyLines: true,
    });

    if (results.data.length > 200) {
      return NextResponse.json(
        { error: 'Maximum 200 rows allowed for import' },
        { status: 400 }
      );
    }

    // Add explicit type annotation
    const validatedBuyers: InsertBuyer[] = [];
    const errors: { row: number; error: any }[] = [];

    for (let i = 0; i < results.data.length; i++) {
      try {
        const validatedData = csvBuyerSchema.parse(results.data[i]);
        validatedBuyers.push({
          ...validatedData,
          ownerId: session.user.id,
        });
      } catch (error) {
        errors.push({
          row: i + 1,
          error: error instanceof ZodError ? error.issues : 'Invalid data',
        });
      }
    }

    if (validatedBuyers.length === 0) {
      return NextResponse.json(
        { error: 'No valid buyers to import', details: errors },
        { status: 400 }
      );
    }

    // Use transaction for atomic import
    const insertedBuyers = await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(buyers)
        .values(validatedBuyers)
        .returning();

      // Create history entries for each imported buyer
      for (const buyer of inserted) {
        await tx.insert(buyerHistory).values({
          buyerId: buyer.id,
          changedBy: session.user.id,
          diff: { imported: buyer }
        });
      }

      return inserted;
    });

    return NextResponse.json({
      message: 'Buyers imported successfully',
      imported: insertedBuyers.length,
      errors,
    });
  } catch (error) {
    console.error('Error importing buyers:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}