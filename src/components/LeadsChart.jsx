"use client";

import { useState } from "react";

export default function LeadsChart({ data = [], loading = false }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (loading) {
    return <div className="gadaa-skeleton h-[240px] w-full rounded-xl" />;
  }

  if (!data || data.length === 0) {
    return (
      <div className="flex h-[240px] items-center justify-center rounded-xl border border-dashed border-line text-[13px] text-ink-secondary">
        No lead data available for the selected range.
      </div>
    );
  }

  const width = 760;
  const height = 240;
  const padLeft = 36;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 34;

  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const maxRaw = Math.max(
    1,
    ...data.map((d) => Math.max(d.total || 0, d.closed || 0))
  );
  const yMax = Math.max(4, Math.ceil(maxRaw / 2) * 2);
  const yTicks = [0, Math.round(yMax / 2), yMax];

  const xFor = (i) =>
    data.length === 1
      ? padLeft + innerW / 2
      : padLeft + (i / (data.length - 1)) * innerW;

  const yFor = (val) => padTop + innerH - (val / yMax) * innerH;

  const buildPath = (key) =>
    data
      .map((d, i) => `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(1)} ${yFor(d[key] || 0).toFixed(1)}`)
      .join(" ");

  const allPath = buildPath("total");
  const closedPath = buildPath("closed");
  const areaPath =
    data.length > 0
      ? `${allPath} L ${xFor(data.length - 1).toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${xFor(0).toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
      : "";

  const labelStep = data.length <= 10 ? 1 : data.length <= 31 ? 5 : 14;
  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="relative w-full">
      <div className="mb-3 flex flex-wrap items-center gap-4 text-[12px] text-ink-secondary">
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#1769F5]" />
          All Leads
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" />
          Closed Leads
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[240px] w-full overflow-visible"
        role="img"
        aria-label="Leads created over time chart"
        onMouseLeave={() => setHoveredIdx(null)}
      >
        <defs>
          <linearGradient id="gadaaLeadArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1769F5" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#1769F5" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines */}
        {yTicks.map((tick) => {
          const y = yFor(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="var(--border-color)"
                strokeDasharray={tick === 0 ? "none" : "4 4"}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="var(--text-muted)"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Area under all leads */}
        {areaPath && <path d={areaPath} fill="url(#gadaaLeadArea)" />}

        {/* Lines */}
        <path
          d={allPath}
          fill="none"
          stroke="#1769F5"
          strokeWidth="2.4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          d={closedPath}
          fill="none"
          stroke="#16A34A"
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Hover guide */}
        {hoveredIdx !== null && (
          <line
            x1={xFor(hoveredIdx)}
            y1={padTop}
            x2={xFor(hoveredIdx)}
            y2={padTop + innerH}
            stroke="#94A3B8"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        )}

        {/* Dots & hit targets */}
        {data.map((d, i) => {
          const x = xFor(i);
          const isHovered = hoveredIdx === i;
          const showLabel = i % labelStep === 0 || i === data.length - 1;
          const sliceWidth = data.length > 1 ? innerW / (data.length - 1) : innerW;

          return (
            <g key={d.date}>
              {showLabel && (
                <text
                  x={x}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize="11"
                  fill="var(--text-muted)"
                >
                  {d.label}
                </text>
              )}

              {(data.length <= 14 || isHovered) && (
                <>
                  <circle
                    cx={x}
                    cy={yFor(d.total || 0)}
                    r={isHovered ? 5 : 3.2}
                    fill="#1769F5"
                    stroke="var(--bg-card)"
                    strokeWidth="2"
                  />
                  <circle
                    cx={x}
                    cy={yFor(d.closed || 0)}
                    r={isHovered ? 4.5 : 3}
                    fill="#16A34A"
                    stroke="var(--bg-card)"
                    strokeWidth="2"
                  />
                </>
              )}

              <rect
                x={x - sliceWidth / 2}
                y={padTop}
                width={sliceWidth}
                height={innerH}
                fill="transparent"
                onMouseEnter={() => setHoveredIdx(i)}
              />
            </g>
          );
        })}
      </svg>

      {activePoint && (
        <div
          className="pointer-events-none absolute top-7 z-10 rounded-lg border border-line bg-card px-3 py-2 text-[12px] shadow-md"
          style={{
            left: `min(calc(100% - 140px), max(8px, ${(hoveredIdx / Math.max(1, data.length - 1)) * 88}%))`,
          }}
        >
          <div className="font-semibold text-ink">{activePoint.label}</div>
          <div className="mt-1 flex items-center justify-between gap-4 text-ink-secondary">
            <span>All leads</span>
            <span className="font-semibold text-[#1769F5]">{activePoint.total}</span>
          </div>
          <div className="flex items-center justify-between gap-4 text-ink-secondary">
            <span>Closed</span>
            <span className="font-semibold text-[#16A34A]">{activePoint.closed}</span>
          </div>
        </div>
      )}
    </div>
  );
}
