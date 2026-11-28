import { readFileSync, writeFileSync } from "fs";
import { sanitizeDiagram, toBackendDiagram } from "../src/kinematics/model";
const raw = JSON.parse(readFileSync(process.argv[2], "utf-8"));
const d = sanitizeDiagram(raw);
const bd = toBackendDiagram(d);
writeFileSync("/tmp/user-backend.json", JSON.stringify(bd, null, 1));
console.log("bodies:", bd.bodies.map((b: any) => `${b.name} grounded=${b.grounded} pts=${JSON.stringify(b.points)} frame=(${b.x.toFixed(3)},${b.y.toFixed(3)},${b.theta.toFixed(3)})`).join("\n  "));
console.log("joints:", bd.joints.map((j: any) => `${j.node} ${j.type} a=${j.a}(${j.la}) b=${j.b}(${j.lb}) axis=${j.axisDeg} orient=${j.orient}`).join("\n  "));
console.log("motor:", JSON.stringify(bd.motor));
