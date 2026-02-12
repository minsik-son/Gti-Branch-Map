"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import type { GitGraphCommand } from "@/lib/types";

const GitGraphView = dynamic(() => import("@/components/GitGraph"), { ssr: false });

interface ApiResponse {
  commands: GitGraphCommand[];
  branches: string[];
  stats: {
    totalCommits: number;
    totalBranches: number;
  };
}

export default function RepoPage() {
  const params = useParams<{ owner: string; repo: string }>();
  const [data, setData] = useState<ApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const pat = sessionStorage.getItem("github_pat");
        const headers: Record<string, string> = {};
        if (pat) {
          headers["Authorization"] = `Bearer ${pat}`;
        }

        const res = await fetch(`/api/repo/${params.owner}/${params.repo}`, { headers });
        const json = await res.json();

        if (!res.ok) {
          setError(json.error || "Failed to fetch repository data");
          return;
        }

        setData(json);
      } catch {
        setError("Failed to connect to API");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [params.owner, params.repo]);

  if (loading) {
    return (
      <main className="min-h-screen p-6">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-[#1a1a1a] rounded w-64" />
            <div className="h-4 bg-[#1a1a1a] rounded w-48" />
            <div className="mt-8 space-y-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-6 bg-[#1a1a1a] rounded" style={{ width: `${60 + Math.random() * 40}%` }} />
              ))}
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    const isRateLimit = error.includes("rate limit");
    const isNotFound = error.includes("not found");

    return (
      <main className="min-h-screen flex flex-col items-center justify-center px-4">
        <div className="text-center space-y-4">
          <div className="text-4xl mb-2">{isNotFound ? "404" : isRateLimit ? "429" : "Error"}</div>
          <p className="text-[#999] max-w-md">{error}</p>
          {isRateLimit && (
            <p className="text-[#666] text-sm">
              Go back and add a Personal Access Token to increase your rate limit.
            </p>
          )}
          <div className="flex gap-4 justify-center mt-6">
            <Link
              href="/"
              className="bg-[#ededed] text-[#0a0a0a] px-4 py-2 rounded-lg text-sm font-semibold hover:bg-white transition-colors"
            >
              Back to Search
            </Link>
            <button
              onClick={() => window.location.reload()}
              className="border border-[#333] px-4 py-2 rounded-lg text-sm hover:border-[#555] transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!data) return null;

  return (
    <main className="min-h-screen">
      <header className="border-b border-[#222] px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/" className="text-[#666] hover:text-[#999] transition-colors text-sm">
            GitWay
          </Link>
          <span className="text-[#333]">/</span>
          <span className="text-sm font-semibold">
            {params.owner}/{params.repo}
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs text-[#666]">
          <span>{data.stats.totalBranches} branches</span>
          <span>{data.stats.totalCommits} commits</span>
        </div>
      </header>
      <GitGraphView commands={data.commands} />
    </main>
  );
}
