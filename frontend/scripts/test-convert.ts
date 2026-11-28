import { writeFileSync } from "fs";
import {
  Diagram,
  JointType,
  createLinkedJoint,
  createSolidAt,
  emptyDiagram,
  plantGround,
  solidFrame,
  toBackendDiagram,
} from "../src/kinematics/model";

let d: Diagram = emptyDiagram();
d = plantGround(d, [0, 0]);
const g = d.groundId!;

const link = (type: JointType, p1: [number, number], p2: [number, number]) => {
  const pick = (p: [number, number]): string => {
    for (const s of d.solids) {
      if (s.grounded) {
        const f = solidFrame(s, d);
        if (Math.abs(p[0] - f.x) <= 0.12 && Math.abs(p[1] - f.y) <= 0.12) return s.id;
      } else if (s.origin && Math.hypot(p[0] - s.origin[0], p[1] - s.origin[1]) < 0.04) return s.id;
    }
    const r = createSolidAt(d, p);
    d = r.diagram;
    return r.solidId;
  };
  const a = pick(p1);
  const b = pick(p2);
  const axisDeg = type === "prismatic" || type === "pivot_glissant" ? (Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) * 180) / Math.PI : 0;
  const res = createLinkedJoint(d, type, p1[0], p1[1], axisDeg, a, b);
  if (res.error) throw new Error(res.error);
  d = res.diagram;
  return res.jointId;
};

const jO = link("revolute", [0, 0], [0.15, 0]);
const jB = link("revolute", [0.15, 0], [0.4, 0]);
const jG = link("pivot_glissant", [0.4, 0], [0, 0]);

void g;
const crank = d.solids.find((s) => s.jointIds.includes(jO) && s.jointIds.includes(jB))!;
const rod = d.solids.find((s) => s.jointIds.includes(jB) && s.jointIds.includes(jG))!;
d.motor = { solid: crank.id, omega: 2 * Math.PI, theta0: solidFrame(crank, d).theta };
d.solids = d.solids.map((s) => (s.id === rod.id ? { ...s, load: { point: jG, fx: 0, fy: -50, M: 0 } } : s));

const bd = toBackendDiagram(d);
writeFileSync("/tmp/slidercrank-backend.json", JSON.stringify(bd));
console.log("solides:", bd.bodies.length, "liaisons:", bd.joints.map((j: any) => j.type).join(","), "moteur:", bd.motor?.body, "charges:", bd.external_loads?.length);
console.log("OK conversion écrite dans /tmp/slidercrank-backend.json");
