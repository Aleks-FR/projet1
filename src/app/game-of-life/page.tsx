"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const CELL_SIZE = 12;
const COLS = 80;
const ROWS = 50;

function createEmptyGrid() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function createRandomGrid() {
  return Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => (Math.random() > 0.7 ? 1 : 0))
  );
}

function nextGeneration(grid: number[][]) {
  return grid.map((row, r) =>
    row.map((cell, c) => {
      const neighbors = [
        [-1, -1], [-1, 0], [-1, 1],
        [0, -1],           [0, 1],
        [1, -1],  [1, 0],  [1, 1],
      ].reduce((acc, [dr, dc]) => {
        const nr = (r + dr + ROWS) % ROWS;
        const nc = (c + dc + COLS) % COLS;
        return acc + grid[nr][nc];
      }, 0);

      if (cell === 1) return neighbors === 2 || neighbors === 3 ? 1 : 0;
      return neighbors === 3 ? 1 : 0;
    })
  );
}

export default function GameOfLife() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gridRef = useRef<number[][]>(createEmptyGrid());
  const runningRef = useRef(false);
  const animFrameRef = useRef<number>(0);
  const lastTimeRef = useRef(0);
  const [running, setRunning] = useState(false);
  const [generation, setGeneration] = useState(0);
  const [speed, setSpeed] = useState(150);
  const speedRef = useRef(150);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    gridRef.current.forEach((row, r) => {
      row.forEach((cell, c) => {
        if (cell) {
          ctx.fillStyle = "#22d3ee";
          ctx.shadowColor = "#22d3ee";
          ctx.shadowBlur = 4;
          ctx.fillRect(c * CELL_SIZE + 1, r * CELL_SIZE + 1, CELL_SIZE - 2, CELL_SIZE - 2);
          ctx.shadowBlur = 0;
        }
      });
    });

    // grille
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 0.5;
    for (let r = 0; r <= ROWS; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * CELL_SIZE);
      ctx.lineTo(COLS * CELL_SIZE, r * CELL_SIZE);
      ctx.stroke();
    }
    for (let c = 0; c <= COLS; c++) {
      ctx.beginPath();
      ctx.moveTo(c * CELL_SIZE, 0);
      ctx.lineTo(c * CELL_SIZE, ROWS * CELL_SIZE);
      ctx.stroke();
    }
  }, []);

  const loop = useCallback((time: number) => {
    if (!runningRef.current) return;
    if (time - lastTimeRef.current > speedRef.current) {
      gridRef.current = nextGeneration(gridRef.current);
      setGeneration((g) => g + 1);
      draw();
      lastTimeRef.current = time;
    }
    animFrameRef.current = requestAnimationFrame(loop);
  }, [draw]);

  const startStop = useCallback(() => {
    if (runningRef.current) {
      runningRef.current = false;
      setRunning(false);
      cancelAnimationFrame(animFrameRef.current);
    } else {
      runningRef.current = true;
      setRunning(true);
      animFrameRef.current = requestAnimationFrame(loop);
    }
  }, [loop]);

  const clear = useCallback(() => {
    runningRef.current = false;
    setRunning(false);
    cancelAnimationFrame(animFrameRef.current);
    gridRef.current = createEmptyGrid();
    setGeneration(0);
    draw();
  }, [draw]);

  const randomize = useCallback(() => {
    gridRef.current = createRandomGrid();
    setGeneration(0);
    draw();
  }, [draw]);

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const c = Math.floor(x / CELL_SIZE);
    const r = Math.floor(y / CELL_SIZE);
    if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
      gridRef.current[r][c] = gridRef.current[r][c] ? 0 : 1;
      draw();
    }
  }, [draw]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-6 p-6">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-cyan-400 mb-1">Jeu de la Vie</h1>
        <p className="text-slate-400 text-sm">Conway&apos;s Game of Life — Cliquez sur les cellules pour les activer</p>
      </div>

      <div className="flex gap-6 items-center text-slate-300 text-sm">
        <span>Génération : <span className="text-cyan-400 font-bold">{generation}</span></span>
        <div className="flex items-center gap-2">
          <span>Vitesse :</span>
          <input
            type="range"
            min={50}
            max={1000}
            step={50}
            value={1050 - speed}
            onChange={(e) => {
              const v = 1050 - Number(e.target.value);
              setSpeed(v);
              speedRef.current = v;
            }}
            className="w-28 accent-cyan-400"
          />
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={COLS * CELL_SIZE}
        height={ROWS * CELL_SIZE}
        onClick={handleCanvasClick}
        className="rounded-lg border border-slate-700 cursor-crosshair"
        style={{ imageRendering: "pixelated" }}
      />

      <div className="flex gap-3">
        <button
          onClick={startStop}
          className={`px-6 py-2 rounded-full font-semibold transition-all ${
            running
              ? "bg-red-500 hover:bg-red-400 text-white"
              : "bg-cyan-500 hover:bg-cyan-400 text-slate-950"
          }`}
        >
          {running ? "Pause" : "Démarrer"}
        </button>
        <button
          onClick={randomize}
          className="px-6 py-2 rounded-full font-semibold bg-slate-700 hover:bg-slate-600 text-white transition-all"
        >
          Aléatoire
        </button>
        <button
          onClick={clear}
          className="px-6 py-2 rounded-full font-semibold bg-slate-700 hover:bg-slate-600 text-white transition-all"
        >
          Effacer
        </button>
      </div>

      <div className="text-slate-600 text-xs text-center">
        <p>Vivant + 2 ou 3 voisins → survie &nbsp;|&nbsp; Mort + 3 voisins → naissance &nbsp;|&nbsp; Sinon → mort</p>
      </div>
    </div>
  );
}
