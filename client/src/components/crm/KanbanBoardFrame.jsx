import React from "react";
import { createPortal } from "react-dom";
import { Droppable, Draggable } from "@hello-pangea/dnd";
import LeadCard from "./LeadCard";
import { STAGES, LEAD_GRADE_MAP, formatCurrency } from "@/lib/crmConstants";
import { PIPELINE_CANVAS_GEOMETRY } from "./NeonPipeManifold";

/**
 * Framed 8-stage Kanban board container inside the pipeline canvas.
 * Supports both the lower "source" board (all leads) and the upper "filtered" board
 * (grade-filtered result), with portal-compensated dragging so DnD tracks 1:1 at any zoom scale.
 */
export default function KanbanBoardFrame({
  zone = "lower",
  variant = "source",
  leads = [],
  gradeFilter = "all",
  onSelect,
  selected,
  zoomScale = 1,
  columnHeight = 460,
}) {
  const { boardWidth, columnWidth, columnGap, boardPadding } = PIPELINE_CANVAS_GEOMETRY;
  const isFilteredBoard = variant === "filtered";
  const activeGrade = isFilteredBoard ? LEAD_GRADE_MAP[gradeFilter] : null;
  const totalValue = leads.reduce((sum, l) => sum + (Number(l.value) || 0), 0);

  const byStage = (key) => leads.filter((l) => l.stage === key);

  return (
    <section
      aria-label={
        isFilteredBoard && activeGrade
          ? `${activeGrade.label} grade filtered pipeline`
          : "All pipeline stages"
      }
      style={{ width: boardWidth }}
      className={`relative rounded-2xl border bg-white/85 backdrop-blur-[2px] transition-[border-color,box-shadow] duration-200 ease-unslop shrink-0 ${
        isFilteredBoard
          ? "border-emerald-500/40 shadow-[0_0_0_1px_rgba(0,230,118,0.12),0_10px_30px_rgba(15,23,42,0.07)]"
          : "border-black/[0.14] shadow-[0_8px_28px_rgba(15,23,42,0.06)]"
      }`}
    >
      {/* Upper filtered board header sits at the top so the bottom edges of the 8 columns stay open to the green pipes */}
      {isFilteredBoard && activeGrade && (
        <div className="px-4 py-2.5 border-b border-emerald-500/20 bg-emerald-50/60 rounded-t-2xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2 h-2 rounded-full bg-[#00C853] shadow-[0_0_8px_rgba(0,230,118,0.85)] shrink-0" />
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-900">
              Filtered Result
            </span>
            <span
              className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium"
              style={{
                backgroundColor: activeGrade.bg,
                borderColor: activeGrade.border,
                color: activeGrade.textColor,
              }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: activeGrade.dot }}
              />
              {activeGrade.label}
              <span className="font-mono opacity-80">{activeGrade.range}</span>
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-[#525252] shrink-0">
            <span>
              {leads.length} {leads.length === 1 ? "lead" : "leads"}
            </span>
            <span className="text-black/20">•</span>
            <span className="font-medium text-[#171717]">{formatCurrency(totalValue)}</span>
          </div>
        </div>
      )}

      {/* The 8 pipeline stage columns */}
      <div
        className="flex"
        style={{
          padding: boardPadding,
          gap: columnGap,
        }}
      >
        {STAGES.map((stage) => {
          const items = byStage(stage.key);
          const total = items.reduce((s, l) => s + (Number(l.value) || 0), 0);
          const droppableId = `${zone}:${stage.key}`;

          return (
            <Droppable droppableId={droppableId} key={droppableId}>
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  style={{ width: columnWidth, height: columnHeight }}
                  className={`flex flex-col shrink-0 rounded-xl border transition-colors duration-150 ease-unslop ${
                    snapshot.isDraggingOver
                      ? isFilteredBoard
                        ? "bg-emerald-50/75 border-emerald-500/40"
                        : "bg-[#EBEBED] border-black/[0.18]"
                      : isFilteredBoard
                        ? "bg-[#F4F7F5] border-emerald-900/[0.1]"
                        : "bg-[#F4F4F5] border-black/[0.09]"
                  }`}
                >
                  <div className="px-2.5 py-2.5 flex items-center justify-between gap-1.5 border-b border-black/[0.06] shrink-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: stage.color }}
                      />
                      <span className="font-medium text-[#171717] text-[13px] truncate">
                        {stage.label}
                      </span>
                      <span className="text-xs text-[#737373] font-mono tabular-nums shrink-0">
                        {items.length}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono font-medium text-[#525252] tabular-nums shrink-0 whitespace-nowrap">
                      {formatCurrency(total)}
                    </span>
                  </div>

                  <div className="flex-1 overflow-y-auto scrollbar-thin p-2 space-y-2 min-h-[80px]">
                    {items.map((lead, index) => {
                      const draggableId = `${zone}:${lead.id}`;
                      return (
                        <Draggable draggableId={draggableId} index={index} key={draggableId}>
                          {(p, s) => {
                            const card = (
                              <LeadCard
                                lead={lead}
                                onClick={() => onSelect(lead)}
                                selected={selected}
                                dragHandleProps={p.dragHandleProps}
                                snapshot={s}
                                onLogged={undefined}
                                showStageBadge={false}
                              />
                            );

                            // Portal dragging items to document.body so CSS transform: scale()
                            // on the canvas never offsets position: fixed coordinates.
                            if (s.isDragging && typeof document !== "undefined") {
                              return createPortal(
                                <div ref={p.innerRef} {...p.draggableProps}>
                                  <div
                                    style={
                                      zoomScale !== 1
                                        ? {
                                            width: `${100 / zoomScale}%`,
                                            transform: `scale(${zoomScale})`,
                                            transformOrigin: "top left",
                                          }
                                        : undefined
                                    }
                                  >
                                    {card}
                                  </div>
                                </div>,
                                document.body
                              );
                            }

                            return (
                              <div ref={p.innerRef} {...p.draggableProps}>
                                {card}
                              </div>
                            );
                          }}
                        </Draggable>
                      );
                    })}
                    {provided.placeholder}
                    {items.length === 0 && !snapshot.isDraggingOver && (
                      <div className="text-center text-xs text-[#737373] py-6 border border-dashed border-black/[0.12] rounded-lg bg-white/55">
                        {isFilteredBoard ? "No matching leads" : "Drop leads here"}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </Droppable>
          );
        })}
      </div>

      {/* Lower source board caption sits at the bottom so the top edges of the 8 columns stay open to the red pipes */}
      {!isFilteredBoard && (
        <div className="px-4 py-2 border-t border-black/[0.06] bg-[#FAFAFA]/80 rounded-b-2xl flex items-center justify-between gap-4 text-xs text-[#737373]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-[#FF1744] shadow-[0_0_8px_rgba(255,23,68,0.7)] shrink-0" />
            <span className="font-medium text-[#404040]">All Pipeline Stages</span>
            <span className="text-black/20">•</span>
            <span className="font-mono tabular-nums">
              {leads.length} {leads.length === 1 ? "lead" : "leads"}
            </span>
            <span className="text-black/20">•</span>
            <span className="font-mono tabular-nums font-medium text-[#171717]">
              {formatCurrency(totalValue)}
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#737373] shrink-0">
            Space + Drag to pan · Ctrl + / − to zoom
          </span>
        </div>
      )}
    </section>
  );
}
