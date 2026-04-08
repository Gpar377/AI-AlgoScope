"use client";

import { ContactShadows, Environment, OrbitControls } from "@react-three/drei";
import { Canvas, ThreeEvent, useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import type { Group } from "three";

interface ZoneASandbox3DProps {
  n: number;
  mode: "gameplay" | "solution";
  queens: [number, number][];
  activeCell: [number, number] | null;
  hintCell: [number, number] | null;
  conflictSquares: [number, number][];
  interactive: boolean;
  onCellClick: (row: number, col: number) => void;
}

const toKey = (row: number, col: number) => `${row}-${col}`;

const toPosition = (row: number, col: number, n: number): [number, number, number] => {
  const offset = (n - 1) / 2;
  return [col - offset, 0, row - offset];
};

function QueenPiece({
  row,
  col,
  n,
  highlighted,
}: {
  row: number;
  col: number;
  n: number;
  highlighted: boolean;
}) {
  const groupRef = useRef<Group>(null);
  const seed = row * 10 + col;

  useFrame(({ clock }) => {
    if (!groupRef.current) {
      return;
    }

    const drift = Math.sin(clock.elapsedTime * 2.1 + seed) * 0.03;
    groupRef.current.position.y = 0.24 + drift;
    groupRef.current.rotation.y += highlighted ? 0.007 : 0.003;
  });

  const [x, , z] = toPosition(row, col, n);

  return (
    <group ref={groupRef} position={[x, 0.24, z]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.18, 0.22, 0.16, 18]} />
        <meshStandardMaterial
          color={highlighted ? "#ffd166" : "#58d9b4"}
          metalness={0.6}
          roughness={0.25}
          emissive={highlighted ? "#ffbe55" : "#2f8f7d"}
          emissiveIntensity={highlighted ? 0.5 : 0.28}
        />
      </mesh>

      <mesh position={[0, 0.17, 0]} castShadow>
        <coneGeometry args={[0.14, 0.24, 18]} />
        <meshStandardMaterial
          color={highlighted ? "#ffe08a" : "#73efcb"}
          metalness={0.5}
          roughness={0.3}
          emissive={highlighted ? "#f5b53c" : "#3ca98f"}
          emissiveIntensity={0.45}
        />
      </mesh>

      <mesh position={[0, 0.34, 0]} castShadow>
        <sphereGeometry args={[0.06, 16, 16]} />
        <meshStandardMaterial color="#f6f9ff" emissive="#ffe8a8" emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}

function BoardTile({
  row,
  col,
  n,
  active,
  conflict,
  hint,
  interactive,
  onClick,
}: {
  row: number;
  col: number;
  n: number;
  active: boolean;
  conflict: boolean;
  hint: boolean;
  interactive: boolean;
  onClick: (row: number, col: number) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [x, , z] = toPosition(row, col, n);

  const tileColor = useMemo(() => {
    if (conflict) {
      return "#ad3b56";
    }

    if (active) {
      return "#f1bc56";
    }

    if (hint) {
      return "#2f7ca0";
    }

    if (hovered && interactive) {
      return "#4b78be";
    }

    return (row + col) % 2 === 0 ? "#22416d" : "#1b3158";
  }, [row, col, conflict, active, hint, hovered, interactive]);

  const emissive = conflict ? "#7a1a31" : active ? "#946717" : hint ? "#0f5d7a" : "#152744";

  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    if (interactive) {
      onClick(row, col);
    }
  };

  return (
    <mesh
      castShadow
      receiveShadow
      position={[x, 0, z]}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
      onPointerDown={handlePointerDown}
    >
      <boxGeometry args={[0.95, 0.16, 0.95]} />
      <meshStandardMaterial
        color={tileColor}
        metalness={0.18}
        roughness={0.56}
        emissive={emissive}
        emissiveIntensity={hovered ? 0.42 : 0.24}
      />
    </mesh>
  );
}

export function ZoneASandbox3D({
  n,
  mode,
  queens,
  activeCell,
  hintCell,
  conflictSquares,
  interactive,
  onCellClick,
}: ZoneASandbox3DProps) {
  const conflictLookup = useMemo(
    () => new Set(conflictSquares.map(([row, col]) => toKey(row, col))),
    [conflictSquares],
  );

  const activeKey = activeCell ? toKey(activeCell[0], activeCell[1]) : null;
  const hintKey = hintCell ? toKey(hintCell[0], hintCell[1]) : null;

  const boardCells = useMemo(
    () =>
      Array.from({ length: n }, (_, row) =>
        Array.from({ length: n }, (_, col) => ({ row, col })),
      ).flat(),
    [n],
  );

  return (
    <div className="relative h-[440px] overflow-hidden rounded-[20px] sm:h-[520px]">
      <div className="absolute left-4 top-4 z-20 flex flex-wrap items-center gap-2 text-xs sm:text-sm">
        <span className="tag">Zone A: 3D Sandbox</span>
        <span className="tag">{mode === "gameplay" ? "Place queens manually" : "AI playback mode"}</span>
      </div>

      <Canvas
        shadows
        dpr={[1, 1.8]}
        camera={{ position: [n * 0.9, n * 1.05, n * 0.82], fov: 46 }}
        className="h-full w-full"
      >
        <color attach="background" args={["#08142b"]} />
        <fog attach="fog" args={["#08142b", 7, 28]} />

        <hemisphereLight intensity={0.75} color="#d6ebff" groundColor="#102547" />
        <directionalLight
          castShadow
          intensity={1.12}
          color="#ffd79e"
          position={[5, 8, 4]}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />

        <mesh receiveShadow position={[0, -0.16, 0]}>
          <boxGeometry args={[n + 1.4, 0.2, n + 1.4]} />
          <meshStandardMaterial color="#132848" metalness={0.12} roughness={0.78} />
        </mesh>

        {boardCells.map(({ row, col }) => (
          <BoardTile
            key={toKey(row, col)}
            row={row}
            col={col}
            n={n}
            active={activeKey === toKey(row, col)}
            conflict={conflictLookup.has(toKey(row, col))}
            hint={hintKey === toKey(row, col)}
            interactive={interactive}
            onClick={onCellClick}
          />
        ))}

        {queens.map(([row, col]) => (
          <QueenPiece
            key={`queen-${toKey(row, col)}`}
            row={row}
            col={col}
            n={n}
            highlighted={activeKey === toKey(row, col) || conflictLookup.has(toKey(row, col))}
          />
        ))}

        <ContactShadows position={[0, -0.21, 0]} opacity={0.42} width={16} height={16} blur={2.2} />
        <Environment preset="sunset" />
        <OrbitControls
          makeDefault
          enablePan={false}
          minPolarAngle={0.72}
          maxPolarAngle={1.24}
          minDistance={n * 0.95}
          maxDistance={n * 1.8}
        />
      </Canvas>

      <div className="pointer-events-none absolute bottom-4 left-4 right-4 z-20 grid grid-cols-2 gap-2 rounded-2xl border border-[#9bc0ff33] bg-[#08142bcc] px-3 py-2 text-[11px] text-[#c8daf7] sm:grid-cols-5 sm:text-xs">
        <p>Emerald: queen placed</p>
        <p>Amber: current focus</p>
        <p>Rose: conflict path</p>
        <p>Teal: suggested move</p>
        <p>{interactive ? "Click to place/remove" : "Playback is read-only"}</p>
      </div>
    </div>
  );
}
