// src/app/api/buyers/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { buyers, buyerHistory } from "@/lib/schema";
import { ZodError } from "zod";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";
import { buyerZodSchema } from "@/lib/schema";

const TESTING_NO_AUTH = true;

export async function POST(request: NextRequest) {
  try {
    let ownerId: string;

    if (!TESTING_NO_AUTH) {
      const supabase = createRouteHandlerClient({ cookies });
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      ownerId = session.user.id;
    } else {
      ownerId = "test-owner-id";
    }

    const body = await request.json();

// ✅ Convert empty strings to undefined
const safeBody = {
  ...body,
  email: body.email?.trim() || undefined,
  notes: body.notes?.trim() || undefined,
  budgetMin: body.budgetMin !== undefined ? Number(body.budgetMin) : undefined,
  budgetMax: body.budgetMax !== undefined ? Number(body.budgetMax) : undefined,
  bhk: body.bhk || undefined,
  tags: Array.isArray(body.tags) ? body.tags : [],
};

const validatedData = buyerZodSchema.parse(safeBody);




    // ✅ Insert buyer
    const [buyer] = await db.insert(buyers).values(safeData).returning();


    // ✅ Insert history
    await db.insert(buyerHistory).values({
      buyerId: buyer.id,
      changedBy: ownerId,
      diff: { created: validatedData },
    });

    return NextResponse.json(buyer, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: "Invalid data", details: error.issues },
        { status: 400 }
      );
    }

    console.error("Error creating buyer:", error);

    return NextResponse.json(
      {
        error: "Internal server error",
        details:
          process.env.NODE_ENV === "development"
            ? (error as Error).message
            : undefined,
      },
      { status: 500 }
    );
  }
}
