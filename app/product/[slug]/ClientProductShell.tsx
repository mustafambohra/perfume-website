'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

const App = dynamic(() => import('../../../src/App'), { ssr: false });

export function ClientProductShell({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <>{children}</>;
  }

  return <App />;
}
