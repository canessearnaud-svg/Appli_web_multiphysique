import { writeFileSync } from "fs";
import { EXAMPLES, buildExample } from "../src/kinematics/examples";
import { linkNewSolid, toBackendDiagram, assignJointToSolid, emptyDiagram, ensureGround, uid } from "../src/kinematics/model";

const out: Record<string, any> = {};
for (const ex of EXAMPLES) {
  const d = buildExample(ex.id);
  for (const s of d.solids) {
    const uniq = new Set(s.jointIds);
    if (uniq.size !== s.jointIds.length) throw new Error(`doublon jointIds sur ${s.name}: ${s.jointIds.join(",")}`);
  }
  out[ex.id] = toBackendDiagram(d);
  console.log(ex.id, "-> solides:", out[ex.id].bodies.length, "liaisons:", out[ex.id].joints.map((j: any) => j.type).join(","));
}
writeFileSync("/tmp/examples-backend.json", JSON.stringify(out));

let d = ensureGround(emptyDiagram());
const g = d.groundId!;
const mk = (x: number, y: number) => {
  const id = uid();
  d.joints.push({ id, type: "revolute", x, y, axisDeg: 0, sideA: null, sideB: null });
  return id;
};
const A = mk(0, 0);
const D = mk(0.3, 0);
const B = mk(0.08, 0);
const C = mk(0.2264, 0.1643);
let o = assignJointToSolid(d, A, g);
o = assignJointToSolid(o, D, g);
o = linkNewSolid(o, A, B).diagram;
o = linkNewSolid(o, B, C).diagram;
o = linkNewSolid(o, C, D).diagram;
for (const s of o.solids) {
  if (new Set(s.jointIds).size !== s.jointIds.length) throw new Error(`doublon après linkNewSolid sur ${s.name}`);
}
const crank = o.solids.find((s) => s.jointIds.includes(A) && s.jointIds.includes(B))!;
if (crank.jointIds.length !== 2) throw new Error(`crank jointIds = ${crank.jointIds.length} (attendu 2)`);
console.log("anti-doublon OK : manivelle a", crank.jointIds.length, "liaisons");
console.log("OK /tmp/examples-backend.json");
