import { NextRequest, NextResponse } from "next/server";
import { fetchRepoData } from "@/lib/github";
import { transformToGitGraphCommands } from "@/lib/transform";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ owner: string; repo: string }> }
) {
  const { owner, repo } = await params;

  if (!owner || !repo) {
    return NextResponse.json({ error: "Missing owner or repo" }, { status: 400 });
  }

  const authHeader = request.headers.get("Authorization");
  const pat = authHeader?.replace("Bearer ", "") || undefined;

  try {
    const repoData = await fetchRepoData(owner, repo, pat);
    const result = transformToGitGraphCommands(repoData.commits, repoData.branches);

    return NextResponse.json(result);
  } catch (error: unknown) {
    if (error && typeof error === "object" && "status" in error) {
      const status = (error as { status: number }).status;
      if (status === 404) {
        return NextResponse.json(
          { error: `Repository ${owner}/${repo} not found` },
          { status: 404 }
        );
      }
      if (status === 403 || status === 429) {
        return NextResponse.json(
          { error: "GitHub API rate limit exceeded. Add a Personal Access Token to increase limits." },
          { status: 403 }
        );
      }
    }

    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
