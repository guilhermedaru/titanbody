'use client';

import { PortalShell } from '@/components/PortalShell';

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PortalShell area="student">{children}</PortalShell>;
}
