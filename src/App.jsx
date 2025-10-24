import React, { useEffect, useMemo, useState } from "react";

const TOWER_COUNT = 3;

const createInitialTowers = (count) => [
  Array.from({ length: count }, (_, idx) => count - idx),
  [],
  [],
];

const buildSolutionMoves = (diskCount) => {
  const moves = [];

  const solve = (n, from, to, aux) => {
    if (n <= 0) {
      return;
    }
    if (n === 1) {
      moves.push([from, to]);
      return;
    }
    solve(n - 1, from, aux, to);
    moves.push([from, to]);
    solve(n - 1, aux, to, from);
  };

  solve(diskCount, 0, 2, 1);
  return moves;
};

const diskWidth = (disk, totalDisks) => {
  const minWidth = 25;
  const maxWidth = 92;
  const spread = maxWidth - minWidth;
  const safeTotal = Math.max(totalDisks, 1);
  return `${minWidth + (disk / safeTotal) * spread}%`;
};

const INITIAL_DISKS = 3;
const MIN_SPEED = 0.25;
const MAX_SPEED = 8;
const DEFAULT_SPEED = 1.5;
const MAX_DISKS = 20;
const formatNumber = (value) => value.toLocaleString();
const pxToRem = (px) => `${(px / 16).toFixed(3)}rem`;

const App = () => {
  const [numDisks, setNumDisks] = useState(INITIAL_DISKS);
  const [towers, setTowers] = useState(() => createInitialTowers(INITIAL_DISKS));
  const [gameStarted, setGameStarted] = useState(false);
  const [selectedSource, setSelectedSource] = useState(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [pendingMoves, setPendingMoves] = useState([]);
  const [moveCount, setMoveCount] = useState(0);
  const [statusMessage, setStatusMessage] = useState("");
  const [autoSolving, setAutoSolving] = useState(false);
  const [movesPerSecond, setMovesPerSecond] = useState(DEFAULT_SPEED);
  const [simTimeSeconds, setSimTimeSeconds] = useState(
    () => ((Math.pow(2, INITIAL_DISKS) - 1) / DEFAULT_SPEED)
  );

  const diskGap = useMemo(() => (numDisks > 12 ? 4 : 8), [numDisks]);
  const diskHeight = useMemo(() => {
    if (numDisks <= 0) {
      return 26;
    }
    const approximate = Math.round(320 / numDisks);
    return Math.max(16, Math.min(28, approximate));
  }, [numDisks]);
  const pegHeight = useMemo(() => {
    if (numDisks <= 0) {
      return 220;
    }
    return Math.max(220, numDisks * (diskHeight + diskGap) + 60);
  }, [numDisks, diskHeight, diskGap]);
  const diskStackHeight = useMemo(() => {
    if (numDisks <= 0) {
      return 0;
    }
    const gaps = Math.max(0, numDisks - 1);
    return numDisks * diskHeight + gaps * diskGap;
  }, [numDisks, diskHeight, diskGap]);
  const towerContentHeight = useMemo(
    () => Math.max(pegHeight, diskStackHeight + 48),
    [pegHeight, diskStackHeight]
  );
  const towerMinHeight = useMemo(
    () => towerContentHeight + 120,
    [towerContentHeight]
  );
  const innerPadding = useMemo(() => {
    const base = 40; // px
    const extra = Math.max(0, towerMinHeight - 520);
    const adjusted = Math.max(28, base - extra * 0.12);
    return pxToRem(adjusted);
  }, [towerMinHeight]);
  const layoutVars = useMemo(
    () => ({
      "--peg-height": `${pegHeight}px`,
      "--disk-height": `${diskHeight}px`,
      "--disk-gap": `${diskGap}px`,
      "--tower-min-height": `${towerMinHeight}px`,
      "--app-padding": innerPadding,
    }),
    [pegHeight, diskHeight, diskGap, towerMinHeight, innerPadding]
  );
  const shellStyle = useMemo(() => {
    const baseTop = 40; // px
    const baseBottom = 48; // px
    const extra = Math.max(0, towerMinHeight - 520);
    const topPx = Math.max(20, baseTop - extra * 0.18);
    const bottomPx = Math.max(28, baseBottom - extra * 0.12);
    return {
      "--shell-pad-top": pxToRem(topPx),
      "--shell-pad-bottom": pxToRem(bottomPx),
    };
  }, [towerMinHeight]);

  const optimalMoveCount = useMemo(() => {
    if (numDisks <= 0) {
      return 0;
    }
    return Math.pow(2, numDisks) - 1;
  }, [numDisks]);

  useEffect(() => {
    if (!isSimulating || pendingMoves.length === 0) {
      return;
    }

    const delay = 1000 / movesPerSecond;

    const timer = setTimeout(() => {
      const [from, to] = pendingMoves[0];

      setTowers((prev) => {
        const next = prev.map((stack) => [...stack]);
        const disk = next[from].pop();
        next[to].push(disk);
        return next;
      });
      setPendingMoves((prev) => prev.slice(1));
      setMoveCount((prev) => prev + 1);
    }, delay);

    return () => clearTimeout(timer);
  }, [isSimulating, pendingMoves, movesPerSecond]);

  useEffect(() => {
    if (isSimulating && pendingMoves.length === 0 && moveCount > 0) {
      setIsSimulating(false);
      setAutoSolving(false);
      setGameStarted(false);
      setStatusMessage(`Simulation finished in ${formatNumber(moveCount)} moves.`);
    }
  }, [isSimulating, pendingMoves, moveCount]);

  useEffect(() => {
    if (!gameStarted || isSimulating || autoSolving) {
      return;
    }

    if (towers[TOWER_COUNT - 1].length === numDisks && numDisks > 0) {
      setStatusMessage(`Nicely done! You solved it in ${formatNumber(moveCount)} moves.`);
      setGameStarted(false);
    }
  }, [gameStarted, isSimulating, autoSolving, towers, numDisks, moveCount]);

  const resetState = (diskCount) => {
    setTowers(createInitialTowers(diskCount));
    setSelectedSource(null);
    setMoveCount(0);
    setPendingMoves([]);
    setAutoSolving(false);
  };

  const launchSimulation = (diskCount) => {
    const moves = buildSolutionMoves(diskCount);
    setPendingMoves(moves);
    setIsSimulating(true);
    setAutoSolving(true);
    setStatusMessage(
      `Simulating optimal solution (${formatNumber(
        moves.length
      )} moves @ ${movesPerSecond.toFixed(2)} moves/sec)...`
    );
  };

  const handleStartGame = () => {
    if (numDisks <= 0) {
      setStatusMessage("Please choose at least one ring.");
      return;
    }

    resetState(numDisks);
    setGameStarted(true);
    setIsSimulating(false);
    setAutoSolving(false);
    setStatusMessage("Game ready. Make your moves!");
  };

  const handleSolveClick = () => {
    if (numDisks <= 0) {
      setStatusMessage("Please choose at least one ring.");
      return;
    }

    resetState(numDisks);
    setGameStarted(true);
    launchSimulation(numDisks);
  };

  const handleReset = () => {
    resetState(numDisks);
    setGameStarted(false);
    setIsSimulating(false);
    setStatusMessage("Game reset.");
  };

  const handleTowerClick = (towerIndex) => {
    if (!gameStarted || isSimulating) {
      return;
    }

    if (selectedSource === null) {
      if (towers[towerIndex].length === 0) {
        setStatusMessage("Pick a tower that has rings to move.");
        return;
      }
      setSelectedSource(towerIndex);
      setStatusMessage(`Moving from tower ${towerIndex + 1}. Choose a target.`);
      return;
    }

    if (selectedSource === towerIndex) {
      setSelectedSource(null);
      setStatusMessage("Move cancelled.");
      return;
    }

    const sourceTower = towers[selectedSource];
    const targetTower = towers[towerIndex];
    const movingDisk = sourceTower[sourceTower.length - 1];
    const targetTop = targetTower[targetTower.length - 1] ?? Infinity;

    if (movingDisk > targetTop) {
      setSelectedSource(null);
      setStatusMessage("Invalid move: cannot place a larger ring on a smaller one.");
      return;
    }

    setTowers((prev) => {
      const next = prev.map((stack) => [...stack]);
      const disk = next[selectedSource].pop();
      next[towerIndex].push(disk);
      return next;
    });
    setSelectedSource(null);
    setMoveCount((prev) => prev + 1);
    setStatusMessage("");
  };

  const handleInputChange = (event) => {
    if (gameStarted) {
      return;
    }

    const parsed = Number(event.target.value);
    if (Number.isNaN(parsed)) {
      setNumDisks(0);
      return;
    }

    const clamped = Math.max(1, Math.min(MAX_DISKS, parsed));
    setNumDisks(clamped);
    resetState(clamped);
    const totalSeconds = clamped > 0 ? (Math.pow(2, clamped) - 1) / movesPerSecond : 0;
    setSimTimeSeconds(totalSeconds);
    setStatusMessage("");
  };

  const isActionDisabled = isSimulating;

  const handleSpeedChange = (event) => {
    const parsed = Number(event.target.value);
    if (Number.isNaN(parsed)) {
      setMovesPerSecond(DEFAULT_SPEED);
      setSimTimeSeconds(optimalMoveCount / DEFAULT_SPEED);
      return;
    }

    const clamped = Math.max(MIN_SPEED, Math.min(MAX_SPEED, parsed));
    setMovesPerSecond(clamped);

    if (!gameStarted) {
      setSimTimeSeconds(optimalMoveCount / clamped);
    }

    if (isSimulating) {
      const remainingMoves = pendingMoves.length + moveCount;
      setStatusMessage(
        `Simulating optimal solution (${formatNumber(
          remainingMoves
        )} moves @ ${clamped.toFixed(2)} moves/sec)...`
      );
    }
  };

  const formattedDuration = useMemo(() => {
    if (simTimeSeconds <= 0 || !Number.isFinite(simTimeSeconds)) {
      return "—";
    }
    if (simTimeSeconds < 60) {
      return `${simTimeSeconds.toFixed(1)}s`;
    }
    const minutes = Math.floor(simTimeSeconds / 60);
    const seconds = Math.floor(simTimeSeconds % 60);
    const remainder = simTimeSeconds - Math.floor(simTimeSeconds);
    const fractional = remainder >= 0.1 ? `.${Math.floor(remainder * 10)}` : "";
    return `${minutes}m ${seconds}${fractional}s`;
  }, [simTimeSeconds]);

  return (
    <div className="app-shell" style={shellStyle}>
      <div className="app" style={layoutVars}>
        <h1>Tower of Hanoi</h1>

        <div className="control-panel">
          <label className="control">
            <span>Rings</span>
            <input
              type="number"
              min="1"
              max={MAX_DISKS}
              value={numDisks}
              onChange={handleInputChange}
              disabled={isSimulating || gameStarted}
            />
          </label>
          <label className="control">
            <span>Speed (moves/sec)</span>
            <input
              type="number"
              min={MIN_SPEED}
              max={MAX_SPEED}
              step="0.25"
              value={movesPerSecond}
              onChange={handleSpeedChange}
            />
          </label>

          <button onClick={handleStartGame} disabled={isActionDisabled}>
            Start Game
          </button>
          <button onClick={handleSolveClick} disabled={isActionDisabled}>
            Solve Optimally
          </button>
          <button onClick={handleReset}>
            Reset
          </button>
        </div>

        <div className="stats">
          <span>Moves: {formatNumber(moveCount)}</span>
          <span>Optimal: {formatNumber(optimalMoveCount)}</span>
          <span>Time @ speed: {formattedDuration}</span>
        </div>

        <div className="status" aria-live="polite">
          {statusMessage || " "}
        </div>

        <div className="board">
          {towers.map((tower, index) => {
            const isSelected = selectedSource === index;
            const label = `Tower ${index + 1}`;
            return (
              <button
                key={label}
                className={`tower ${isSelected ? "selected" : ""}`}
                onClick={() => handleTowerClick(index)}
                disabled={!gameStarted || isSimulating}
                aria-label={label}
              >
                <div className="tower-label">{label}</div>
                <div className="peg" />
                <div className="disk-stack">
                  {tower
                    .slice()
                    .reverse()
                    .map((disk, diskIdx) => (
                      <div
                        key={`${disk}-${diskIdx}`}
                        className="disk"
                        style={{ width: diskWidth(disk, numDisks) }}
                      >
                        {disk}
                      </div>
                    ))}
                </div>
                <div className="base" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default App;
