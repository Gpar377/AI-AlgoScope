"use client";

import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import { NQueensExperience } from "@/components/NQueensExperience";
import { PathfindingExperience } from "@/components/PathfindingExperience";
import { TicTacToeExperience } from "@/components/TicTacToeExperience";

type ModuleId = "pathfinding" | "tictactoe" | "nqueens";

interface ModuleInfo {
  id: ModuleId;
  title: string;
  subtitle: string;
  algorithms: string;
}

const modules: ModuleInfo[] = [
  {
    id: "pathfinding",
    title: "Pathfinding Lab",
    subtitle: "Escape Maze",
    algorithms: "BFS, A*",
  },
  {
    id: "tictactoe",
    title: "Adversarial Arena",
    subtitle: "Unbeatable Tic-Tac-Toe",
    algorithms: "Minimax",
  },
  {
    id: "nqueens",
    title: "Constraint Studio",
    subtitle: "N-Queens",
    algorithms: "Backtracking",
  },
];

export function AlgoScapePlayground() {
  const [activeModule, setActiveModule] = useState<ModuleId>("pathfinding");

  const activeInfo = useMemo(
    () => modules.find((entry) => entry.id === activeModule) ?? modules[0],
    [activeModule],
  );

  return (
    <main className="w-full px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 lg:gap-5">
        <motion.header
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel texture-grid overflow-hidden px-5 py-4 sm:px-6"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2">
              <p className="tag inline-flex w-fit">AI Algorithm Playground</p>
              <h1 className="text-3xl font-semibold leading-tight sm:text-4xl">
                Learn AI by playing. Visualize how algorithms think.
              </h1>
              <p className="max-w-4xl text-sm text-soft sm:text-base">
                One unified sandbox for search, adversarial reasoning, and
                constraint solving with synchronized visual explanation.
              </p>
            </div>
          </div>
        </motion.header>

        <section className="glass-panel px-4 py-4 sm:px-5 sm:py-5">
          <div className="grid gap-3 md:grid-cols-3">
            {modules.map((module) => {
              const active = module.id === activeModule;
              return (
                <button
                  key={module.id}
                  type="button"
                  onClick={() => setActiveModule(module.id)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    active
                      ? "border-emerald-300/75 bg-emerald-400/12"
                      : "border-[#9bc0ff33] bg-[#0d1a36a8] hover:border-emerald-300/45"
                  }`}
                >
                  <h2 className="text-lg font-semibold">{module.title}</h2>
                  <p className="text-sm text-soft">{module.subtitle}</p>
                  <p className="mt-2 text-xs text-[#d9e9ff]">Algorithms: {module.algorithms}</p>
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="tag">Active Module: {activeInfo.title}</span>
            <span className="tag">{activeInfo.algorithms}</span>
          </div>
        </section>

        <section>
          {activeModule === "pathfinding" && <PathfindingExperience embedded />}
          {activeModule === "tictactoe" && <TicTacToeExperience embedded />}
          {activeModule === "nqueens" && <NQueensExperience embedded />}
        </section>
      </div>
    </main>
  );
}
