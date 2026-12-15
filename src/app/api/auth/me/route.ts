import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { MAX_USER_QUOTA } from '@/lib/fileValidation';

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Giriş yapılmadı' }, { status: 401 });
  }

  return NextResponse.json({
    user: {
      ...user,
      maxQuota: MAX_USER_QUOTA,
      usedPercentage: Math.min(100, Math.round((user.usedStorage / MAX_USER_QUOTA) * 100)),
    },
  });
}
