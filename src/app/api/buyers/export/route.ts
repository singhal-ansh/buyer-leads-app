// app/api/buyers/export/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { buyers } from '@/lib/schema';
import { eq, and, like, or } from 'drizzle-orm';
import Papa from 'papaparse';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

export async function GET(request: NextRequest) {
  try {
    const supabase = createRouteHandlerClient({ cookies });
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';
    const city = searchParams.get('city') || '';
    const propertyType = searchParams.get('propertyType') || '';
    const timeline = searchParams.get('timeline') || '';

    let whereClause = and();

    // Apply filters from URL parameters
    if (search) {
      whereClause = and(
        whereClause,
        or(
          like(buyers.fullName, `%${search}%`),
          like(buyers.email, `%${search}%`),
          like(buyers.phone, `%${search}%`),
          like(buyers.notes, `%${search}%`)
        )
      );
    }

    if (status) whereClause = and(whereClause, eq(buyers.status, status));
    if (city) whereClause = and(whereClause, eq(buyers.city, city));
    if (propertyType) whereClause = and(whereClause, eq(buyers.propertyType, propertyType));
    if (timeline) whereClause = and(whereClause, eq(buyers.timeline, timeline));

    const buyersData = await db
      .select()
      .from(buyers)
      .where(whereClause)
      .orderBy(buyers.updatedAt);

    const csvData = buyersData.map(buyer => ({
      fullName: buyer.fullName,
      email: buyer.email || '',
      phone: buyer.phone,
      city: buyer.city,
      propertyType: buyer.propertyType,
      bhk: buyer.bhk || '',
      purpose: buyer.purpose,
      budgetMin: buyer.budgetMin || '',
      budgetMax: buyer.budgetMax || '',
      timeline: buyer.timeline,
      source: buyer.source,
      status: buyer.status,
      notes: buyer.notes || '',
      tags: buyer.tags?.join(', ') || '',
      created_at: buyer.createdAt.toISOString(),
      updated_at: buyer.updatedAt.toISOString(),
    }));

    const csv = Papa.unparse(csvData);
    
    // Create response with CSV file
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="buyers-export-${new Date().toISOString().split('T')[0]}.csv"`,
      },
    });
  } catch (error) {
    console.error('Error exporting buyers:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}