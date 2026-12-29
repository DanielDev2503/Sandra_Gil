import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { processRevalidationRequest } from '@/lib/revalidation';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const result = await processRevalidationRequest(req, {
    revalidatePath,
    revalidateTag,
    env: {
      REVALIDATION_SECRET: process.env.REVALIDATION_SECRET,
    },
  });

  return NextResponse.json(result.body, { status: result.status });
}

