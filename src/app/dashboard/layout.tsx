import { MAX_USER_QUOTA } from '@/lib/fileValidation';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import DashboardShell from '@/components/DashboardShell';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }

  return <DashboardShell user={{ ...user, maxQuota: MAX_USER_QUOTA }}>{children}</DashboardShell>;
}
