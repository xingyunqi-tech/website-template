'use client';

import { StatusContent } from './_components/StatusContent';

export default function PortalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <StatusContent kind="error" reset={reset} />;
}
