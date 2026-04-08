"use client";

import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";

type CellType = "empty" | "wall" | "start" | "end";
type Algorithm = "BFS" | "A*";
type EditTool = "wall" | "erase" | "start" | "end";

interface GridCell {
  row: number;
  col: number;
  type: CellType;
}

interface PathStep {
  current: [number, number] | null;
  frontier: [number, number][];
  explored: [number, number][];
  path: [number, number][];
  message: string;
  nodesExpanded: number;
}

interface PathfindingExperienceProps {
  embedded?: boolean;
}

const GRID_SIZE = 12;
const SPEEDS = [0.5, 1, 2, 4];

const dirs: Array<[number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const keyOf = (row: number, col: number) => `${row}-${col}`;

function manhattan(a: [number, number], b: [number, number]) {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
}

function createInitialGrid(size: number): GridCell[][] {
  return Array.from({ length: size }, (_, row) =>
    Array.from({ length: size }, (_, col) => {
      if (row === 1 && col === 1) {
        return { row, col, type: "start" };
      }

      if (row === size - 2 && col === size - 2) {
        return { row, col, type: "end" };
      }

      return { row, col, type: "empty" };
    }),
  );
}

function parseKey(key: string): [number, number] {
  const [r, c] = key.split("-").map(Number);
  return [r, c];
}

function reconstructPath(
  cameFrom: Map<string, string>,
  endKey: string,
): [number, number][] {
  const path: [number, number][] = [parseKey(endKey)];
  let current = endKey;

  while (cameFrom.has(current)) {
    current = cameFrom.get(current)!;
    path.push(parseKey(current));
  }

  return path.reverse();
}

function collectStartEnd(grid: GridCell[][]): {
  start: [number, number] | null;
  end: [number, number] | null;
} {
  let start: [number, number] | null = null;
  let end: [number, number] | null = null;

  for (const row of grid) {
    for (const cell of row) {
      if (cell.type === "start") {
        start = [cell.row, cell.col];
      }
      if (cell.type === "end") {
        end = [cell.row, cell.col];
      }
    }
  }

  return { start, end };
}

function isInside(size: number, row: number, col: number) {
  return row >= 0 && row < size && col >= 0 && col < size;
}

function runBfs(grid: GridCell[][], start: [number, number], end: [number, number]): PathStep[] {
  const size = grid.length;
  const queue: [number, number][] = [start];
  const queueSet = new Set<string>([keyOf(start[0], start[1])]);
  const visited = new Set<string>([keyOf(start[0], start[1])]);
  const exploredKeys: string[] = [];
  const cameFrom = new Map<string, string>();
  const steps: PathStep[] = [];
  let nodesExpanded = 0;

  steps.push({
    current: start,
    frontier: [start],
    explored: [],
    path: [],
    message: "BFS initialized with start node in queue.",
    nodesExpanded,
  });

  while (queue.length > 0) {
    const current = queue.shift()!;
    const currentKey = keyOf(current[0], current[1]);
    queueSet.delete(currentKey);
    nodesExpanded += 1;
    exploredKeys.push(currentKey);

    steps.push({
      current,
      frontier: queue,
      explored: exploredKeys.map(parseKey),
      path: [],
      message: `Expanding node (${current[0] + 1}, ${current[1] + 1}) from FIFO queue.`,
      nodesExpanded,
    });

    if (current[0] === end[0] && current[1] === end[1]) {
      const path = reconstructPath(cameFrom, currentKey);
      steps.push({
        current,
        frontier: queue,
        explored: exploredKeys.map(parseKey),
        path,
        message: "Goal reached. Reconstructing shortest path from parent links.",
        nodesExpanded,
      });
      return steps;
    }

    for (const [dr, dc] of dirs) {
      const nr = current[0] + dr;
      const nc = current[1] + dc;

      if (!isInside(size, nr, nc)) {
        continue;
      }

      if (grid[nr][nc].type === "wall") {
        continue;
      }

      const neighborKey = keyOf(nr, nc);
      if (visited.has(neighborKey)) {
        continue;
      }

      visited.add(neighborKey);
      cameFrom.set(neighborKey, currentKey);
      queue.push([nr, nc]);
      queueSet.add(neighborKey);
    }

    steps.push({
      current,
      frontier: queue,
      explored: exploredKeys.map(parseKey),
      path: [],
      message: `Queue size after expansion: ${queueSet.size}.`,
      nodesExpanded,
    });
  }

  steps.push({
    current: null,
    frontier: [],
    explored: exploredKeys.map(parseKey),
    path: [],
    message: "No path found. Frontier exhausted.",
    nodesExpanded,
  });

  return steps;
}

function runAStar(grid: GridCell[][], start: [number, number], end: [number, number]): PathStep[] {
  const size = grid.length;
  const open: [number, number][] = [start];
  const openSet = new Set<string>([keyOf(start[0], start[1])]);
  const closed = new Set<string>();
  const cameFrom = new Map<string, string>();
  const g = new Map<string, number>([[keyOf(start[0], start[1]), 0]]);
  const f = new Map<string, number>([[keyOf(start[0], start[1]), manhattan(start, end)]]);
  const steps: PathStep[] = [];
  let nodesExpanded = 0;

  steps.push({
    current: start,
    frontier: [start],
    explored: [],
    path: [],
    message: "A* initialized with f(n)=g(n)+h(n).",
    nodesExpanded,
  });

  while (open.length > 0) {
    open.sort((a, b) => {
      const ak = keyOf(a[0], a[1]);
      const bk = keyOf(b[0], b[1]);
      return (f.get(ak) ?? Infinity) - (f.get(bk) ?? Infinity);
    });

    const current = open.shift()!;
    const currentKey = keyOf(current[0], current[1]);
    openSet.delete(currentKey);
    closed.add(currentKey);
    nodesExpanded += 1;

    steps.push({
      current,
      frontier: open,
      explored: Array.from(closed).map(parseKey),
      path: [],
      message: `Expanding best-f node (${current[0] + 1}, ${current[1] + 1}).`,
      nodesExpanded,
    });

    if (current[0] === end[0] && current[1] === end[1]) {
      const path = reconstructPath(cameFrom, currentKey);
      steps.push({
        current,
        frontier: open,
        explored: Array.from(closed).map(parseKey),
        path,
        message: "Goal reached with cost-guided expansion. Final path recovered.",
        nodesExpanded,
      });
      return steps;
    }

    for (const [dr, dc] of dirs) {
      const nr = current[0] + dr;
      const nc = current[1] + dc;

      if (!isInside(size, nr, nc)) {
        continue;
      }

      if (grid[nr][nc].type === "wall") {
        continue;
      }

      const neighborKey = keyOf(nr, nc);
      if (closed.has(neighborKey)) {
        continue;
      }

      const tentativeG = (g.get(currentKey) ?? Infinity) + 1;
      const previousG = g.get(neighborKey) ?? Infinity;

      if (tentativeG < previousG) {
        cameFrom.set(neighborKey, currentKey);
        g.set(neighborKey, tentativeG);
        f.set(neighborKey, tentativeG + manhattan([nr, nc], end));

        if (!openSet.has(neighborKey)) {
          open.push([nr, nc]);
          openSet.add(neighborKey);
        }
      }
    }

    steps.push({
      current,
      frontier: open,
      explored: Array.from(closed).map(parseKey),
      path: [],
      message: `Open set size after expansion: ${openSet.size}.`,
      nodesExpanded,
    });
  }

  steps.push({
    current: null,
    frontier: [],
    explored: Array.from(closed).map(parseKey),
    path: [],
    message: "No path found. Open set exhausted.",
    nodesExpanded,
  });

  return steps;
}

function computeSteps(
  grid: GridCell[][],
  algorithm: Algorithm,
): PathStep[] {
  const { start, end } = collectStartEnd(grid);

  if (!start || !end) {
    return [
      {
        current: null,
        frontier: [],
        explored: [],
        path: [],
        message: "Define exactly one start and one end cell before running.",
        nodesExpanded: 0,
      },
    ];
  }

  return algorithm === "BFS" ? runBfs(grid, start, end) : runAStar(grid, start, end);
}

export function PathfindingExperience({ embedded = false }: PathfindingExperienceProps) {
  const ContainerTag = embedded ? "div" : "main";

  const [grid, setGrid] = useState<GridCell[][]>(() => createInitialGrid(GRID_SIZE));
  const [mode, setMode] = useState<"gameplay" | "solution">("gameplay");
  const [tool, setTool] = useState<EditTool>("wall");
  const [algorithm, setAlgorithm] = useState<Algorithm>("A*");
  const [steps, setSteps] = useState<PathStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  const activeStep = mode === "solution" ? steps[currentStep] ?? null : null;

  useEffect(() => {
    if (mode !== "solution" || !isPlaying || steps.length === 0) {
      return;
    }

    if (currentStep >= steps.length - 1) {
      return;
    }

    const timer = window.setTimeout(() => {
      setCurrentStep((prev) => {
        const next = Math.min(prev + 1, steps.length - 1);
        if (next >= steps.length - 1) {
          setIsPlaying(false);
        }
        return next;
      });
    }, Math.max(90, Math.round(500 / speed)));

    return () => window.clearTimeout(timer);
  }, [mode, isPlaying, currentStep, steps.length, speed]);

  const frontierLookup = useMemo(() => {
    if (!activeStep) {
      return new Set<string>();
    }
    return new Set(activeStep.frontier.map(([row, col]) => keyOf(row, col)));
  }, [activeStep]);

  const exploredLookup = useMemo(() => {
    if (!activeStep) {
      return new Set<string>();
    }
    return new Set(activeStep.explored.map(([row, col]) => keyOf(row, col)));
  }, [activeStep]);

  const pathLookup = useMemo(() => {
    if (!activeStep) {
      return new Set<string>();
    }
    return new Set(activeStep.path.map(([row, col]) => keyOf(row, col)));
  }, [activeStep]);

  const currentKey = activeStep?.current ? keyOf(activeStep.current[0], activeStep.current[1]) : null;

  const timelinePoints = useMemo(() => {
    if (steps.length === 0) {
      return "";
    }

    const maxNodes = Math.max(...steps.map((step) => step.nodesExpanded), 1);
    return steps
      .map((step, index) => {
        const x = (index / Math.max(steps.length - 1, 1)) * 100;
        const y = 100 - (step.nodesExpanded / maxNodes) * 100;
        return `${x},${y}`;
      })
      .join(" ");
  }, [steps]);

  const paintCell = (row: number, col: number) => {
    if (mode !== "gameplay") {
      return;
    }

    setGrid((prev) => {
      const next = prev.map((gridRow) => gridRow.map((cell) => ({ ...cell })));
      const target = next[row][col];

      if (tool === "start") {
        for (const gridRow of next) {
          for (const cell of gridRow) {
            if (cell.type === "start") {
              cell.type = "empty";
            }
          }
        }
        target.type = "start";
        return next;
      }

      if (tool === "end") {
        for (const gridRow of next) {
          for (const cell of gridRow) {
            if (cell.type === "end") {
              cell.type = "empty";
            }
          }
        }
        target.type = "end";
        return next;
      }

      if (target.type === "start" || target.type === "end") {
        return next;
      }

      target.type = tool === "wall" ? "wall" : "empty";
      return next;
    });
  };

  const resetBoard = () => {
    setGrid(createInitialGrid(GRID_SIZE));
    setMode("gameplay");
    setSteps([]);
    setCurrentStep(0);
    setIsPlaying(false);
    setSpeed(1);
  };

  const runSolution = () => {
    const generated = computeSteps(grid, algorithm);
    setSteps(generated);
    setCurrentStep(0);
    setMode("solution");
    setIsPlaying(true);
  };

  const statusText =
    mode === "gameplay"
      ? "Design the maze, choose BFS or A*, then play algorithm playback frame-by-frame."
      : activeStep?.message ?? "Playback ready.";

  return (
    <ContainerTag className="w-full px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-4 lg:gap-5">
        <motion.header
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel texture-grid overflow-hidden px-5 py-4 sm:px-6"
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="tag inline-flex">AlgoScape Search Sandbox</p>
              <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">Escape Maze: BFS and A*</h2>
              <p className="mt-1 text-sm text-soft sm:text-base">{statusText}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="tag">Mode: {mode}</span>
              <span className="tag">Algorithm: {algorithm}</span>
              <button
                type="button"
                onClick={resetBoard}
                className="button-muted px-4 py-1.5 text-sm font-semibold"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={runSolution}
                className="button-hero px-4 py-1.5 text-sm font-semibold"
              >
                Run {algorithm}
              </button>
            </div>
          </div>
        </motion.header>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <section className="glass-panel xl:col-span-7">
            <div className="p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-semibold">Zone A: Maze Board</h3>
                <div className="flex flex-wrap gap-2">
                  {(["wall", "erase", "start", "end"] as EditTool[]).map((toolName) => (
                    <button
                      key={toolName}
                      type="button"
                      onClick={() => setTool(toolName)}
                      className={`button-muted px-3 py-1 text-xs font-semibold ${
                        tool === toolName ? "border-emerald-300/80 bg-emerald-400/20" : ""
                      }`}
                      disabled={mode !== "gameplay"}
                    >
                      {toolName.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-12 gap-1 rounded-2xl border border-[#9bc0ff33] bg-[#08142bcc] p-2">
                {grid.flat().map((cell) => {
                  const k = keyOf(cell.row, cell.col);
                  const isCurrent = currentKey === k;
                  const isFrontier = frontierLookup.has(k);
                  const isExplored = exploredLookup.has(k);
                  const isPath = pathLookup.has(k);

                  let className = "border-[#9bc0ff22] bg-[#0f1f42]";

                  if (cell.type === "wall") {
                    className = "border-[#22375f] bg-[#1f2f52]";
                  }
                  if (cell.type === "start") {
                    className = "border-cyan-300/60 bg-cyan-400/30";
                  }
                  if (cell.type === "end") {
                    className = "border-emerald-300/60 bg-emerald-400/30";
                  }
                  if (isExplored) {
                    className = "border-violet-300/45 bg-violet-400/20";
                  }
                  if (isFrontier) {
                    className = "border-sky-300/60 bg-sky-400/28";
                  }
                  if (isPath) {
                    className = "border-emerald-300/80 bg-emerald-400/42";
                  }
                  if (isCurrent) {
                    className = "border-amber-300/85 bg-amber-300/48";
                  }

                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => paintCell(cell.row, cell.col)}
                      disabled={mode !== "gameplay"}
                      className={`aspect-square rounded-[6px] border text-[10px] font-semibold transition ${className}`}
                      title={`(${cell.row + 1}, ${cell.col + 1})`}
                    >
                      {cell.type === "start" ? "S" : cell.type === "end" ? "E" : ""}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-soft sm:grid-cols-5 sm:text-xs">
                <p>Amber: current</p>
                <p>Sky: frontier</p>
                <p>Violet: explored</p>
                <p>Green: final path</p>
                <p>S/E: start and goal</p>
              </div>
            </div>
          </section>

          <section className="glass-panel xl:col-span-5">
            <div className="p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-lg font-semibold">Zone B: Search Progress</h3>
                <span className="tag">Nodes Expanded</span>
              </div>

              <div className="rounded-2xl border border-[#9bc0ff33] bg-[#08142bcc] p-3">
                <svg viewBox="0 0 100 100" className="h-52 w-full">
                  <polyline
                    fill="none"
                    stroke="#58d9b4"
                    strokeWidth="2"
                    points={timelinePoints}
                  />
                </svg>
              </div>

              <div className="mt-3 space-y-2 text-sm text-soft">
                <p>
                  Frame: {mode === "solution" ? `${Math.min(currentStep + 1, Math.max(steps.length, 1))}/${Math.max(steps.length, 1)}` : "Gameplay"}
                </p>
                <p>Latest nodes explored: {activeStep?.nodesExpanded ?? 0}</p>
              </div>
            </div>
          </section>

          <section className="glass-panel xl:col-span-5">
            <div className="p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-semibold">Zone C: Logic + Theory</h3>
                <div className="flex gap-2">
                  {(["BFS", "A*"] as Algorithm[]).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setAlgorithm(item)}
                      className={`button-muted px-3 py-1 text-xs font-semibold ${
                        algorithm === item ? "border-emerald-300/80 bg-emerald-400/20" : ""
                      }`}
                      disabled={mode !== "gameplay"}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#9bc0ff33] bg-[#0d1a36a8] p-3 text-sm text-[#dbe9ff]">
                <p className="mb-2 text-xs uppercase tracking-wide text-soft">Current Explanation</p>
                <p>{activeStep?.message ?? "Choose algorithm and run to generate full execution trace."}</p>
                <p className="mt-2 text-soft">
                  {algorithm === "BFS"
                    ? "BFS explores level-by-level and guarantees shortest path on unweighted grids."
                    : "A* uses f(n)=g(n)+h(n) to prioritize promising nodes and reduce unnecessary exploration."}
                </p>
              </div>

              <pre className="mt-3 overflow-x-auto rounded-2xl border border-[#9bc0ff33] bg-[#08142bcc] p-3 text-xs leading-6 text-[#cfdff8] sm:text-sm">
{algorithm === "BFS"
  ? `BFS(start):
  queue <- [start]
  visited <- {start}
  while queue not empty:
    node <- pop_front(queue)
    if node == goal: return path
    for each neighbor:
      if valid and not visited:
        visited.add(neighbor)
        queue.push(neighbor)`
  : `A*(start, goal):
  open <- {start}
  g(start) = 0
  f(start) = h(start, goal)
  while open not empty:
    node <- argmin f(node)
    if node == goal: return path
    for each neighbor:
      tentative = g(node) + cost
      if tentative better:
        update parent and scores`}
              </pre>
            </div>
          </section>

          <section className="glass-panel xl:col-span-7">
            <div className="p-4 sm:p-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-semibold">Zone D: Playback Timeline</h3>
                <span className="tag">
                  {mode === "solution" ? `Frame ${Math.min(currentStep + 1, Math.max(steps.length, 1))}` : "Gameplay"}
                </span>
              </div>

              {mode !== "solution" ? (
                <div className="rounded-2xl border border-[#9bc0ff33] bg-[#0d1a36a8] p-3 text-sm text-soft">
                  Press Run to compute full trace, then replay with play, pause, step, and scrub.
                </div>
              ) : (
                <>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(steps.length - 1, 0)}
                    value={Math.min(currentStep, Math.max(steps.length - 1, 0))}
                    aria-label="Pathfinding playback timeline"
                    title="Pathfinding playback timeline"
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
                        if (currentStep >= Math.max(steps.length - 1, 0)) {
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
                      onClick={() => setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1))}
                      className="button-muted px-4 py-2 text-sm font-semibold"
                    >
                      Step +
                    </button>

                    {SPEEDS.map((value) => (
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
