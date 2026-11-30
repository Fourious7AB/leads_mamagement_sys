import React from "react";
import { Droppable, Draggable } from "@hello-pangea/dnd";
import { DragDropContext } from "@hello-pangea/dnd";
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
          <div ref={provided.innerRef} {...provided.droppableProps} className="space-y-2.5 pb-4">
            <div className="flex items-center justify-between px-1 pb-1">
              <span className="text-xs text-[#64748B] font-medium">{items.length} leads</span>
              <span className="text-xs font-semibold text-[#64748B]">{formatCurrency(total)}</span>
            </div>
            {items.map((lead, index) => (
              <Draggable draggableId={lead.id} index={index} key={lead.id}>
                {(p, s) => (
                  <div ref={p.innerRef} {...p.draggableProps}>
                    <LeadCard lead={lead} onClick={() => onSelect(lead)} selected={selected} dragHandleProps={p.dragHandleProps} snapshot={s} />
                  </div>
                )}
              </Draggable>
            ))}
            {provided.placeholder}
            {items.length === 0 && (
              <div className="text-center text-xs text-[#94A3B8] py-10 border border-dashed border-[#E2E8F0] rounded-md">No leads in this stage</div>
            )}
          </div>
        )}
      </Droppable>
    </DragDropContext>
  );
}