"use client";

import Link from "next/link";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4">
      <div className="text-center space-y-4">
        <div className="text-4xl mb-2">Error</div>
        <p className="text-[#999] max-w-md">{error.message}</p>
        <div className="flex gap-4 justify-center mt-6">
          <Link
            href="/"
            className="bg-[#ededed] text-[#0a0a0a] px-4 py-2 rounded-lg text-sm font-semibold hover:bg-white transition-colors"
          >
            Back to Search
          </Link>
          <button
            onClick={reset}
            className="border border-[#333] px-4 py-2 rounded-lg text-sm hover:border-[#555] transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    </main>
  );
}
