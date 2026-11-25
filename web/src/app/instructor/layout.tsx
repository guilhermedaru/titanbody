'use client';

import { PortalShell } from '@/components/PortalShell';

export default function InstructorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PortalShell area="instructor">{children}</PortalShell>;
}
