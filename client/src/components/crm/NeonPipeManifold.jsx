import React, { useId, useMemo } from "react";

export const PIPELINE_CANVAS_GEOMETRY = {
  stageCount: 8,
  columnWidth: 224,
  columnGap: 10,
  boardPadding: 14,
  boardBorder: 1,
  boardInnerOffset: 15, // boardBorder + boardPadding
  boardWidth: 1892, // 2 * 15 + 8 * 224 + 7 * 10
  manifoldHeight: 124,
  hubPortSpacing: 16,
};

const PALETTES = {
  red: {
    aura: "#FF1744",
    conduit: "rgba(32, 10, 16, 0.88)",
    casing: "rgba(15, 23, 42, 0.17)",
    baseLiquid: "#FF1744",
    stream: "#FF2A54",
    spark: "#FFC2CF",
    nozzleRing: "rgba(220, 38, 38, 0.35)",
    nozzleCore: "#FF2A54",
  },
  green: {
    aura: "#00E676",
    conduit: "rgba(8, 28, 18, 0.88)",
    casing: "rgba(15, 23, 42, 0.17)",
    baseLiquid: "#00E676",
    stream: "#00FF7B",
    spark: "#D4FFE9",
    nozzleRing: "rgba(16, 185, 129, 0.38)",
    nozzleCore: "#00E676",
  },
};

export function getColumnCenterX(index) {
  const { boardInnerOffset, columnWidth, columnGap } = PIPELINE_CANVAS_GEOMETRY;
  return boardInnerOffset + index * (columnWidth + columnGap) + columnWidth / 2;
}

export function getHubPortX(index) {
  const { boardWidth, stageCount, hubPortSpacing } = PIPELINE_CANVAS_GEOMETRY;
  const center = boardWidth / 2;
  const offsetIndex = index - (stageCount - 1) / 2;
  return center + offsetIndex * hubPortSpacing;
}

function buildPipeGeometry(index, direction) {
  const H = PIPELINE_CANVAS_GEOMETRY.manifoldHeight;
  const colX = getColumnCenterX(index);
  const hubX = getHubPortX(index);
  const dx = colX - hubX;
  const ratio = Math.min(1, Math.abs(dx) / 850);

  // Lower-to-hub sweeps upward from top of lower column (y = H - 2) into bottom hub port (y = 2)
  const cp1YLower = 58 - ratio * 36;
  const cp2X = hubX + dx * (0.12 + ratio * 0.24);
  const cp2YLower = 44 - ratio * 32;

  if (direction === "lower-to-hub") {
    return {
      d: `M ${colX} ${H} C ${colX} ${cp1YLower.toFixed(1)}, ${cp2X.toFixed(1)} ${cp2YLower.toFixed(1)}, ${hubX} 0`,
      startX: colX,
      startY: H,
      endX: hubX,
      endY: 0,
    };
  }

  // Hub-to-upper is the vertical mirror: starts at top hub port (y = H) and flows UP into upper column (y = 0)
  const cp1YUpper = H - cp2YLower;
  const cp2YUpper = H - cp1YLower;
  return {
    d: `M ${hubX} ${H} C ${cp2X.toFixed(1)} ${cp1YUpper.toFixed(1)}, ${colX} ${cp2YUpper.toFixed(1)}, ${colX} 0`,
    startX: hubX,
    startY: H,
    endX: colX,
    endY: 0,
  };
}

/**
 * Renders 8 curved glass conduits carrying animated neon liquid between the 8 stage columns
 * and the centered "All grades" hub.
 */
export default function NeonPipeManifold({
  variant = "red",
  direction = "lower-to-hub",
  stageCounts = [],
  className = "",
}) {
  const uid = useId().replace(/:/g, "");
  const palette = PALETTES[variant] || PALETTES.red;
  const { boardWidth, manifoldHeight, stageCount } = PIPELINE_CANVAS_GEOMETRY;

  const auraFilterId = `pipe-aura-${variant}-${uid}`;
  const streamFilterId = `pipe-stream-${variant}-${uid}`;

  const pipes = useMemo(() => {
    return Array.from({ length: stageCount }, (_, i) => ({
      index: i,
      ...buildPipeGeometry(i, direction),
      delay: `-${(i * 0.19).toFixed(2)}s`,
      sparkDelay: `-${(i * 0.27).toFixed(2)}s`,
    }));
  }, [direction, stageCount]);

  return (
    <div
      className={`relative pointer-events-none select-none shrink-0 ${className}`}
      style={{ width: boardWidth, height: manifoldHeight }}
      aria-hidden="true"
    >
      <svg
        width={boardWidth}
        height={manifoldHeight}
        viewBox={`0 0 ${boardWidth} ${manifoldHeight}`}
        fill="none"
        className="block overflow-visible"
      >
        <defs>
          <filter
            id={auraFilterId}
            filterUnits="userSpaceOnUse"
            x={-24}
            y={-24}
            width={boardWidth + 48}
            height={manifoldHeight + 48}
          >
            <feGaussianBlur stdDeviation="4.5" />
          </filter>
          <filter
            id={streamFilterId}
            filterUnits="userSpaceOnUse"
            x={-24}
            y={-24}
            width={boardWidth + 48}
            height={manifoldHeight + 48}
          >
            <feGaussianBlur stdDeviation="1.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Layer 1: Ambient neon halo around each glass pipe */}
        <g filter={`url(#${auraFilterId})`}>
          {pipes.map((pipe) => {
            const count = stageCounts[pipe.index] ?? 1;
            const active = count > 0;
            return (
              <path
                key={`aura-${pipe.index}`}
                d={pipe.d}
                stroke={palette.aura}
                strokeWidth={active ? 10.5 : 7}
                strokeOpacity={active ? 0.36 : 0.14}
                strokeLinecap="round"
              />
            );
          })}
        </g>

        {/* Layer 2: Translucent glass outer pipe wall + dark inner fluid conduit */}
        <g>
          {pipes.map((pipe) => (
            <React.Fragment key={`tube-${pipe.index}`}>
              <path
                d={pipe.d}
                stroke={palette.casing}
                strokeWidth={8.5}
                strokeLinecap="round"
              />
              <path
                d={pipe.d}
                stroke={palette.conduit}
                strokeWidth={5.6}
                strokeLinecap="round"
              />
            </React.Fragment>
          ))}
        </g>

        {/* Layer 3: Base filled neon liquid + animated upward waves + specular liquid bubbles */}
        <g>
          {pipes.map((pipe) => {
            const count = stageCounts[pipe.index] ?? 1;
            const active = count > 0;
            return (
              <React.Fragment key={`liquid-${pipe.index}`}>
                <path
                  d={pipe.d}
                  stroke={palette.baseLiquid}
                  strokeWidth={3.8}
                  strokeOpacity={active ? 0.44 : 0.22}
                  strokeLinecap="round"
                />
                <path
                  d={pipe.d}
                  stroke={palette.stream}
                  strokeWidth={3.3}
                  strokeOpacity={active ? 1 : 0.48}
                  strokeLinecap="round"
                  filter={`url(#${streamFilterId})`}
                  className="neon-pipe-stream"
                  style={{ animationDelay: pipe.delay }}
                />
                <path
                  d={pipe.d}
                  stroke={palette.spark}
                  strokeWidth={1.45}
                  strokeOpacity={active ? 0.92 : 0.38}
                  strokeLinecap="round"
                  className="neon-pipe-spark"
                  style={{ animationDelay: pipe.sparkDelay }}
                />
                {/* Crisp subtle glass reflection highlight */}
                <path
                  d={pipe.d}
                  stroke="rgba(255, 255, 255, 0.34)"
                  strokeWidth={0.7}
                  strokeLinecap="round"
                />
              </React.Fragment>
            );
          })}
        </g>

        {/* Layer 4: Coupling port nozzles at column and hub junctions */}
        <g>
          {pipes.map((pipe) => {
            const count = stageCounts[pipe.index] ?? 1;
            const active = count > 0;
            const colPt =
              direction === "lower-to-hub"
                ? { x: pipe.startX, y: pipe.startY }
                : { x: pipe.endX, y: pipe.endY };
            const hubPt =
              direction === "lower-to-hub"
                ? { x: pipe.endX, y: pipe.endY }
                : { x: pipe.startX, y: pipe.startY };

            return (
              <React.Fragment key={`ports-${pipe.index}`}>
                {/* Stage column coupling port */}
                <circle
                  cx={colPt.x}
                  cy={colPt.y}
                  r={5}
                  fill="#FFFFFF"
                  stroke={palette.nozzleRing}
                  strokeWidth={1.5}
                />
                <circle
                  cx={colPt.x}
                  cy={colPt.y}
                  r={2.5}
                  fill={palette.nozzleCore}
                  fillOpacity={active ? 1 : 0.45}
                />

                {/* Hub coupling port */}
                <circle
                  cx={hubPt.x}
                  cy={hubPt.y}
                  r={3.5}
                  fill="#FFFFFF"
                  stroke={palette.nozzleRing}
                  strokeWidth={1.25}
                />
                <circle
                  cx={hubPt.x}
                  cy={hubPt.y}
                  r={1.75}
                  fill={palette.nozzleCore}
                  fillOpacity={active ? 1 : 0.45}
                />
              </React.Fragment>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
