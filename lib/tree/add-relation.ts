import type { Edge } from "@xyflow/react";
import {
  PERSON_HEIGHT,
  PERSON_WIDTH,
  UNION_SIZE,
  type PersonData,
  type PersonNodeType,
  type Relation,
  type Tree,
  type TreeNode,
  type UnionNodeType,
} from "./types";

const GAP = 40; // minimum horizontal space between two people
const PARTNER_GAP = 50; // from a union's centre to the partner beside it
const ROW_HEIGHT = 180; // vertical distance between generations

type Side = "left" | "right";
type Point = { x: number; y: number };
type Result = { ok: true; tree: Tree } | { ok: false; error: string };

/**
 * Adds a relative of `personId` and returns a new tree (the input is untouched).
 * People never link to each other directly, only through a union:
 *   parent       -> partner in the union this person is a child of
 *   sibling      -> another child of that same union
 *   son/daughter -> child of a union this person is a partner in
 * If the union doesn't exist yet, it is created.
 *
 * IDs are passed in, rather than generated here, to keep the function pure.
 */
export function addRelation(
  tree: Tree,
  personId: string,
  relation: Relation,
  data: PersonData,
  newIds: { person: string; union: string },
): Result {
  const person = tree.nodes.find((n) => n.id === personId);
  if (!person) return { ok: false, error: "That person is no longer in the tree." };

  const nodes = [...tree.nodes];
  const edges = [...tree.edges];

  const getUnion = (id: string | undefined) =>
    nodes.find((n): n is UnionNodeType => n.id === id && n.type === "union");
  const createUnion = (center: Point) => {
    const union: UnionNodeType = {
      id: newIds.union,
      type: "union",
      position: { x: center.x - UNION_SIZE / 2, y: center.y - UNION_SIZE / 2 },
      data: {},
    };
    nodes.push(union);
    return union;
  };
  const createPerson = (position: Point) =>
    nodes.push({ id: newIds.person, type: "person", position, data });

  if (relation === "son" || relation === "daughter") {
    // With several unions this picks the first; the form can't ask which yet.
    let union = getUnion(edges.find((e) => e.source === personId)?.target);
    if (!union) {
      union = createUnion({
        x: person.position.x + PERSON_WIDTH + PARTNER_GAP,
        y: person.position.y + PERSON_HEIGHT / 2,
      });
      edges.push(partnerEdge(personId, union.id, "left"));
    }
    createPerson(nextChildPosition(nodes, edges, union));
    edges.push(childEdge(union.id, newIds.person));
    return { ok: true, tree: { nodes, edges } };
  }

  // Parents and siblings both hang off the union this person is a child of.
  let union = getUnion(edges.find((e) => e.target === personId)?.source);
  if (!union) {
    union = createUnion({
      x: person.position.x + PERSON_WIDTH / 2,
      y: person.position.y - ROW_HEIGHT + PERSON_HEIGHT / 2,
    });
    edges.push(childEdge(union.id, personId));
  }

  if (relation === "brother" || relation === "sister") {
    createPerson(nextChildPosition(nodes, edges, union));
    edges.push(childEdge(union.id, newIds.person));
    return { ok: true, tree: { nodes, edges } };
  }

  const unionId = union.id;
  const parentEdges = edges.filter((e) => e.target === unionId);
  if (parentEdges.length >= 2) {
    return { ok: false, error: "This person already has two parents." };
  }
  const side: Side = parentEdges.some((e) => e.targetHandle === "left")
    ? "right"
    : "left";
  createPerson(partnerPosition(nodes, union, side));
  edges.push(partnerEdge(newIds.person, unionId, side));
  return { ok: true, tree: { nodes, edges } };
}

/** `side` is the side of the union the partner sits on. */
function partnerEdge(personId: string, unionId: string, side: Side): Edge {
  return {
    id: `${personId}-${unionId}`,
    source: personId,
    // A partner on the left connects from its right edge, and vice versa.
    sourceHandle: side === "left" ? "right" : "left",
    target: unionId,
    targetHandle: side,
  };
}

function childEdge(unionId: string, personId: string): Edge {
  return { id: `${unionId}-${personId}`, source: unionId, target: personId };
}

function partnerPosition(nodes: TreeNode[], union: UnionNodeType, side: Side) {
  const centerX = union.position.x + UNION_SIZE / 2;
  const start = {
    x: side === "left" ? centerX - PARTNER_GAP - PERSON_WIDTH : centerX + PARTNER_GAP,
    y: union.position.y + UNION_SIZE / 2 - PERSON_HEIGHT / 2,
  };
  return findFreeSpot(nodes, start, side);
}

function nextChildPosition(nodes: TreeNode[], edges: Edge[], union: UnionNodeType) {
  const childIds = new Set(
    edges.filter((e) => e.source === union.id).map((e) => e.target),
  );
  const children = nodes.filter((n) => childIds.has(n.id));
  const start =
    children.length > 0
      ? {
          x: Math.max(...children.map((c) => c.position.x)) + PERSON_WIDTH + GAP,
          y: children[0].position.y,
        }
      : {
          x: union.position.x + UNION_SIZE / 2 - PERSON_WIDTH / 2,
          y: union.position.y + UNION_SIZE / 2 - PERSON_HEIGHT / 2 + ROW_HEIGHT,
        };
  return findFreeSpot(nodes, start, "right");
}

/** Slides sideways past any person already there. Dagre will replace this. */
function findFreeSpot(nodes: TreeNode[], start: Point, direction: Side): Point {
  const people = nodes.filter((n): n is PersonNodeType => n.type === "person");
  let x = start.x;
  for (;;) {
    const blocker = people.find(
      (p) =>
        Math.abs(p.position.x - x) < PERSON_WIDTH &&
        Math.abs(p.position.y - start.y) < PERSON_HEIGHT,
    );
    if (!blocker) return { x, y: start.y };
    const step = PERSON_WIDTH + GAP;
    x = blocker.position.x + (direction === "right" ? step : -step);
  }
}
