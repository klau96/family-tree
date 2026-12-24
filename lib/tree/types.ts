import type { Edge, Node } from "@xyflow/react";

export type PersonData = {
  firstName: string;
  lastName?: string;
  birthYear?: number;
  imageUrl?: string;
};

export type PersonNodeType = Node<PersonData, "person">;
export type UnionNodeType = Node<{ label?: string }, "union">;
export type TreeNode = PersonNodeType | UnionNodeType;

export type Tree = { nodes: TreeNode[]; edges: Edge[] };

export const RELATIONS = [
  "mother",
  "father",
  "brother",
  "sister",
  "daughter",
  "son",
] as const;
export type Relation = (typeof RELATIONS)[number];

// Person nodes have a fixed size so positions can be computed before rendering.
export const PERSON_WIDTH = 180;
export const PERSON_HEIGHT = 56;
export const UNION_SIZE = 10;
