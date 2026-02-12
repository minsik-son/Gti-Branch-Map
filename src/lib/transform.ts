import type { CommitData, BranchData, GitGraphCommand, TransformResult } from "./types";

export function transformToGitGraphCommands(
  commits: Map<string, CommitData>,
  branches: BranchData[]
): TransformResult {
  if (commits.size === 0) {
    return { commands: [], branches: [], stats: { totalCommits: 0, totalBranches: 0 } };
  }

  // 1. Identify main branch
  const mainBranch =
    branches.find((b) => b.name === "main") ??
    branches.find((b) => b.name === "master") ??
    branches[0];

  // 2. Build child → parent and parent → child maps
  const childrenOf = new Map<string, string[]>();
  for (const [sha, commit] of commits) {
    for (const parentSha of commit.parents) {
      if (commits.has(parentSha)) {
        const existing = childrenOf.get(parentSha) ?? [];
        existing.push(sha);
        childrenOf.set(parentSha, existing);
      }
    }
  }

  // 3. Topological sort (oldest first) using Kahn's algorithm
  const inDegree = new Map<string, number>();
  for (const sha of commits.keys()) {
    inDegree.set(sha, 0);
  }
  for (const [sha, commit] of commits) {
    for (const parentSha of commit.parents) {
      if (commits.has(parentSha)) {
        inDegree.set(sha, (inDegree.get(sha) ?? 0) + 1);
      }
    }
  }

  const queue: string[] = [];
  for (const [sha, deg] of inDegree) {
    if (deg === 0) queue.push(sha);
  }

  // Sort queue by date (oldest first) for deterministic ordering
  queue.sort((a, b) => {
    const dateA = new Date(commits.get(a)!.date).getTime();
    const dateB = new Date(commits.get(b)!.date).getTime();
    return dateA - dateB;
  });

  const sorted: string[] = [];
  while (queue.length > 0) {
    const sha = queue.shift()!;
    sorted.push(sha);
    for (const childSha of childrenOf.get(sha) ?? []) {
      const newDeg = (inDegree.get(childSha) ?? 1) - 1;
      inDegree.set(childSha, newDeg);
      if (newDeg === 0) {
        queue.push(childSha);
        // Keep queue sorted by date
        queue.sort((a, b) => {
          const dateA = new Date(commits.get(a)!.date).getTime();
          const dateB = new Date(commits.get(b)!.date).getTime();
          return dateA - dateB;
        });
      }
    }
  }

  // 4. Branch assignment — walk first-parent chain from each branch head
  const commitBranch = new Map<string, string>();

  // Main branch gets priority
  const orderedBranches = [
    mainBranch,
    ...branches.filter((b) => b.name !== mainBranch.name),
  ];

  for (const branch of orderedBranches) {
    let current: string | undefined = branch.headSha;
    while (current && commits.has(current)) {
      if (commitBranch.has(current)) break; // Already assigned to another branch (fork point)
      commitBranch.set(current, branch.name);
      // Follow first parent
      const parentShas: string[] = commits.get(current)!.parents;
      current = parentShas.length > 0 ? parentShas[0] : undefined;
    }
  }

  // Assign any remaining unassigned commits to main
  for (const sha of sorted) {
    if (!commitBranch.has(sha)) {
      commitBranch.set(sha, mainBranch.name);
    }
  }

  // 5. Generate commands in topological order
  const commands: GitGraphCommand[] = [];
  const createdBranches = new Set<string>();
  const branchNames: string[] = [];

  for (const sha of sorted) {
    const commit = commits.get(sha)!;
    const branch = commitBranch.get(sha)!;

    // Create branch if not yet created
    if (!createdBranches.has(branch)) {
      createdBranches.add(branch);
      branchNames.push(branch);

      if (createdBranches.size > 1) {
        // Find which existing branch this forks from
        const forkFrom = findForkSource(sha, commits, commitBranch, branch);
        commands.push({ type: "branch", name: branch, from: forkFrom });
      }
    }

    // Check if this is a merge commit (2+ parents from different branches)
    if (commit.parents.length >= 2) {
      const parentBranches = commit.parents
        .filter((p) => commits.has(p))
        .map((p) => commitBranch.get(p)!);

      const otherBranch = parentBranches.find((b) => b !== branch);
      if (otherBranch) {
        commands.push({
          type: "merge",
          from: otherBranch,
          into: branch,
          subject: commit.message,
          hash: sha.slice(0, 7),
          author: commit.author,
        });
        continue;
      }
    }

    // Normal commit
    commands.push({
      type: "commit",
      branch,
      subject: commit.message,
      hash: sha.slice(0, 7),
      author: commit.author,
    });
  }

  return {
    commands,
    branches: branchNames,
    stats: {
      totalCommits: commits.size,
      totalBranches: branches.length,
    },
  };
}

function findForkSource(
  sha: string,
  commits: Map<string, CommitData>,
  commitBranch: Map<string, string>,
  currentBranch: string
): string {
  // Walk parents to find a commit assigned to a different branch
  const visited = new Set<string>();
  const queue = [sha];

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (visited.has(current)) continue;
    visited.add(current);

    const commit = commits.get(current);
    if (!commit) continue;

    for (const parentSha of commit.parents) {
      const parentBranch = commitBranch.get(parentSha);
      if (parentBranch && parentBranch !== currentBranch) {
        return parentBranch;
      }
      if (commits.has(parentSha)) {
        queue.push(parentSha);
      }
    }
  }

  // Default to first branch name if we can't find the source
  return commitBranch.values().next().value ?? "main";
}
