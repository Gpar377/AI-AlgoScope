"use client";

import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";

type Cell = "X" | "O" | null;

interface MinimaxTraceStep {
  board: Cell[];
  move: number;
  score: number;
  depth: number;
  action: "try" | "select";
  message: string;
}

interface TicTacToeExperienceProps {
  embedded?: boolean;
}

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function checkWinner(board: Cell[]): Cell | "draw" {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[b] === board[c]) {
      return board[a];
    }
  }

  if (board.every((cell) => cell !== null)) {
    return "draw";
  }

  return null;
}

function minimax(board: Cell[], depth: number, isMaximizing: boolean): number {
  const winner = checkWinner(board);
  if (winner === "O") {
    return 10 - depth;
  }

  if (winner === "X") {
    return depth - 10;
  }

  if (winner === "draw") {
    return 0;
  }

  const available = board
    .map((cell, index) => (cell === null ? index : -1))
    .filter((index) => index !== -1);

  if (isMaximizing) {
    let best = -Infinity;
    for (const move of available) {
      board[move] = "O";
      const score = minimax(board, depth + 1, false);
      board[move] = null;
      best = Math.max(best, score);
    }
    return best;
  }

  let best = Infinity;
  for (const move of available) {
    board[move] = "X";
    const score = minimax(board, depth + 1, true);
    board[move] = null;
    best = Math.min(best, score);
  }
  return best;
}

function buildMinimaxTrace(board: Cell[]): { bestMove: number; steps: MinimaxTraceStep[] } {
  const available = board
    .map((cell, index) => (cell === null ? index : -1))
    .filter((index) => index !== -1);

  const steps: MinimaxTraceStep[] = [];
  let bestScore = -Infinity;
  let bestMove = available[0] ?? -1;

  for (const move of available) {
    const temp = [...board];
    temp[move] = "O";
    const score = minimax(temp, 0, false);

    steps.push({
      board: temp,
      move,
      score,
      depth: 0,
      action: "try",
      message: `Evaluating move at cell ${move + 1} gives score ${score}.`,
    });

    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }

  if (bestMove !== -1) {
    const finalBoard = [...board];
    finalBoard[bestMove] = "O";
    steps.push({
      board: finalBoard,
      move: bestMove,
      score: bestScore,
      depth: 0,
      action: "select",
      message: `Minimax selects cell ${bestMove + 1} as the best move.`,
    });
  }

  return { bestMove, steps };
}

export function TicTacToeExperience({ embedded = false }: TicTacToeExperienceProps) {
  const ContainerTag = embedded ? "div" : "main";

  const [board, setBoard] = useState<Cell[]>(Array.from({ length: 9 }, () => null));
  const [mode, setMode] = useState<"gameplay" | "solution">("gameplay");
  const [traceSteps, setTraceSteps] = useState<MinimaxTraceStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [nodesEvaluated, setNodesEvaluated] = useState(0);

  const winner = useMemo(() => checkWinner(board), [board]);
  const activeStep = mode === "solution" ? traceSteps[currentStep] ?? null : null;

  useEffect(() => {
    if (mode !== "solution" || !isPlaying || traceSteps.length === 0) {
      return;
    }

    if (currentStep >= traceSteps.length - 1) {
      return;
    }

    const timer = window.setTimeout(() => {
      setCurrentStep((prev) => Math.min(prev + 1, traceSteps.length - 1));
    }, Math.max(160, Math.round(850 / speed)));

    return () => window.clearTimeout(timer);
  }, [mode, isPlaying, currentStep, traceSteps.length, speed]);

  const placeX = (index: number) => {
    if (mode !== "gameplay" || board[index] || winner) {
      return;
    }

    const next = [...board];
    next[index] = "X";
    const postUserWinner = checkWinner(next);

    if (postUserWinner) {
      setBoard(next);
      return;
    }

    const { bestMove, steps } = buildMinimaxTrace(next);
    setNodesEvaluated((prev) => prev + steps.length);

    if (bestMove !== -1) {
      next[bestMove] = "O";
    }

    setBoard(next);
    setTraceSteps(steps);
  };

  const startSolution = () => {
    const { steps } = buildMinimaxTrace(board);
    setTraceSteps(steps);
    setCurrentStep(0);
    setMode("solution");
    setIsPlaying(false);
    setNodesEvaluated((prev) => prev + steps.length);
  };

  const resetGame = () => {
    setBoard(Array.from({ length: 9 }, () => null));
    setMode("gameplay");
    setTraceSteps([]);
    setCurrentStep(0);
    setIsPlaying(false);
    setSpeed(1);
    setNodesEvaluated(0);
  };

  const boardForRender = mode === "solution" && activeStep ? activeStep.board : board;

  const stateText =
    winner === "X"
      ? "You win. Use Minimax playback to explain why AI responses changed."
      : winner === "O"
        ? "AI wins with minimax-optimal strategy."
        : winner === "draw"
          ? "Draw achieved. This is expected with optimal play on both sides."
          : "Play as X. AI responds as O using Minimax.";

  return (
    <ContainerTag className="w-full px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-4 lg:gap-5">
        <motion.header
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel texture-grid overflow-hidden px-5 py-4 sm:px-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="tag mb-2 inline-flex">AlgoScape Adversarial Arena</p>
              <h2 className="text-2xl font-semibold sm:text-3xl">Unbeatable Tic-Tac-Toe with Minimax</h2>
              <p className="mt-1 text-sm text-soft sm:text-base">{stateText}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="tag">Mode: {mode}</span>
              <span className="tag">Nodes Evaluated: {nodesEvaluated}</span>
              <button type="button" onClick={resetGame} className="button-muted px-4 py-1.5 font-semibold">
                Reset
              </button>
              <button type="button" onClick={startSolution} className="button-hero px-4 py-1.5 font-semibold">
                Explain AI Move
              </button>
            </div>
          </div>
        </motion.header>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <section className="glass-panel xl:col-span-7">
            <div className="p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-lg font-semibold">Zone A: Game Board</h3>
                <span className="tag">You = X, AI = O</span>
              </div>
              <div className="mx-auto grid max-w-[420px] grid-cols-3 gap-3">
                {boardForRender.map((cell, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => placeX(index)}
                    className="flex aspect-square items-center justify-center rounded-2xl border border-[#9bc0ff40] bg-[#10224aa6] text-4xl font-bold transition hover:border-emerald-300/70 hover:bg-[#153162]"
                    disabled={mode !== "gameplay"}
                  >
                    <span className={cell === "X" ? "text-cyan-200" : "text-emerald-200"}>{cell}</span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="glass-panel xl:col-span-5">
            <div className="p-4 sm:p-5">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-lg font-semibold">Zone B: Minimax Evaluations</h3>
                <span className="tag">Decision Scores</span>
              </div>
              <div className="space-y-2">
                {(mode === "solution" ? traceSteps.slice(0, currentStep + 1) : traceSteps)
                  .filter((step) => step.action === "try")
                  .map((step, index) => (
                    <div key={`${step.move}-${index}`} className="rounded-xl border border-[#9bc0ff33] bg-[#0d1a36a8] p-3">
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span>Cell {step.move + 1}</span>
                        <span className="font-semibold text-amber-200">Score {step.score}</span>
                      </div>
                      <progress
                        className="h-2 w-full overflow-hidden rounded-full [&::-webkit-progress-bar]:bg-[#1a2f55] [&::-webkit-progress-value]:bg-gradient-to-r [&::-webkit-progress-value]:from-cyan-400 [&::-webkit-progress-value]:to-emerald-300 [&::-moz-progress-bar]:bg-emerald-300"
                        value={Math.max(8, ((step.score + 10) / 20) * 100)}
                        max={100}
                        aria-label={`Minimax score bar for cell ${step.move + 1}`}
                      />
                    </div>
                  ))}
                {traceSteps.length === 0 && (
                  <p className="rounded-xl border border-[#9bc0ff33] bg-[#0d1a36a8] p-4 text-sm text-soft">
                    Play at least one move, then open solution mode to visualize minimax candidate scores.
                  </p>
                )}
              </div>
            </div>
          </section>

          <section className="glass-panel xl:col-span-5">
            <div className="p-4 sm:p-5">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-lg font-semibold">Zone C: Logic</h3>
                <span className="tag">Adversarial Search</span>
              </div>

              <div className="rounded-2xl border border-[#9bc0ff33] bg-[#0d1a36a8] p-3 text-sm text-[#dbe9ff]">
                <p className="mb-2 text-xs uppercase tracking-wide text-soft">Current Explanation</p>
                <p>{activeStep?.message ?? "Minimax chooses the move with highest guaranteed score."}</p>
                <p className="mt-2 text-soft">Complexity: O(b^d), with b up to 9 and depth up to 9.</p>
              </div>

              <pre className="mt-3 overflow-x-auto rounded-2xl border border-[#9bc0ff33] bg-[#08142bcc] p-3 text-xs leading-6 text-[#cfdff8] sm:text-sm">
{`minimax(board, depth, isMax):
  if terminal(board): return score
  if isMax:
    best = -inf
    for move in moves(board):
      best = max(best, minimax(next, depth+1, false))
    return best
  else:
    best = +inf
    for move in moves(board):
      best = min(best, minimax(next, depth+1, true))
    return best`}
              </pre>
            </div>
          </section>

          <section className="glass-panel xl:col-span-7">
            <div className="p-4 sm:p-5">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-lg font-semibold">Zone D: Playback Timeline</h3>
                <span className="tag">
                  {mode === "solution" && traceSteps.length > 0
                    ? `Frame ${Math.min(currentStep + 1, traceSteps.length)}/${traceSteps.length}`
                    : "Gameplay"}
                </span>
              </div>

              {mode !== "solution" ? (
                <div className="rounded-2xl border border-[#9bc0ff33] bg-[#0d1a36a8] p-3 text-sm text-soft">
                  Press &quot;Explain AI Move&quot; to switch into timeline playback.
                </div>
              ) : (
                <>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(traceSteps.length - 1, 0)}
                    value={Math.min(currentStep, Math.max(traceSteps.length - 1, 0))}
                    aria-label="Tic-tac-toe playback timeline"
                    title="Tic-tac-toe playback timeline"
                    onChange={(event) => {
                      setIsPlaying(false);
                      setCurrentStep(Number(event.target.value));
                    }}
                    className="w-full"
                  />

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setCurrentStep((prev) => Math.max(prev - 1, 0));
                      }}
                      className="button-muted px-4 py-2 text-sm font-semibold"
                    >
                      Step -
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (currentStep >= Math.max(traceSteps.length - 1, 0)) {
                          setCurrentStep(0);
                          setIsPlaying(true);
                          return;
                        }
                        setIsPlaying((prev) => !prev);
                      }}
                      className="button-hero px-4 py-2 text-sm font-semibold"
                    >
                      {isPlaying ? "Pause" : "Play"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrentStep((prev) => Math.min(prev + 1, traceSteps.length - 1))}
                      className="button-muted px-4 py-2 text-sm font-semibold"
                    >
                      Step +
                    </button>

                    {[0.5, 1, 2].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setSpeed(value)}
                        className={`button-muted px-3 py-2 text-sm font-semibold ${
                          speed === value ? "border-emerald-300/80 bg-emerald-400/20" : ""
                        }`}
                      >
                        {value}x
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </ContainerTag>
  );
}
