"use client";

import { createContext, useContext } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";

import { PersonPhoto } from "@/components/PersonPhoto/PersonPhoto";
import { PERSON_HEIGHT, PERSON_WIDTH, type PersonNodeType } from "@/lib/tree/types";

// React Flow renders this component, so the canvas can't pass it props directly.
// Context supplies the click handler and keeps `data` plain and serializable,
// which matters once it comes from the database.
export const AddRelationContext = createContext<(personId: string) => void>(() => {});

// Same as UnionNode: edges end at a handle's outer edge, so a full-size handle
// would leave a visible gap between the line and the card.
const hidden = { opacity: 0, width: 1, height: 1, minWidth: 0, minHeight: 0, border: 0 };

export function PersonNode({ id, data }: NodeProps<PersonNodeType>) {
  const onAddRelation = useContext(AddRelationContext);

  return (
    <div className="group relative" style={{ width: PERSON_WIDTH, height: PERSON_HEIGHT }}>
      <div className="flex size-full items-center gap-2 rounded-md border border-stone-400 bg-white px-2 text-stone-800 group-hover:border-stone-700">
        <div className="relative size-10 shrink-0 overflow-hidden rounded bg-stone-200">
          <PersonPhoto src={data.imageUrl} />
        </div>
        <div className="min-w-0 text-left">
          <p className="truncate text-sm font-medium">
            {data.firstName} {data.lastName}
          </p>
          {data.birthYear !== undefined && (
            <p className="text-xs text-stone-500">b. {data.birthYear}</p>
          )}
        </div>
      </div>

      {/* Hover menu. The space above the button is padding, not margin, so the
          pointer stays inside the group on its way down. It is faded rather than
          removed so it can still be reached with the Tab key. */}
      <div className="pointer-events-none absolute inset-x-0 top-full pt-1 opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 group-has-focus-visible:pointer-events-auto group-has-focus-visible:opacity-100">
        <button
          type="button"
          // nodrag: stops React Flow treating a press here as a node drag.
          className="nodrag w-full cursor-pointer rounded-md border border-stone-400 bg-white px-3 py-1.5 text-left text-sm text-stone-800 shadow-md hover:bg-stone-100"
          onClick={() => onAddRelation(id)}
        >
          + Add relation
        </button>
      </div>

      <Handle id="top" type="target" position={Position.Top} style={hidden} isConnectable={false} />
      <Handle id="left" type="source" position={Position.Left} style={hidden} isConnectable={false} />
      <Handle id="right" type="source" position={Position.Right} style={hidden} isConnectable={false} />
    </div>
  );
}
