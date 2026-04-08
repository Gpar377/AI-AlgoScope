import { create } from "zustand";

export type ConflictType = "row" | "column" | "diagonal1" | "diagonal2";

export interface ConflictDetail {
  type: ConflictType;
  conflictWith: [number, number];
}

export interface NQueensStep {
  stepNumber: number;
  column: number;
  row: number;
  action: "try" | "place" | "backtrack" | "solved" | "conflict";
  queenPositions: [number, number][];
  conflicts: ConflictDetail[];
  nodeId: string;
  parentNodeId: string | null;
  nodeStatus: "active" | "valid" | "invalid" | "pruned";
  nodesExplored: number;
  backtrackCount: number;
  recursionDepth: number;
  message: string;
}

export interface AttemptFeedback {
  row: number;
  col: number;
  valid: boolean;
  conflicts: ConflictDetail[];
}

interface NQueensStore {
  n: number;
  mode: "gameplay" | "solution";
  gameplayQueens: [number, number][];
  lastAttempt: AttemptFeedback | null;
  solutionSteps: NQueensStep[];
  solutionForN: number | null;
  currentStep: number;
  isPlaying: boolean;
  playbackSpeed: number;
  attemptCount: number;
  setN: (n: number) => void;
  setMode: (mode: "gameplay" | "solution") => void;
  toggleGameplayQueen: (row: number, col: number) => void;
  resetGameplay: () => void;
  checkGameplayComplete: () => boolean;
  generateSolution: () => void;
  startSolutionMode: () => void;
  setCurrentStep: (step: number) => void;
  stepForward: () => void;
  stepBackward: () => void;
  setIsPlaying: (playing: boolean) => void;
  setPlaybackSpeed: (speed: number) => void;
  incrementAttempt: () => void;
  isSafeToPlace: (row: number, col: number, queens: [number, number][]) => boolean;
  getHint: () => [number, number] | null;
}

function getConflicts(
  row: number,
  col: number,
  queens: [number, number][],
): ConflictDetail[] {
  const conflicts: ConflictDetail[] = [];

  for (const [qRow, qCol] of queens) {
    if (qRow === row) {
      conflicts.push({ type: "row", conflictWith: [qRow, qCol] });
    }

    if (qCol === col) {
      conflicts.push({ type: "column", conflictWith: [qRow, qCol] });
    }

    if (Math.abs(qRow - row) === Math.abs(qCol - col)) {
      const diagonalType: ConflictType =
        qRow - qCol === row - col ? "diagonal1" : "diagonal2";
      conflicts.push({ type: diagonalType, conflictWith: [qRow, qCol] });
    }
  }

  return conflicts;
}

function solveNQueensWithSteps(n: number): NQueensStep[] {
  const steps: NQueensStep[] = [];
  const queens: [number, number][] = [];
  const activeNodeByDepth: Array<string | null> = Array.from(
    { length: n },
    () => null,
  );

  let stepNumber = 0;
  let nodesExplored = 0;
  let backtrackCount = 0;
  let nodeCounter = 0;

  const nextNodeId = () => `node-${nodeCounter++}`;

  const pushStep = (
    payload: Omit<
      NQueensStep,
      "stepNumber" | "queenPositions" | "nodesExplored" | "backtrackCount"
    >,
  ) => {
    steps.push({
      stepNumber: stepNumber++,
      queenPositions: [...queens],
      nodesExplored,
      backtrackCount,
      ...payload,
    });
  };

  const solve = (col: number, depth: number): boolean => {
    if (col === n) {
      pushStep({
        column: col,
        row: -1,
        action: "solved",
        conflicts: [],
        nodeId: nextNodeId(),
        parentNodeId: activeNodeByDepth[depth - 1] ?? null,
        nodeStatus: "valid",
        recursionDepth: depth,
        message: "All queens placed safely. Solution complete.",
      });
      return true;
    }

    for (let row = 0; row < n; row += 1) {
      const nodeId = nextNodeId();
      const parentNodeId = depth === 0 ? null : activeNodeByDepth[depth - 1];
      const conflicts = getConflicts(row, col, queens);
      const safe = conflicts.length === 0;

      nodesExplored += 1;

      pushStep({
        column: col,
        row,
        action: "try",
        conflicts,
        nodeId,
        parentNodeId,
        nodeStatus: safe ? "active" : "invalid",
        recursionDepth: depth,
        message: `Trying row ${row + 1}, column ${col + 1}.`,
      });

      if (!safe) {
        pushStep({
          column: col,
          row,
          action: "conflict",
          conflicts,
          nodeId,
          parentNodeId,
          nodeStatus: "invalid",
          recursionDepth: depth,
          message: `Conflict detected at row ${row + 1}, column ${col + 1}.`,
        });
        continue;
      }

      queens.push([row, col]);
      activeNodeByDepth[depth] = nodeId;

      pushStep({
        column: col,
        row,
        action: "place",
        conflicts: [],
        nodeId,
        parentNodeId,
        nodeStatus: "valid",
        recursionDepth: depth,
        message: `Placed queen at row ${row + 1}, column ${col + 1}.`,
      });

      if (solve(col + 1, depth + 1)) {
        return true;
      }

      queens.pop();
      activeNodeByDepth[depth] = null;
      backtrackCount += 1;

      pushStep({
        column: col,
        row,
        action: "backtrack",
        conflicts: [],
        nodeId,
        parentNodeId,
        nodeStatus: "pruned",
        recursionDepth: depth,
        message: `Backtracking from row ${row + 1}, column ${col + 1}.`,
      });
    }

    return false;
  };

  const solved = solve(0, 0);

  if (!solved) {
    pushStep({
      column: n,
      row: -1,
      action: "conflict",
      conflicts: [],
      nodeId: nextNodeId(),
      parentNodeId: null,
      nodeStatus: "invalid",
      recursionDepth: 0,
      message: "No solution exists for this board size.",
    });
  }

  return steps;
}

const clampN = (value: number) => Math.max(4, Math.min(12, value));

export const useNQueensStore = create<NQueensStore>((set, get) => ({
  n: 8,
  mode: "gameplay",
  gameplayQueens: [],
  lastAttempt: null,
  solutionSteps: [],
  solutionForN: null,
  currentStep: 0,
  isPlaying: false,
  playbackSpeed: 1,
  attemptCount: 0,

  setN: (n) => {
    const nextN = clampN(n);
    set({
      n: nextN,
      mode: "gameplay",
      gameplayQueens: [],
      lastAttempt: null,
      solutionSteps: [],
      solutionForN: null,
      currentStep: 0,
      isPlaying: false,
      playbackSpeed: 1,
    });
  },

  setMode: (mode) => set({ mode }),

  toggleGameplayQueen: (row, col) => {
    const { gameplayQueens } = get();
    const queenExists = gameplayQueens.some(([r, c]) => r === row && c === col);

    if (queenExists) {
      set({
        gameplayQueens: gameplayQueens.filter(
          ([r, c]) => !(r === row && c === col),
        ),
        lastAttempt: null,
      });
      return;
    }

    // Keep gameplay intuitive: exactly one queen per column by replacing existing queen in that column.
    const filteredQueens = gameplayQueens.filter(([, existingCol]) => existingCol !== col);
    const conflicts = getConflicts(row, col, filteredQueens);

    if (conflicts.length === 0) {
      const nextQueens = [...filteredQueens, [row, col] as [number, number]].sort(
        (a, b) => a[1] - b[1],
      );
      set({
        gameplayQueens: nextQueens,
        lastAttempt: { row, col, valid: true, conflicts: [] },
      });
      return;
    }

    set({
      lastAttempt: {
        row,
        col,
        valid: false,
        conflicts,
      },
    });
  },

  resetGameplay: () =>
    set({
      mode: "gameplay",
      gameplayQueens: [],
      lastAttempt: null,
      isPlaying: false,
      currentStep: 0,
    }),

  checkGameplayComplete: () => {
    const { gameplayQueens, n } = get();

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
  },

  generateSolution: () => {
    const { n } = get();
    const steps = solveNQueensWithSteps(n);
    set({
      solutionSteps: steps,
      solutionForN: n,
      currentStep: 0,
      isPlaying: false,
    });
  },

  startSolutionMode: () => {
    const { solutionForN, n, solutionSteps, incrementAttempt } = get();
    incrementAttempt();

    if (solutionForN !== n || solutionSteps.length === 0) {
      const steps = solveNQueensWithSteps(n);
      set({
        mode: "solution",
        solutionSteps: steps,
        solutionForN: n,
        currentStep: 0,
        isPlaying: false,
      });
      return;
    }

    set({ mode: "solution", currentStep: 0, isPlaying: false });
  },

  setCurrentStep: (step) => {
    const maxStep = Math.max(get().solutionSteps.length - 1, 0);
    const clampedStep = Math.max(0, Math.min(step, maxStep));
    set({ currentStep: clampedStep });
  },

  stepForward: () => {
    const { currentStep, solutionSteps } = get();
    const maxStep = Math.max(solutionSteps.length - 1, 0);
    set({ currentStep: Math.min(currentStep + 1, maxStep) });
  },

  stepBackward: () => {
    const { currentStep } = get();
    set({ currentStep: Math.max(currentStep - 1, 0) });
  },

  setIsPlaying: (playing) => set({ isPlaying: playing }),

  setPlaybackSpeed: (speed) => {
    const normalized = Math.max(0.25, Math.min(speed, 4));
    set({ playbackSpeed: normalized });
  },

  incrementAttempt: () =>
    set((state) => ({
      attemptCount: state.attemptCount + 1,
    })),

  isSafeToPlace: (row, col, queens) => getConflicts(row, col, queens).length === 0,

  getHint: () => {
    const { n, gameplayQueens } = get();
    const placedColumns = new Set(gameplayQueens.map(([, col]) => col));

    let targetCol = -1;
    for (let col = 0; col < n; col += 1) {
      if (!placedColumns.has(col)) {
        targetCol = col;
        break;
      }
    }

    if (targetCol === -1) {
      return null;
    }

    for (let row = 0; row < n; row += 1) {
      if (getConflicts(row, targetCol, gameplayQueens).length === 0) {
        return [row, targetCol];
      }
    }

    return null;
  },
}));
