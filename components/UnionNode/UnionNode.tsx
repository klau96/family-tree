// components/tree/UnionNode.tsx
"use client";
import { Handle, Position, type NodeProps } from "@xyflow/react";

// Handles must exist for edges to connect, but they don't need to be visible
const hidden = { opacity: 0, width: 1, height: 1, minWidth: 0, minHeight: 0, border: 0 };

export function UnionNode(_props: NodeProps) {
  return (
    <div className="size-2.5 rounded-full bg-stone-700">
      <Handle id="left"  type="target" position={Position.Left}   style={hidden} />
      <Handle id="right" type="target" position={Position.Right}  style={hidden} />
      <Handle id="down"  type="source" position={Position.Bottom} style={hidden} />
    </div>
  );
}