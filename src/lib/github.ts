import { Octokit } from "@octokit/rest";
import type { BranchData, CommitData, RepoData } from "./types";

export async function fetchRepoData(
  owner: string,
  repo: string,
  pat?: string
): Promise<RepoData> {
  const octokit = new Octokit(pat ? { auth: pat } : undefined);

  // Fetch all branches
  const { data: branchesRaw } = await octokit.repos.listBranches({
    owner,
    repo,
    per_page: 100,
  });

  const branches: BranchData[] = branchesRaw.map((b) => ({
    name: b.name,
    headSha: b.commit.sha,
  }));

  // Fetch commits per branch and deduplicate
  const commits = new Map<string, CommitData>();

  await Promise.all(
    branches.map(async (branch) => {
      const { data: commitsRaw } = await octokit.repos.listCommits({
        owner,
        repo,
        sha: branch.name,
        per_page: 100,
      });

      for (const c of commitsRaw) {
        if (!commits.has(c.sha)) {
          commits.set(c.sha, {
            sha: c.sha,
            message: c.commit.message.split("\n")[0],
            author: c.commit.author?.name ?? c.author?.login ?? "Unknown",
            date: c.commit.author?.date ?? "",
            parents: c.parents.map((p) => p.sha),
          });
        }
      }
    })
  );

  return { branches, commits };
}
