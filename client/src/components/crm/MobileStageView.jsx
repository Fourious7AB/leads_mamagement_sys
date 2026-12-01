import React from "react";
import { Droppable, Draggable, DragDropContext } from "@hello-pangea/dnd";
import LeadCard from "./LeadCard";
import { formatCurrency } from "@/lib/crmConstants";

export default function MobileStageView({ leads, stageKey, onSelect, selected, onStageChange }) {
  const items = leads.filter((l) => l.stage === stageKey);
  const total = items.reduce((s, l) => s + (Number(l.value) || 0), 0);

  const onDragEnd = (result) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId) return;
    onStageChange(draggableId, destination.droppableId);
  };

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <Droppable droppableId={stageKey}>
        {(provided) => (
          <div ref={provided.innerRef} {...provided.droppableProps} className="space-y-3 pb-4">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs text-[#737373] font-mono tabular-nums">
                {items.length} lead{items.length === 1 ? "" : "s"}
              </span>
              <span className="text-xs font-mono font-medium text-[#525252] tabular-nums">
                {formatCurrency(total)}
              </span>
            </div>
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
            {items.length === 0 && (
              <div className="text-center text-xs text-[#737373] py-10 border border-dashed border-black/[0.12] rounded-xl bg-white">
                No leads in this stage
              </div>
            )}
          </div>
        )}
      </Droppable>
    </DragDropContext>
  );
}
