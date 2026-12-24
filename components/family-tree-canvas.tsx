"use client";

import { useCallback, useRef, useState } from "react";
import {
  Background,
  Controls,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type Edge,
  type FitViewOptions,
  type ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { AddRelationContext, PersonNode } from "@/components/PersonNode/PersonNode";
import { RelationForm } from "@/components/RelationForm/RelationForm";
import { UnionNode } from "@/components/UnionNode/UnionNode";
import { addRelation } from "@/lib/tree/add-relation";
import type { PersonData, PersonNodeType, Relation, TreeNode } from "@/lib/tree/types";

// Maps a node's `type` to the component that draws it.
const nodeTypes = { person: PersonNode, union: UnionNode }

// The canvas clips its contents, so leave room under the bottom row for its
// hover menu.
const fitViewOptions: FitViewOptions<TreeNode> = {
  padding: { top: "40px", x: "40px", bottom: "80px" },
  maxZoom: 1,
};

// Defined outside the component so the arrays aren't rebuilt on every render.
// Positions are hand-placed for now; dagre will compute them later.
const initialNodes: TreeNode[] = [
  { id: "b1", type: "person", position: { x: 0, y: 0 }, data: { firstName: "Johnny" } },
  { id: "b2", type: "person", position: { x: 280, y: 0 }, data: { firstName: "Elaine" } },
  
  { id: "u1", type:"union", position: { x: 225, y: 23 }, data: { label: "Union" }},
  
  { id: "p1", type: "person", position: { x: 30, y: 180 }, data: { firstName: "Ian" } },
  { id: "p2", type: "person", position: { x: 250, y: 180 }, data: { firstName: "Ivan" } },
  
  // // Partners link to a union, and the union links to children (see CLAUDE.md).
  // { id: "p3", position: { x: 120, y: 240 }, data: { label: "Carol" } },
];

const initialEdges: Edge[] = [
  { id: "b1-u1", source: "b1", sourceHandle: "right", target: "u1", targetHandle: "left" },
  { id: "b2-u1", source: "b2", sourceHandle: "left", target: "u1", targetHandle: "right" },
  
  { id: "u1-p1", source: "u1", target: "p1" },
  { id: "u1-p2", source: "u1", target: "p2" },
];

export function FamilyTreeCanvas() {
  // We own the node/edge state; React Flow reports drags, selections and
  // deletions through the change handlers, which write them back to it.
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const flowRef = useRef<ReactFlowInstance<TreeNode, Edge> | null>(null);

  // Who the form is adding a relation to; null means the form is closed.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedPerson = nodes.find(
    (n): n is PersonNodeType => n.id === selectedId && n.type === "person",
  );

  // Stable identity, so dragging doesn't re-render every node via the context.
  const openForm = useCallback((personId: string) => setSelectedId(personId), []);

  function handleConfirm(relation: Relation, data: PersonData) {
    if (!selectedId) return null;
    const result = addRelation({ nodes, edges }, selectedId, relation, data, {
      person: crypto.randomUUID(),
      union: crypto.randomUUID(),
    });
    if (!result.ok) return result.error;

    setNodes(result.tree.nodes);
    setEdges(result.tree.edges);
    setSelectedId(null);
    // Relatives can land outside the current view, so zoom to show everyone.
    void flowRef.current?.fitView({ ...fitViewOptions, duration: 300 });
    return null;
  }

  return (
    <div className="max-w-full max-h-full bg-emerald-200 drop-shadow-sm w-7/8 h-3/4 rounded-md">
      <AddRelationContext value={openForm}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView
          fitViewOptions={fitViewOptions}
          onInit={(instance) => {
            flowRef.current = instance;
          }}
          defaultEdgeOptions={{type:"smoothstep"}}
          proOptions={{ hideAttribution: true }}
          nodeTypes={nodeTypes}
        >
          <Background />
          <Controls />
        </ReactFlow>
      </AddRelationContext>
      {selectedPerson && (
        <RelationForm
          personName={selectedPerson.data.firstName}
          onConfirm={handleConfirm}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}
