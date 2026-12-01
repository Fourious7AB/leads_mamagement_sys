import React from "react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import LeadCard from "./LeadCard";
import { STAGES, formatCurrency } from "@/lib/crmConstants";

export default function LeadKanban({ leads, onSelect, selected, onStageChange }) {
  const byStage = (key) => leads.filter((l) => l.stage === key);

  const onDragEnd = (result) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId) return;
    onStageChange(draggableId, destination.droppableId);
  };

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="flex gap-3 overflow-x-auto scrollbar-thin pb-2 h-full w-full min-w-0">
        {STAGES.map((stage) => {
          const items = byStage(stage.key);
          const total = items.reduce((s, l) => s + (Number(l.value) || 0), 0);
          return (
            <Droppable droppableId={stage.key} key={stage.key}>
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className={`flex flex-col w-[264px] md:w-[272px] 2xl:flex-1 2xl:min-w-[208px] shrink-0 rounded-xl border border-black/[0.08] transition-colors duration-150 ease-unslop ${
                    snapshot.isDraggingOver ? "bg-[#EBEBED]" : "bg-[#F4F4F5]"
                  }`}
                  style={{ maxHeight: "100%" }}
                >
                  <div className="px-3 py-3 flex items-center justify-between gap-2 border-b border-black/[0.06] shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: stage.color }} />
                      <span className="font-medium text-[#171717] text-sm truncate">{stage.label}</span>
                      <span className="text-xs text-[#737373] font-mono tabular-nums shrink-0">{items.length}</span>
                    </div>
                    <span className="text-xs font-mono font-medium text-[#525252] tabular-nums shrink-0 whitespace-nowrap">
                      {formatCurrency(total)}
                    </span>
                  </div>
                  <div className="flex-1 overflow-y-auto scrollbar-thin p-2 space-y-2 min-h-[80px]">
                    {items.map((lead, index) => (
                      <Draggable draggableId={lead.id} index={index} key={lead.id}>
                        {(p, s) => (
                          <div ref={p.innerRef} {...p.draggableProps}>
                            <LeadCard
                              lead={lead}
                              onClick={() => onSelect(lead)}
                              selected={selected}
                              dragHandleProps={p.dragHandleProps}
                              snapshot={s}
                              showStageBadge={false}
                            />
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                    {items.length === 0 && !snapshot.isDraggingOver && (
                      <div className="text-center text-xs text-[#737373] py-6 border border-dashed border-black/[0.12] rounded-lg bg-white/50">
                        Drop leads here
                      </div>
                    )}
                  </div>
                </div>
              )}
            </Droppable>
          );
        })}
      </div>
    </DragDropContext>
  );
}
