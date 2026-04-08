"use client";

import * as d3 from "d3";
import { useEffect, useMemo, useRef, useState } from "react";
import type { NQueensStep } from "@/store/useNQueensStore";

interface ZoneBDecisionTreeProps {
  mode: "gameplay" | "solution";
  steps: NQueensStep[];
  currentStep: number;
}

interface TreeNodeDatum {
  id: string;
  parentId?: string;
  label: string;
  status: "active" | "valid" | "invalid" | "pruned";
  active: boolean;
}

const statusColors: Record<TreeNodeDatum["status"], string> = {
  active: "#ffd166",
  valid: "#58d9b4",
  invalid: "#ff6b6b",
  pruned: "#8193bc",
};

export function ZoneBDecisionTree({ mode, steps, currentStep }: ZoneBDecisionTreeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ width: 640, height: 320 });

  useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      setSize({
        width: Math.max(320, Math.floor(entry.contentRect.width)),
        height: Math.max(240, Math.floor(entry.contentRect.height)),
      });
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const treeNodes = useMemo(() => {
    const visibleSteps = mode === "solution" ? steps.slice(0, currentStep + 1) : [];
    const nodeMap = new Map<string, TreeNodeDatum>();
    const activeNodeId = visibleSteps.at(-1)?.nodeId ?? null;

    for (const step of visibleSteps) {
      const existing = nodeMap.get(step.nodeId);
      const baseLabel =
        step.action === "solved"
          ? "Solved"
          : `C${step.column + 1}-R${step.row + 1}`;

      if (!existing) {
        nodeMap.set(step.nodeId, {
          id: step.nodeId,
          parentId: step.parentNodeId ?? "root",
          label: baseLabel,
          status: step.nodeStatus,
          active: step.nodeId === activeNodeId,
        });
        continue;
      }

      existing.status = step.nodeStatus;
      existing.label = baseLabel;
      existing.active = step.nodeId === activeNodeId;
    }

    return [
      {
        id: "root",
        parentId: undefined,
        label: "Start",
        status: "valid",
        active: false,
      } as TreeNodeDatum,
      ...Array.from(nodeMap.values()),
    ];
  }, [mode, steps, currentStep]);

  useEffect(() => {
    if (!svgRef.current) {
      return;
    }

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    if (mode !== "solution" || treeNodes.length <= 1) {
      return;
    }

    const margin = { top: 18, right: 28, bottom: 20, left: 18 };
    const width = size.width;
    const height = size.height;

    const root = d3
      .stratify<TreeNodeDatum>()
      .id((d) => d.id)
      .parentId((d) => d.parentId)(treeNodes);

    const treeLayout = d3
      .tree<TreeNodeDatum>()
      .size([height - margin.top - margin.bottom, width - margin.left - margin.right - 24]);

    const hierarchy = treeLayout(root);

    const graph = svg
      .attr("viewBox", `0 0 ${width} ${height}`)
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const linkGenerator = d3
      .linkHorizontal<d3.HierarchyPointLink<TreeNodeDatum>, d3.HierarchyPointNode<TreeNodeDatum>>()
      .x((d) => d.y)
      .y((d) => d.x);

    graph
      .append("g")
      .attr("fill", "none")
      .selectAll("path")
      .data(hierarchy.links())
      .join("path")
      .attr("d", linkGenerator)
      .attr("stroke", "#4f6d9d")
      .attr("stroke-opacity", 0.65)
      .attr("stroke-width", 1.3);

    const node = graph
      .append("g")
      .selectAll("g")
      .data(hierarchy.descendants())
      .join("g")
      .attr("transform", (d) => `translate(${d.y},${d.x})`);

    node
      .append("circle")
      .attr("r", (d) => {
        if (d.data.id === "root") {
          return 7;
        }
        return d.data.active ? 7.8 : 6;
      })
      .attr("fill", (d) => (d.data.id === "root" ? "#7fb4ff" : statusColors[d.data.status]))
      .attr("stroke", "#eef6ff")
      .attr("stroke-width", (d) => (d.data.active ? 1.35 : 0.9));

    node
      .filter((d) => d.data.active)
      .append("circle")
      .attr("r", 12)
      .attr("fill", "none")
      .attr("stroke", "#ffd166")
      .attr("stroke-width", 1.4)
      .attr("stroke-opacity", 0.85);

    node
      .append("text")
      .text((d) => d.data.label)
      .attr("x", (d) => (d.children ? -10 : 10))
      .attr("y", 0)
      .attr("dy", "0.32em")
      .attr("text-anchor", (d) => (d.children ? "end" : "start"))
      .attr("font-size", 10)
      .attr("font-weight", (d) => (d.data.active ? 700 : 500))
      .attr("fill", "#d6e4fb");
  }, [mode, treeNodes, size]);

  return (
    <div ref={containerRef} className="flex h-[310px] flex-col overflow-hidden px-4 py-3 sm:h-[335px] sm:px-5 sm:py-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Zone B: Decision Tree</h2>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="tag">Green = valid</span>
          <span className="tag">Rose = conflict</span>
          <span className="tag">Amber = active</span>
        </div>
      </div>
      <div className="accent-rule mb-3" />

      {mode === "gameplay" ? (
        <div className="grid h-full place-items-center rounded-2xl border border-[#9bc0ff33] bg-[#0d1a36a8] p-6 text-center">
          <p className="max-w-md text-sm leading-6 text-soft sm:text-base">
            Decision tree activates when you switch to solution mode. It will animate each branch,
            show conflicts in red, and reveal where backtracking prunes dead paths.
          </p>
        </div>
      ) : (
        <svg ref={svgRef} className="h-full w-full rounded-2xl border border-[#9bc0ff33] bg-[#08142bcc]" />
      )}
    </div>
  );
}
