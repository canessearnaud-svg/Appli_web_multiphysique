import {
  Diagram,
  JointType,
  createLinkedJoint,
  createSolidAt,
  emptyDiagram,
  plantGround,
  solidFrame,
} from "./model";

const addJoint = (d: Diagram, type: JointType, x: number, y: number, a: string, b: string, axisDeg = 0) => {
  const res = createLinkedJoint(d, type, x, y, axisDeg, a, b);
  if (res.error) throw new Error(res.error);
  return { diagram: res.diagram, jointId: res.jointId };
};

const addSolid = (d: Diagram, at: [number, number], mass = 1, inertia = 0.01) => {
  const r = createSolidAt(d, at);
  const diagram = {
    ...r.diagram,
    solids: r.diagram.solids.map((s) => (s.id === r.solidId ? { ...s, mass, inertia } : s)),
  };
  return { diagram, solidId: r.solidId };
};

export const buildExample = (name: string): Diagram => {
  if (name === "bielle-manivelle") {
    let d = plantGround(emptyDiagram(), [0, 0]);
    const g = d.groundId!;
    const c = addSolid(d, [0.15, 0], 1, 0.01);
    d = c.diagram;
    const jO = addJoint(d, "revolute", 0, 0, g, c.solidId);
    d = jO.diagram;
    const r = addSolid(d, [0.4, 0], 1, 0.01);
    d = r.diagram;
    const jB = addJoint(d, "revolute", 0.15, 0, c.solidId, r.solidId);
    d = jB.diagram;
    const jG = addJoint(d, "pivot_glissant", 0.4, 0, r.solidId, g, 0);
    d = jG.diagram;
    const crank = d.solids.find((s) => s.id === c.solidId)!;
    d = { ...d, motor: { solid: c.solidId, omega: 2 * Math.PI, theta0: solidFrame(crank, d).theta } };
    return d;
  }
  if (name === "bielle-manivelle-coulisseau") {
    let d = plantGround(emptyDiagram(), [0, 0]);
    const g = d.groundId!;
    const c = addSolid(d, [0.15, 0], 1, 0.01);
    d = c.diagram;
    d = addJoint(d, "revolute", 0, 0, g, c.solidId).diagram;
    const r = addSolid(d, [0.4, 0], 1, 0.01);
    d = r.diagram;
    d = addJoint(d, "revolute", 0.15, 0, c.solidId, r.solidId).diagram;
    const s = addSolid(d, [0.4, 0], 0.5, 0);
    d = s.diagram;
    d = addJoint(d, "revolute", 0.4, 0, r.solidId, s.solidId).diagram;
    d = addJoint(d, "prismatic", 0.4, 0, s.solidId, g, 0).diagram;
    const crank = d.solids.find((x) => x.id === c.solidId)!;
    return { ...d, motor: { solid: c.solidId, omega: 2 * Math.PI, theta0: solidFrame(crank, d).theta } };
  }
  if (name === "quatre-barres") {
    let d = plantGround(emptyDiagram(), [0, 0]);
    const g = d.groundId!;
    const c = addSolid(d, [0.08, 0], 1, 0.01);
    d = c.diagram;
    d = addJoint(d, "revolute", 0, 0, g, c.solidId).diagram;
    const cp = addSolid(d, [0.2264, 0.1643], 1, 0.01);
    d = cp.diagram;
    d = addJoint(d, "revolute", 0.08, 0, c.solidId, cp.solidId).diagram;
    const rk = addSolid(d, [0.2264, 0.1643], 1, 0.01);
    d = rk.diagram;
    d = addJoint(d, "revolute", 0.2264, 0.1643, cp.solidId, rk.solidId).diagram;
    d = addJoint(d, "revolute", 0.3, 0, rk.solidId, g).diagram;
    const crank = d.solids.find((s) => s.id === c.solidId)!;
    return { ...d, motor: { solid: c.solidId, omega: 2 * Math.PI, theta0: solidFrame(crank, d).theta } };
  }
  if (name === "engrenages") {
    let d = plantGround(emptyDiagram(), [0, 0]);
    const g = d.groundId!;
    const w1 = addSolid(d, [0.04, 0], 1, 0.01);
    d = w1.diagram;
    d = addJoint(d, "revolute", 0, 0, g, w1.solidId).diagram;
    const w2 = addSolid(d, [0.08, 0], 1, 0.005);
    d = w2.diagram;
    d = addJoint(d, "revolute", 0.12, 0, g, w2.solidId).diagram;
    d = addJoint(d, "engrenage", 0.04, 0, w1.solidId, w2.solidId).diagram;
    d = {
      ...d,
      joints: d.joints.map((j) => (j.type === "engrenage" ? { ...j, ratio: -2 } : j)),
    };
    const wheel = d.solids.find((s) => s.id === w1.solidId)!;
    return { ...d, motor: { solid: w1.solidId, omega: 2 * Math.PI, theta0: solidFrame(wheel, d).theta } };
  }
  return emptyDiagram();
};

export const EXAMPLES: { id: string; label: string }[] = [
  { id: "quatre-barres", label: "4 barres (moteur sur la manivelle)" },
  { id: "bielle-manivelle", label: "Bielle-manivelle (pivot glissant, 3 solides)" },
  { id: "bielle-manivelle-coulisseau", label: "Bielle-manivelle (coulisseau + glissière, 4 solides)" },
  { id: "engrenages", label: "Engrenage i = -2 (2 roues sur le bâti)" },
];
