"use client";

interface ZoneDTimelineProps {
  mode: "gameplay" | "solution";
  currentStep: number;
  totalSteps: number;
  isPlaying: boolean;
  playbackSpeed: number;
  gameplayComplete: boolean;
  onPlayPause: () => void;
  onStepBackward: () => void;
  onStepForward: () => void;
  onScrub: (step: number) => void;
  onSpeedChange: (speed: number) => void;
  onSwitchToSolution: () => void;
  onTryAgain: () => void;
}

const SPEEDS = [0.5, 1, 2, 4];

export function ZoneDTimeline({
  mode,
  currentStep,
  totalSteps,
  isPlaying,
  playbackSpeed,
  gameplayComplete,
  onPlayPause,
  onStepBackward,
  onStepForward,
  onScrub,
  onSpeedChange,
  onSwitchToSolution,
  onTryAgain,
}: ZoneDTimelineProps) {
  const hasSolution = totalSteps > 0;
  const progressPercent =
    mode === "solution" && hasSolution
      ? Math.round((currentStep / Math.max(totalSteps - 1, 1)) * 100)
      : 0;

  return (
    <div className="flex h-full flex-col gap-4 px-4 py-3 sm:px-5 sm:py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Zone D: Timeline Controls</h2>
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
          <span className="tag">
            {mode === "solution" ? `Frame ${Math.min(currentStep + 1, totalSteps)}/${totalSteps}` : "Gameplay mode"}
          </span>
          {mode === "solution" && <span className="tag">Progress {progressPercent}%</span>}
          <span className="tag">Space Play/Pause</span>
        </div>
      </div>

      <div className="accent-rule" />

      {mode === "gameplay" ? (
        <div className="grid gap-3 sm:grid-cols-[1.1fr_1fr]">
          <div className="rounded-2xl border border-[#9bc0ff33] bg-[#0d1a36a8] p-3">
            <p className="text-sm text-soft">
              {gameplayComplete
                ? "Great run. You solved N-Queens manually. Switch to AI mode to show the exact backtracking proof for viva."
                : "Try solving manually first. Place one queen per column with zero attacks, then switch to AI mode for a polished explanation."}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSwitchToSolution}
              className="button-hero pulse-ring flex-1 px-4 py-2 text-sm font-semibold"
            >
              Enter Solution Mode
            </button>
            <button type="button" onClick={onTryAgain} className="button-muted px-4 py-2 text-sm font-semibold">
              Try Again
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="rounded-2xl border border-[#9bc0ff33] bg-[#08142bcc] px-3 py-3 sm:px-4">
            <input
              type="range"
              min={0}
              max={Math.max(totalSteps - 1, 0)}
              value={Math.min(currentStep, Math.max(totalSteps - 1, 0))}
              onChange={(event) => onScrub(Number(event.target.value))}
              className="w-full"
              aria-label="Playback timeline"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onStepBackward}
                className="button-muted min-w-[86px] px-4 py-2 text-sm font-semibold"
              >
                Step -
              </button>
              <button
                type="button"
                onClick={onPlayPause}
                className="button-hero min-w-[110px] px-4 py-2 text-sm font-semibold"
              >
                {isPlaying ? "Pause" : "Play"}
              </button>
              <button
                type="button"
                onClick={onStepForward}
                className="button-muted min-w-[86px] px-4 py-2 text-sm font-semibold"
              >
                Step +
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {SPEEDS.map((speed) => (
                <button
                  key={speed}
                  type="button"
                  onClick={() => onSpeedChange(speed)}
                  className={`button-muted min-w-[64px] px-3 py-2 text-sm font-semibold ${
                    playbackSpeed === speed ? "border-emerald-300/80 bg-emerald-400/20" : ""
                  }`}
                >
                  {speed}x
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
