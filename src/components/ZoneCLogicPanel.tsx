"use client";

import type { AttemptFeedback, NQueensStep } from "@/store/useNQueensStore";

interface ZoneCLogicPanelProps {
  n: number;
  mode: "gameplay" | "solution";
  gameplayQueens: [number, number][];
  gameplayComplete: boolean;
  lastAttempt: AttemptFeedback | null;
  activeStep: NQueensStep | null;
  currentStep: number;
  totalSteps: number;
}

const pseudocode = [
  "solve(col):",
  "  if col == N: return true",
  "  for row in 0..N-1:",
  "    if isSafe(row, col):",
  "      place(row, col)",
  "      if solve(col + 1): return true",
  "      remove(row, col)",
  "  return false",
];

const highlightByAction: Record<NQueensStep["action"], number> = {
  try: 3,
  conflict: 4,
  place: 5,
  backtrack: 7,
  solved: 2,
};

function describeConflict(type: string) {
  switch (type) {
    case "row":
      return "same row";
    case "column":
      return "same column";
    case "diagonal1":
      return "main diagonal";
    case "diagonal2":
      return "anti diagonal";
    default:
      return "constraint";
  }
}

export function ZoneCLogicPanel({
  n,
  mode,
  gameplayQueens,
  gameplayComplete,
  lastAttempt,
  activeStep,
  currentStep,
  totalSteps,
}: ZoneCLogicPanelProps) {
  const highlightedLine = activeStep ? highlightByAction[activeStep.action] : null;

  return (
    <div className="flex h-full flex-col gap-3 px-4 py-3 sm:px-5 sm:py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Zone C: Logic + Stats</h2>
        <span className="tag">Backtracking CSP</span>
      </div>
      <div className="accent-rule" />

      <div className="grid gap-2 text-sm sm:grid-cols-2">
        <div className="rounded-xl border border-[#9bc0ff33] bg-[#0d1a36a8] p-3">
          <p className="text-xs uppercase tracking-wide text-soft">Current State</p>
          {mode === "gameplay" ? (
            <div className="mt-2 space-y-1.5 text-sm text-[#dbe9ff]">
              <p>Queens Placed: {gameplayQueens.length}/{n}</p>
              <p>Status: {gameplayComplete ? "Complete" : "In progress"}</p>
              <p>Rule: one queen per column (new move replaces same-column queen)</p>
              <p>
                Last Action:{" "}
                {lastAttempt
                  ? `${lastAttempt.valid ? "valid" : "invalid"} at (${lastAttempt.row + 1}, ${
                      lastAttempt.col + 1
                    })`
                  : "none"}
              </p>
            </div>
          ) : (
            <div className="mt-2 space-y-1.5 text-sm text-[#dbe9ff]">
              <p>Step: {Math.min(currentStep + 1, Math.max(totalSteps, 1))}/{Math.max(totalSteps, 1)}</p>
              <p>Nodes Explored: {activeStep?.nodesExplored ?? 0}</p>
              <p>Backtracks: {activeStep?.backtrackCount ?? 0}</p>
              <p>Depth: {activeStep?.recursionDepth ?? 0}</p>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#9bc0ff33] bg-[#0d1a36a8] p-3">
          <p className="text-xs uppercase tracking-wide text-soft">Constraint Feed</p>
          {mode === "gameplay" ? (
            <div className="mt-2 space-y-1 text-sm text-[#dbe9ff]">
              {lastAttempt && !lastAttempt.valid ? (
                <>
                  <p>
                    Attempted ({lastAttempt.row + 1}, {lastAttempt.col + 1}) is unsafe.
                  </p>
                  {lastAttempt.conflicts.slice(0, 3).map((conflict, index) => (
                    <p key={`${conflict.type}-${index}`} className="text-[#ffb9c0]">
                      {describeConflict(conflict.type)} with ({conflict.conflictWith[0] + 1}, {conflict.conflictWith[1] + 1})
                    </p>
                  ))}
                </>
              ) : (
                <p className="text-soft">No active conflicts. Keep placing queens column by column.</p>
              )}
            </div>
          ) : (
            <div className="mt-2 space-y-1 text-sm text-[#dbe9ff]">
              <p>{activeStep?.message ?? "Press play to run the algorithm."}</p>
              {activeStep?.conflicts.slice(0, 3).map((conflict, index) => (
                <p key={`${conflict.type}-${index}`} className="text-[#ffb9c0]">
                  {describeConflict(conflict.type)} with ({conflict.conflictWith[0] + 1}, {conflict.conflictWith[1] + 1})
                </p>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-[#9bc0ff33] bg-[#08142bcc] p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-xs uppercase tracking-wide text-soft">Pseudo-code</p>
          <span className="tag">Time: O(N!)</span>
        </div>

        <pre className="overflow-x-auto text-xs leading-6 text-[#cfdff8] sm:text-sm">
          {pseudocode.map((line, index) => {
            const lineNumber = index + 1;
            const active = mode === "solution" && highlightedLine === lineNumber;
            return (
              <div
                key={line}
                className={`rounded-md px-2 py-0.5 transition-colors ${
                  active ? "bg-amber-300/20 text-amber-100" : ""
                }`}
              >
                <span className="mr-2 inline-block w-5 text-right text-[#7f95bd]">{lineNumber}</span>
                {line}
              </div>
            );
          })}
        </pre>
      </div>
    </div>
  );
}
