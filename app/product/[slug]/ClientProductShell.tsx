'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import type { Product } from '../../../src/types';

const App = dynamic(() => import('../../../src/App'), { ssr: false });

export function ClientProductShell({
  children,
  initialProduct,
}: {
  children: React.ReactNode;
  initialProduct?: Product;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <>{children}</>;
  }

  return <App initialProduct={initialProduct} />;
}
