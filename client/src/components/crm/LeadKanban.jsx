import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { DragDropContext } from "@hello-pangea/dnd";
import { STAGES } from "@/lib/crmConstants";
import { getLeadGradeSnapshot } from "@/lib/leadScoring";
import NeonPipeManifold, { PIPELINE_CANVAS_GEOMETRY } from "./NeonPipeManifold";
import GradeFilterHub from "./GradeFilterHub";
import KanbanBoardFrame from "./KanbanBoardFrame";

const MIN_ZOOM = 40;
const MAX_ZOOM = 150;
const ZOOM_STEP = 10;
const WORKSPACE_PAD_X = 360;
const WORKSPACE_PAD_Y = 260;
const INITIAL_TOP_GAP = 28;

const INTERACTIVE_OUTSIDE_SELECTOR =
  'button, a, [role="button"], [role="checkbox"], [role="switch"], [role="tab"], [role="menuitem"], [role="combobox"], [role="radio"]';

function isEditableElement(el) {
  if (!el || !(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (el.isContentEditable) return true;
  return Boolean(el.closest('[contenteditable="true"], [contenteditable=""]'));
}

function shouldIgnoreSpacePan(canvasRoot) {
  if (document.querySelector('[role="dialog"], [role="listbox"], [role="menu"]')) {
    return true;
  }

  const active = document.activeElement;
  if (isEditableElement(active)) return true;

  if (
    active instanceof HTMLElement &&
    active !== document.body &&
    (!canvasRoot || !canvasRoot.contains(active)) &&
    active.closest(INTERACTIVE_OUTSIDE_SELECTOR)
  ) {
    return true;
  }

  return false;
}

export default function LeadKanban({
  leads = [],
  allLeads,
  filteredLeads,
  gradeFilter = "all",
  onGradeFilterChange,
  onSelect,
  selected,
  onStageChange,
}) {
  const sourceLeads = allLeads ?? leads;
  const upperLeads = filteredLeads ?? leads;
  const isFiltered = gradeFilter !== "all";

  const [zoomPct, setZoomPct] = useState(100);
  const [spacePressed, setSpacePressed] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const zoomScale = zoomPct / 100;

  const canvasRootRef = useRef(null);
  const viewportRef = useRef(null);
  const scaledWrapperRef = useRef(null);
  const stageRef = useRef(null);
  const zoomPctRef = useRef(zoomPct);
  const pendingAnchorRef = useRef(null);
  const pendingResetRef = useRef(false);
  const hasCenteredRef = useRef(false);
  const prevFilteredRef = useRef(isFiltered);
  const spaceHeldRef = useRef(false);
  const panSessionRef = useRef(null);

  const [stageSize, setStageSize] = useState({
    width: PIPELINE_CANVAS_GEOMETRY.boardWidth,
    height: 700,
  });

  useEffect(() => {
    zoomPctRef.current = zoomPct;
  }, [zoomPct]);

  const recenterCanvas = useCallback(() => {
    const viewport = viewportRef.current;
    const wrapper = scaledWrapperRef.current;
    if (!viewport || !wrapper) return;

    const targetLeft = Math.max(
      0,
      Math.round(wrapper.offsetLeft + wrapper.offsetWidth / 2 - viewport.clientWidth / 2)
    );
    const targetTop = Math.max(0, Math.round(wrapper.offsetTop - INITIAL_TOP_GAP));
    viewport.scrollLeft = targetLeft;
    viewport.scrollTop = targetTop;
  }, []);

  // Measure unscaled logical stage dimensions so the scaled wrapper keeps scrollbars exact
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateSize = () => {
      const nextWidth = el.offsetWidth || PIPELINE_CANVAS_GEOMETRY.boardWidth;
      const nextHeight = el.offsetHeight || 700;
      setStageSize((prev) =>
        prev.width === nextWidth && prev.height === nextHeight
          ? prev
          : { width: nextWidth, height: nextHeight }
      );
    };

    updateSize();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateSize);
      observer.observe(el);
      return () => observer.disconnect();
    }
  }, [isFiltered]);

  // Frame the canvas cleanly on initial mount (hub centered horizontally, top gap vertically)
  useLayoutEffect(() => {
    if (hasCenteredRef.current) return;
    if (!viewportRef.current || !scaledWrapperRef.current) return;
    recenterCanvas();
    hasCenteredRef.current = true;
  }, [stageSize.width, recenterCanvas]);

  // Keep viewport center anchored across zoom steps, or recenter on Ctrl + 0 reset
  useLayoutEffect(() => {
    if (pendingResetRef.current) {
      pendingResetRef.current = false;
      pendingAnchorRef.current = null;
      recenterCanvas();
      return;
    }

    const anchor = pendingAnchorRef.current;
    const viewport = viewportRef.current;
    const wrapper = scaledWrapperRef.current;
    if (!anchor || !viewport || !wrapper) return;

    const nextScale = zoomPct / 100;
    viewport.scrollLeft = Math.max(
      0,
      Math.round(anchor.cx * nextScale + wrapper.offsetLeft - viewport.clientWidth / 2)
    );
    viewport.scrollTop = Math.max(
      0,
      Math.round(anchor.cy * nextScale + wrapper.offsetTop - viewport.clientHeight / 2)
    );
    pendingAnchorRef.current = null;
  }, [zoomPct, recenterCanvas]);

  // Smoothly scroll toward the newly revealed upper filtered board when activating a grade filter
  useEffect(() => {
    const viewport = viewportRef.current;
    const wrapper = scaledWrapperRef.current;
    if (isFiltered && !prevFilteredRef.current && viewport && wrapper) {
      const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
      viewport.scrollTo({
        top: Math.max(0, Math.round(wrapper.offsetTop - INITIAL_TOP_GAP)),
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    }
    prevFilteredRef.current = isFiltered;
  }, [isFiltered]);

  // Canvas-only keyboard zoom: Ctrl/Cmd + (+/=), Ctrl/Cmd + (-/_), Ctrl/Cmd + 0 (reset & recenter)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      if (document.querySelector('[role="dialog"]')) return;

      const isZoomIn =
        e.key === "+" || e.key === "=" || e.code === "Equal" || e.code === "NumpadAdd";
      const isZoomOut =
        e.key === "-" || e.key === "_" || e.code === "Minus" || e.code === "NumpadSubtract";
      const isReset =
        e.key === "0" || e.code === "Digit0" || e.code === "Numpad0";

      if (!isZoomIn && !isZoomOut && !isReset) return;

      e.preventDefault();
      e.stopPropagation();

      if (isReset) {
        if (zoomPctRef.current === 100) {
          recenterCanvas();
        } else {
          pendingResetRef.current = true;
          setZoomPct(100);
        }
        return;
      }

      const viewport = viewportRef.current;
      const wrapper = scaledWrapperRef.current;
      if (viewport && wrapper) {
        const oldScale = zoomPctRef.current / 100;
        pendingAnchorRef.current = {
          cx: (viewport.scrollLeft + viewport.clientWidth / 2 - wrapper.offsetLeft) / oldScale,
          cy: (viewport.scrollTop + viewport.clientHeight / 2 - wrapper.offsetTop) / oldScale,
        };
      }

      setZoomPct((prev) => {
        if (isZoomIn) return Math.min(MAX_ZOOM, prev + ZOOM_STEP);
        return Math.max(MIN_ZOOM, prev - ZOOM_STEP);
      });
    };

    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [recenterCanvas]);

  // Hold Space to activate free 2D click-and-drag pan mode on the pipeline canvas
  useEffect(() => {
    const releaseSpace = () => {
      if (!spaceHeldRef.current) return;
      spaceHeldRef.current = false;
      setSpacePressed(false);
    };

    const onKeyDown = (e) => {
      if (e.code !== "Space" && e.key !== " ") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (shouldIgnoreSpacePan(canvasRootRef.current)) return;

      e.preventDefault();
      if (!spaceHeldRef.current) {
        spaceHeldRef.current = true;
        setSpacePressed(true);
      }
    };

    const onKeyUp = (e) => {
      if (e.code !== "Space" && e.key !== " ") return;
      releaseSpace();
    };

    const onVisibilityChange = () => {
      if (document.hidden) releaseSpace();
    };

    window.addEventListener("keydown", onKeyDown, { capture: true });
    window.addEventListener("keyup", onKeyUp, { capture: true });
    window.addEventListener("blur", releaseSpace);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.removeEventListener("keydown", onKeyDown, { capture: true });
      window.removeEventListener("keyup", onKeyUp, { capture: true });
      window.removeEventListener("blur", releaseSpace);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  const handlePanPointerDown = (e) => {
    if (e.button !== 0) return;
    const viewport = viewportRef.current;
    if (!viewport) return;

    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    panSessionRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startScrollLeft: viewport.scrollLeft,
      startScrollTop: viewport.scrollTop,
    };
    setIsPanning(true);
  };

  const handlePanPointerMove = (e) => {
    const session = panSessionRef.current;
    const viewport = viewportRef.current;
    if (!session || !viewport) return;
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;

    const dx = e.clientX - session.startX;
    const dy = e.clientY - session.startY;
    viewport.scrollLeft = session.startScrollLeft - dx;
    viewport.scrollTop = session.startScrollTop - dy;
  };

  const handlePanPointerEnd = (e) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handlePanLostCapture = () => {
    panSessionRef.current = null;
    setIsPanning(false);
  };

  const gradeCounts = useMemo(() => {
    const counts = { hot: 0, warm: 0, cold: 0 };
    sourceLeads.forEach((lead) => {
      const g = getLeadGradeSnapshot(lead).grade;
      if (counts[g] !== undefined) counts[g] += 1;
    });
    return counts;
  }, [sourceLeads]);

  const lowerStageCounts = useMemo(
    () => STAGES.map((stage) => sourceLeads.filter((l) => l.stage === stage.key).length),
    [sourceLeads]
  );

  const upperStageCounts = useMemo(
    () => STAGES.map((stage) => upperLeads.filter((l) => l.stage === stage.key).length),
    [upperLeads]
  );

  const onDragEnd = (result) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    const sourceStage = source.droppableId.includes(":")
      ? source.droppableId.slice(source.droppableId.indexOf(":") + 1)
      : source.droppableId;
    const destStage = destination.droppableId.includes(":")
      ? destination.droppableId.slice(destination.droppableId.indexOf(":") + 1)
      : destination.droppableId;
    if (!destStage || destStage === sourceStage) return;

    const leadId = draggableId.includes(":")
      ? draggableId.slice(draggableId.indexOf(":") + 1)
      : draggableId;
    onStageChange(leadId, destStage);
  };

  const showPanShield = spacePressed || isPanning;

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div
        ref={canvasRootRef}
        className="relative flex-1 min-w-0 min-h-0 rounded-xl border border-black/[0.1] bg-[#F6F7F9] overflow-hidden"
      >
        {/* Scrollable 2D Canvas Viewport */}
        <div ref={viewportRef} className="w-full h-full overflow-auto pipeline-canvas-scroll">
          {/* Movable dot-grid workspace with generous padding on all sides for free 2D panning */}
          <div
            className="relative w-max min-w-full min-h-full flex items-start justify-center pipeline-canvas-surface"
            style={{
              padding: `${WORKSPACE_PAD_Y}px ${WORKSPACE_PAD_X}px`,
              backgroundSize: `${Math.max(10, 22 * zoomScale)}px ${Math.max(10, 22 * zoomScale)}px`,
            }}
          >
            {/* Scaled bounding wrapper keeps native scroll area synced with visual canvas size */}
            <div
              ref={scaledWrapperRef}
              className="relative shrink-0"
              style={{
                width: Math.round(stageSize.width * zoomScale),
                height: Math.round(stageSize.height * zoomScale),
              }}
            >
              <div
                ref={stageRef}
                className="flex flex-col items-center"
                style={{
                  width: PIPELINE_CANVAS_GEOMETRY.boardWidth,
                  transform: `scale(${zoomScale})`,
                  transformOrigin: "top left",
                }}
              >
                {/* Upper Filtered Result Section + Neon Green Output Pipes (shown when Hot / Warm / Cold selected) */}
                {isFiltered && (
                  <div
                    key={gradeFilter}
                    className="pipeline-upper-reveal flex flex-col items-center"
                  >
                    <KanbanBoardFrame
                      zone="upper"
                      variant="filtered"
                      leads={upperLeads}
                      gradeFilter={gradeFilter}
                      onSelect={onSelect}
                      selected={selected}
                      zoomScale={zoomScale}
                      columnHeight={380}
                    />
                    <NeonPipeManifold
                      variant="green"
                      direction="hub-to-upper"
                      stageCounts={upperStageCounts}
                      className="z-10 -mt-[15px]"
                    />
                  </div>
                )}

                {/* Center Interactive "All grades" Filter Hub */}
                <GradeFilterHub
                  gradeFilter={gradeFilter}
                  onGradeFilterChange={onGradeFilterChange}
                  totalCount={sourceLeads.length}
                  gradeCounts={gradeCounts}
                />

                {/* Lower Neon Red Intake Pipes (always flowing upward into "All grades") */}
                <NeonPipeManifold
                  variant="red"
                  direction="lower-to-hub"
                  stageCounts={lowerStageCounts}
                  className="z-10 -mb-[15px]"
                />

                {/* Lower All Pipeline Stages Section (default view) */}
                <KanbanBoardFrame
                  zone="lower"
                  variant="source"
                  leads={sourceLeads}
                  gradeFilter={gradeFilter}
                  onSelect={onSelect}
                  selected={selected}
                  zoomScale={zoomScale}
                  columnHeight={isFiltered ? 400 : 470}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Transparent Pan Shield: intercepts clicks & drags anywhere on canvas only while Space is held */}
        {showPanShield && (
          <div
            role="presentation"
            data-panning={isPanning ? "true" : "false"}
            onPointerDown={handlePanPointerDown}
            onPointerMove={handlePanPointerMove}
            onPointerUp={handlePanPointerEnd}
            onLostPointerCapture={handlePanLostCapture}
            className="pipeline-pan-shield absolute inset-0 z-[25]"
          />
        )}

        {/* Read-only corner zoom percentage badge */}
        <div
          aria-live="polite"
          aria-label={`Canvas zoom ${zoomPct} percent`}
          className="pointer-events-none select-none absolute bottom-3 right-3 z-30 rounded-lg border border-black/[0.1] bg-white/95 backdrop-blur-sm px-2.5 py-1 text-xs font-mono font-medium tabular-nums text-[#171717] shadow-[0_2px_10px_rgba(15,23,42,0.08)]"
        >
          {zoomPct}%
        </div>
      </div>
    </DragDropContext>
  );
}
