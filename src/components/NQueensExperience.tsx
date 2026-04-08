"use client";

import { motion } from "framer-motion";
import { useEffect, useMemo } from "react";
import { ZoneASandbox3D } from "@/components/ZoneASandbox3D";
import { ZoneBDecisionTree } from "@/components/ZoneBDecisionTree";
import { ZoneCLogicPanel } from "@/components/ZoneCLogicPanel";
import { ZoneDTimeline } from "@/components/ZoneDTimeline";
import { useNQueensStore } from "@/store/useNQueensStore";

const BOARD_SIZES = [4, 6, 8, 10, 12];

interface NQueensExperienceProps {
  embedded?: boolean;
}

export function NQueensExperience({ embedded = false }: NQueensExperienceProps) {
  const {
    n,
    setN,
    mode,
    setMode,
    gameplayQueens,
    lastAttempt,
    toggleGameplayQueen,
    resetGameplay,
    startSolutionMode,
    solutionSteps,
    currentStep,
    setCurrentStep,
    stepForward,
    stepBackward,
    isPlaying,
    setIsPlaying,
    playbackSpeed,
    setPlaybackSpeed,
    attemptCount,
    getHint,
  } = useNQueensStore();

  const activeStep = mode === "solution" ? solutionSteps[currentStep] ?? null : null;

  const gameplayComplete = useMemo(() => {
    if (gameplayQueens.length !== n) {
      return false;
    }

    for (let i = 0; i < gameplayQueens.length; i += 1) {
      const [rowA, colA] = gameplayQueens[i];

      for (let j = i + 1; j < gameplayQueens.length; j += 1) {
        const [rowB, colB] = gameplayQueens[j];

        if (
          rowA === rowB ||
          colA === colB ||
          Math.abs(rowA - rowB) === Math.abs(colA - colB)
        ) {
          return false;
        }
      }
    }

    return true;
  }, [gameplayQueens, n]);

  const displayedQueens = mode === "gameplay" ? gameplayQueens : activeStep?.queenPositions ?? [];
  const hintCell = mode === "gameplay" ? getHint() : null;

  const conflictSquares = useMemo((): [number, number][] => {
    const squares = new Set<string>();

    if (mode === "gameplay" && lastAttempt && !lastAttempt.valid) {
      squares.add(`${lastAttempt.row}-${lastAttempt.col}`);
      for (const conflict of lastAttempt.conflicts) {
        squares.add(`${conflict.conflictWith[0]}-${conflict.conflictWith[1]}`);
      }
    }

    if (mode === "solution" && activeStep && activeStep.conflicts.length > 0) {
      if (activeStep.row >= 0 && activeStep.column >= 0) {
        squares.add(`${activeStep.row}-${activeStep.column}`);
      }
      for (const conflict of activeStep.conflicts) {
        squares.add(`${conflict.conflictWith[0]}-${conflict.conflictWith[1]}`);
      }
    }

    return Array.from(squares).map((entry) => {
      const [row, col] = entry.split("-").map(Number);
      return [row, col] as [number, number];
    });
  }, [mode, lastAttempt, activeStep]);

  const activeCell = useMemo<[number, number] | null>(() => {
    if (mode === "gameplay" && lastAttempt) {
      return [lastAttempt.row, lastAttempt.col];
    }

    if (mode === "solution" && activeStep && activeStep.row >= 0 && activeStep.column >= 0) {
      return [activeStep.row, activeStep.column];
    }

    return null;
  }, [mode, lastAttempt, activeStep]);

  const totalSteps = solutionSteps.length;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (event.key === " ") {
        event.preventDefault();
        if (mode !== "solution") {
          startSolutionMode();
          setIsPlaying(true);
          return;
        }
        setIsPlaying(!useNQueensStore.getState().isPlaying);
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        if (mode !== "solution") {
          startSolutionMode();
        }
        setIsPlaying(false);
        useNQueensStore.getState().stepForward();
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        if (mode === "solution") {
          setIsPlaying(false);
          useNQueensStore.getState().stepBackward();
        }
      }

      if (event.key.toLowerCase() === "r") {
        event.preventDefault();
        resetGameplay();
        setMode("gameplay");
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, resetGameplay, setIsPlaying, setMode, startSolutionMode]);

  useEffect(() => {
    if (mode !== "solution" || !isPlaying || totalSteps === 0) {
      return;
    }

    if (currentStep >= totalSteps - 1) {
      setIsPlaying(false);
      return;
    }

    const stepDelay = Math.max(80, Math.round(480 / playbackSpeed));
    const timer = window.setTimeout(() => {
      const state = useNQueensStore.getState();
      if (state.currentStep >= state.solutionSteps.length - 1) {
        state.setIsPlaying(false);
        return;
      }
      state.setCurrentStep(state.currentStep + 1);
    }, stepDelay);

    return () => window.clearTimeout(timer);
  }, [mode, isPlaying, currentStep, totalSteps, playbackSpeed, setIsPlaying]);

  const statusText =
    mode === "gameplay"
      ? gameplayComplete
        ? "Puzzle solved by you. Replay the AI path to explain it in viva."
        : `Place one queen per column and avoid row, column, and diagonal attacks.`
      : activeStep?.message ?? "AI is preparing the decision flow.";

  const ContainerTag = embedded ? "div" : "main";

  return (
    <ContainerTag className="w-full px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-4 lg:gap-5">
        <motion.header
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel texture-grid overflow-hidden px-5 py-4 sm:px-6"
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <p className="tag inline-flex w-fit">AlgoScape N-Queens Arena</p>
              <h1 className="text-2xl font-semibold leading-tight sm:text-3xl">
                Build your own solution, then watch AI backtracking in cinematic playback.
              </h1>
              <p className="max-w-4xl text-sm text-soft sm:text-base">{statusText}</p>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="tag">Board Size</span>
                {BOARD_SIZES.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setN(size)}
                    className={`button-muted px-3 py-1 text-sm font-semibold ${
                      n === size ? "border-emerald-300/80 bg-emerald-400/20" : ""
                    }`}
                  >
                    N={size}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="tag">Mode: {mode === "gameplay" ? "Gameplay" : "Solution"}</span>
                <span className="tag">Attempt #{attemptCount}</span>
                <span className="tag">Hotkeys: Space, Right, Left, R</span>
                <button
                  type="button"
                  onClick={() => {
                    if (mode === "gameplay" && hintCell) {
                      toggleGameplayQueen(hintCell[0], hintCell[1]);
                    }
                  }}
                  className="button-muted px-4 py-1.5 text-sm font-semibold"
                  disabled={mode !== "gameplay" || !hintCell}
                >
                  Use Hint
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetGameplay();
                    setMode("gameplay");
                  }}
                  className="button-muted px-4 py-1.5 text-sm font-semibold"
                >
                  Reset Board
                </button>
                <button
                  type="button"
                  onClick={() => {
                    startSolutionMode();
                    setIsPlaying(true);
                  }}
                  className="button-hero px-4 py-1.5 text-sm font-semibold"
                >
                  {gameplayComplete ? "Replay AI Reasoning" : "Show AI Solution"}
                </button>
              </div>
            </div>
          </div>

          {mode === "gameplay" && gameplayComplete && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 rounded-2xl border border-emerald-300/40 bg-emerald-400/12 px-4 py-3 text-sm"
            >
              <p className="font-medium text-emerald-100">
                Perfect placement. You solved N-Queens manually. Switch to solution mode to present the full AI backtracking proof.
              </p>
            </motion.div>
          )}
        </motion.header>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="glass-panel xl:col-span-7"
          >
            <ZoneASandbox3D
              n={n}
              mode={mode}
              queens={displayedQueens}
              activeCell={activeCell}
              hintCell={hintCell}
              conflictSquares={conflictSquares}
              interactive={mode === "gameplay"}
              onCellClick={(row, col) => {
                if (mode === "gameplay") {
                  toggleGameplayQueen(row, col);
                }
              }}
            />
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-panel min-h-[300px] xl:col-span-5"
          >
            <ZoneBDecisionTree mode={mode} steps={solutionSteps} currentStep={currentStep} />
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.14 }}
            className="glass-panel xl:col-span-5"
          >
            <ZoneCLogicPanel
              n={n}
              mode={mode}
              gameplayQueens={gameplayQueens}
              gameplayComplete={gameplayComplete}
              lastAttempt={lastAttempt}
              activeStep={activeStep}
              currentStep={currentStep}
              totalSteps={totalSteps}
            />
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-panel xl:col-span-7"
          >
            <ZoneDTimeline
              mode={mode}
              currentStep={currentStep}
              totalSteps={totalSteps}
              isPlaying={isPlaying}
              playbackSpeed={playbackSpeed}
              gameplayComplete={gameplayComplete}
              onPlayPause={() => {
                if (mode !== "solution") {
                  startSolutionMode();
                  setIsPlaying(true);
                  return;
                }
                setIsPlaying(!isPlaying);
              }}
              onStepBackward={() => {
                setIsPlaying(false);
                stepBackward();
              }}
              onStepForward={() => {
                if (mode !== "solution") {
                  startSolutionMode();
                }
                setIsPlaying(false);
                stepForward();
              }}
              onScrub={(step) => {
                if (mode !== "solution") {
                  startSolutionMode();
                }
                setIsPlaying(false);
                setCurrentStep(step);
              }}
              onSpeedChange={setPlaybackSpeed}
              onSwitchToSolution={() => {
                startSolutionMode();
                setIsPlaying(false);
              }}
              onTryAgain={() => {
                resetGameplay();
                setMode("gameplay");
              }}
            />
          </motion.section>
        </div>
      </div>
    </ContainerTag>
  );
}
