'use client';

export default function ProductError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="max-w-4xl mx-auto px-6 py-16 text-center">
      <h1 className="text-3xl font-serif mb-4">Temporarily Unavailable</h1>
      <p className="text-base leading-relaxed mb-6">
        We are having trouble loading this fragrance right now. Please try again shortly.
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="px-6 py-2 border border-current text-sm uppercase tracking-wider"
      >
        Try Again
      </button>
    </main>
  );
}
