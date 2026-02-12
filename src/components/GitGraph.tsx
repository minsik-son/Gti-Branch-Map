"use client";

import { useMemo } from "react";
import { Gitgraph, templateExtend, TemplateName } from "@gitgraph/react";
import { GitgraphCore } from "@gitgraph/core";
import type { GitGraphCommand } from "@/lib/types";

const COLORS = ["#e24329", "#4285f4", "#34a853", "#ff6d00", "#ab47bc", "#fdd835"];

const template = templateExtend(TemplateName.Metro, {
  colors: COLORS,
  branch: {
    lineWidth: 3,
    spacing: 46,
    label: {
      display: true,
      bgColor: "#1a1a1a",
      borderRadius: 4,
      font: "12px JetBrains Mono, monospace",
    },
  },
  commit: {
    spacing: 40,
    dot: {
      size: 6,
      strokeWidth: 2,
    },
    message: {
      displayAuthor: false,
      displayHash: true,
      font: "12px JetBrains Mono, monospace",
    },
  },
});

interface GitGraphProps {
  commands: GitGraphCommand[];
}

export default function GitGraphView({ commands }: GitGraphProps) {
  const graph = useMemo(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const core = new (GitgraphCore as any)({
      template,
      author: "GitWay",
    });
    const api = core.getUserApi();
    const branchMap = new Map<string, ReturnType<typeof api.branch>>();

    for (const cmd of commands) {
      switch (cmd.type) {
        case "branch": {
          const fromBranch = branchMap.get(cmd.from);
          if (fromBranch) {
            branchMap.set(cmd.name, fromBranch.branch(cmd.name));
          } else {
            branchMap.set(cmd.name, api.branch(cmd.name));
          }
          break;
        }
        case "commit": {
          let branch = branchMap.get(cmd.branch);
          if (!branch) {
            branch = api.branch(cmd.branch);
            branchMap.set(cmd.branch, branch);
          }
          branch.commit({
            subject: cmd.subject,
            hash: cmd.hash,
            author: cmd.author,
          });
          break;
        }
        case "merge": {
          let intoBranch = branchMap.get(cmd.into);
          const fromBranch = branchMap.get(cmd.from);
          if (!intoBranch) {
            intoBranch = api.branch(cmd.into);
            branchMap.set(cmd.into, intoBranch);
          }
          if (fromBranch) {
            intoBranch.merge({
              branch: fromBranch,
              commitOptions: {
                subject: cmd.subject,
                hash: cmd.hash,
                author: cmd.author,
              },
            });
          }
          break;
        }
      }
    }

    return core;
  }, [commands]);

  return (
    <div className="overflow-auto max-h-[calc(100vh-120px)] p-4">
      <Gitgraph graph={graph} />
    </div>
  );
}
