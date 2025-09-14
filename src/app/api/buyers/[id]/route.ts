// src/app/api/buyers/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { buyers, buyerHistory, buyerZodSchema } from '@/lib/schema';
import { eq, and } from 'drizzle-orm';
import { ZodError } from 'zod';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabase = createRouteHandlerClient({ cookies });
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [buyer] = await db.select().from(buyers).where(eq(buyers.id, params.id));

    if (!buyer) {
      return NextResponse.json({ error: 'Buyer not found' }, { status: 404 });
    }

    return NextResponse.json(buyer);
  } catch (error) {
    console.error('Error fetching buyer:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabase = createRouteHandlerClient({ cookies });
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = buyerZodSchema.parse(body);

    // Check concurrency
    const currentUpdatedAt = body.updatedAt;
    if (currentUpdatedAt) {
      const [currentBuyer] = await db
        .select({ updatedAt: buyers.updatedAt })
        .from(buyers)
        .where(eq(buyers.id, params.id));

      if (currentBuyer && new Date(currentBuyer.updatedAt).getTime() !== new Date(currentUpdatedAt).getTime()) {
        return NextResponse.json(
          { error: 'Record has been modified. Please refresh and try again.' },
          { status: 409 }
        );
      }
    }

    // Get current data and check ownership
    const [currentBuyer] = await db.select().from(buyers).where(eq(buyers.id, params.id));

    if (!currentBuyer) {
      return NextResponse.json({ error: 'Buyer not found' }, { status: 404 });
    }

    if (currentBuyer.ownerId !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden: You can only edit your own buyers' }, { status: 403 });
    }

    const [updatedBuyer] = await db
      .update(buyers)
      .set({ ...validatedData, updatedAt: new Date() })
      .where(and(eq(buyers.id, params.id), eq(buyers.ownerId, session.user.id)))
      .returning();

    if (!updatedBuyer) {
      return NextResponse.json({ error: 'Buyer not found' }, { status: 404 });
    }

    // Track changes
    const changes: Record<string, { old: any; new: any }> = {};
    Object.keys(validatedData).forEach(key => {
      if (JSON.stringify(currentBuyer[key as keyof typeof currentBuyer]) !== JSON.stringify(validatedData[key as keyof typeof validatedData])) {
        changes[key] = {
          old: currentBuyer[key as keyof typeof currentBuyer],
          new: validatedData[key as keyof typeof validatedData]
        };
      }
    });

    if (Object.keys(changes).length > 0) {
      await db.insert(buyerHistory).values({
        buyerId: params.id,
        changedBy: session.user.id,
        diff: changes
      });
    }

    return NextResponse.json(updatedBuyer);
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: 'Invalid data', details: error.issues }, { status: 400 });
    }
    console.error('Error updating buyer:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabase = createRouteHandlerClient({ cookies });
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check ownership before deleting
    const [buyer] = await db
      .select()
      .from(buyers)
      .where(eq(buyers.id, params.id));

    if (!buyer) {
      return NextResponse.json({ error: 'Buyer not found' }, { status: 404 });
    }

    // Users can only delete their own buyers
    if (buyer.ownerId !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden: You can only delete your own buyers' }, { status: 403 });
    }

    const [deletedBuyer] = await db
      .delete(buyers)
      .where(
        and(eq(buyers.id, params.id), eq(buyers.ownerId, session.user.id))
      )
      .returning();

    if (!deletedBuyer) {
      return NextResponse.json({ error: 'Buyer not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Buyer deleted successfully' });
  } catch (error) {
    console.error('Error deleting buyer:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}