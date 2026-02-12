export interface CommitData {
  sha: string;
  message: string;
  author: string;
  date: string;
  parents: string[];
}

export interface BranchData {
  name: string;
  headSha: string;
}

export interface RepoData {
  branches: BranchData[];
  commits: Map<string, CommitData>;
}

export type GitGraphCommand =
  | { type: "branch"; name: string; from: string }
  | { type: "commit"; branch: string; subject: string; hash: string; author: string }
  | { type: "merge"; from: string; into: string; subject: string; hash: string; author: string };

export interface TransformResult {
  commands: GitGraphCommand[];
  branches: string[];
  stats: {
    totalCommits: number;
    totalBranches: number;
  };
}
