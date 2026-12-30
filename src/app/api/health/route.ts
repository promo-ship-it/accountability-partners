import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { features } from '@/lib/env';

export const dynamic = 'force-dynamic';

/** Health check (spec §47 system health). Reports DB + integration status. */
export async function GET() {
  let db = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    db = true;
  } catch (e) {
    db = false;
    // Log the cause for operators (Vercel runtime logs), redacting any credentials.
    const msg = (e instanceof Error ? e.message : String(e)).replace(/\/\/[^:@\/\s]+:[^@\s]+@/g, '//***:***@');
    // eslint-disable-next-line no-console
    console.error('[health] db check failed:', msg.split('\n').filter(Boolean).slice(-4).join(' | '));
  }
  return NextResponse.json({
    status: db ? 'ok' : 'degraded',
    db,
    integrations: {
      aiLive: features.aiLive,
      stripeLive: features.stripeLive,
      emailLive: features.emailLive,
    },
    time: new Date().toISOString(),
  });
}
