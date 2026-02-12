"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { parseGitHubUrl } from "@/lib/parse-url";

export default function SearchBar() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [pat, setPat] = useState("");
  const [showPat, setShowPat] = useState(false);
  const [error, setError] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const parsed = parseGitHubUrl(url);
    if (!parsed) {
      setError("Invalid GitHub URL. Try: owner/repo or https://github.com/owner/repo");
      return;
    }

    // Store PAT in sessionStorage
    if (pat.trim()) {
      sessionStorage.setItem("github_pat", pat.trim());
    }

    router.push(`/${parsed.owner}/${parsed.repo}`);
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-xl space-y-4">
      <div className="flex gap-2">
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="owner/repo or https://github.com/owner/repo"
          className="flex-1 bg-[#1a1a1a] border border-[#333] rounded-lg px-4 py-3 text-sm text-[#ededed] placeholder-[#666] focus:outline-none focus:border-[#555] transition-colors"
          autoFocus
        />
        <button
          type="submit"
          className="bg-[#ededed] text-[#0a0a0a] px-6 py-3 rounded-lg text-sm font-semibold hover:bg-white transition-colors"
        >
          Visualize
        </button>
      </div>

      <div>
        <button
          type="button"
          onClick={() => setShowPat(!showPat)}
          className="text-xs text-[#666] hover:text-[#999] transition-colors"
        >
          {showPat ? "- Hide" : "+ Add"} Personal Access Token
        </button>

        {showPat && (
          <input
            type="password"
            value={pat}
            onChange={(e) => setPat(e.target.value)}
            placeholder="ghp_xxxxxxxxxxxx (optional, increases rate limit)"
            className="mt-2 w-full bg-[#1a1a1a] border border-[#333] rounded-lg px-4 py-2 text-sm text-[#ededed] placeholder-[#666] focus:outline-none focus:border-[#555] transition-colors"
          />
        )}
      </div>

      {error && <p className="text-red-400 text-sm">{error}</p>}
    </form>
  );
}
