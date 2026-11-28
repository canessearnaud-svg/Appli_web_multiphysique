import { emptyDiagram, plantGround, createSolidAt, detachJointSide, swapJointSides, mergeSolidsAtFixed, assignJointSide, toBackendDiagram } from "../src/kinematics/model";

let d = emptyDiagram();
d = plantGround(d, [0, 0]);
const g = d.groundId!;
const r1 = createSolidAt(d, [0.2, 0]);
d = r1.diagram;
const s1 = r1.solidId;
const r2 = createSolidAt(d, [0.4, 0]);
d = r2.diagram;
const s2 = r2.solidId;
console.log("solids:", d.solids.map((s) => s.name).join(","));

d = { ...d, joints: [...d.joints, { id: "jfix", type: "fixed", x: 0.3, y: 0, axisDeg: 0, sideA: null, sideB: null } as any] };
d = assignJointSide(d, "jfix", s1, "A");
d = assignJointSide(d, "jfix", s2, "B");
console.log("avant fusion:", d.solids.length, "solides,", d.joints.length, "liaison");
d = mergeSolidsAtFixed(d, "jfix");
console.log("après fusion:", d.solids.length, "solides,", d.joints.length, "liaison");
if (d.solids.length !== 2 || d.joints.length !== 0) throw new Error("fusion KO");
if (d.solids.some((s) => s.id === s2)) throw new Error("solide fusionné encore présent");
if (!d.solids.some((s) => s.id === s1)) throw new Error("solide conservé absent");

d = { ...d, joints: [...d.joints, { id: "jrev", type: "revolute", x: 0, y: 0.3, axisDeg: 0, sideA: s1, sideB: g } as any] };
d = swapJointSides(d, "jrev");
let jr = d.joints.find((x) => x.id === "jrev")!;
if (jr.sideA !== g || jr.sideB !== s1) throw new Error("swap KO");
d = swapJointSides(d, "jrev");
jr = d.joints.find((x) => x.id === "jrev")!;
if (jr.sideA !== s1 || jr.sideB !== g) throw new Error("swap retour KO");
d = detachJointSide(d, "jrev", "B");
if (d.joints.find((x) => x.id === "jrev")!.sideB !== null) throw new Error("detach KO");
if (d.solids.find((s) => s.id === g)!.jointIds.includes("jrev")) throw new Error("detach jointIds KO");
const bd = toBackendDiagram(d);
console.log("backend joints:", JSON.stringify(bd.joints.map((x: any) => ({ node: x.node, a: x.a, b: x.b }))));
console.log("OK test-sides");
