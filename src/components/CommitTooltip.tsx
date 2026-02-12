"use client";

interface CommitTooltipProps {
  hash: string;
  subject: string;
  author: string;
  x: number;
  y: number;
}

export default function CommitTooltip({ hash, subject, author, x, y }: CommitTooltipProps) {
  return (
    <div
      className="fixed z-50 bg-[#1a1a1a] border border-[#333] rounded-lg px-3 py-2 text-xs shadow-lg pointer-events-none max-w-xs"
      style={{ left: x + 12, top: y - 10 }}
    >
      <div className="text-[#888] mb-1">{hash}</div>
      <div className="text-[#ededed] mb-1 break-words">{subject}</div>
      <div className="text-[#666]">{author}</div>
    </div>
  );
}
