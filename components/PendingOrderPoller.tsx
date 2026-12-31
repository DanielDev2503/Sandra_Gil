'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const POLL_INTERVAL_MS = 4000;
const MAX_ATTEMPTS = 8;

export default function PendingOrderPoller() {
  const router = useRouter();
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    if (attempts >= MAX_ATTEMPTS) return;

    const timer = setTimeout(() => {
      setAttempts((prev) => prev + 1);
      router.refresh();
    }, POLL_INTERVAL_MS);

    return () => clearTimeout(timer);
  }, [attempts, router]);

  if (attempts >= MAX_ATTEMPTS) {
    return null;
  }

  return (
    <p
      role="status"
      aria-live="polite"
      className="mt-3 text-xs text-[#5C4018] inline-flex items-center gap-2"
    >
      <span
        className="w-2 h-2 rounded-full bg-[#B88A32] animate-pulse"
        aria-hidden="true"
      />
      <span>Verificando confirmación de pago automáticamente...</span>
    </p>
  );
}
