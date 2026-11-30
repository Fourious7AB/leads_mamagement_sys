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
                  className={`flex flex-col flex-1 min-w-[190px] max-w-[300px] rounded-md border transition-colors ${
                    snapshot.isDraggingOver ? "bg-[#F1F5F9]" : "bg-[#F8FAFC]"
                  } border-[#E2E8F0]`}
                  style={{ maxHeight: "100%" }}
                >
                  <div className="px-3 py-2.5 flex items-center justify-between border-b border-[#E2E8F0] shrink-0">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: stage.color }} />
                      <span className="font-heading font-semibold text-[#0F172A] text-sm">{stage.label}</span>
                      <span className="text-xs text-[#64748B] font-medium">{items.length}</span>
                    </div>
                    <span className="text-xs font-semibold text-[#64748B]">{formatCurrency(total)}</span>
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
                            />
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                    {items.length === 0 && !provided.placeholder && (
                      <div className="text-center text-xs text-[#94A3B8] py-6">Drop leads here</div>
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