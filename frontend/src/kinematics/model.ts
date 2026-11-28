export type Vec = [number, number];
export type JointType = "revolute" | "prismatic" | "pivot_glissant" | "appui_plan" | "ponctuelle" | "engrenage" | "poulie_courroie" | "roue_cremaillere" | "fixed" | "motor_linear";

export type Orient = "X" | "Y" | "Z";

export type JointNode = {
  id: string;
  type: JointType;
  x: number;
  y: number;
  axisDeg: number;
  orient?: Orient;
  sideA: string | null;
  sideB: string | null;
  v?: number;
  s0?: number;
  ratio?: number;
  rayon?: number;
};

export const defaultOrient = (t: JointType): Orient =>
  t === "revolute" || t === "engrenage" || t === "poulie_courroie" || t === "fixed" ? "Z" : "X";

export type Solid = {
  id: string;
  name: string;
  grounded: boolean;
  jointIds: string[];
  origin?: Vec;
  mass?: number;
  inertia?: number;
  load?: { point: string; fx: number; fy: number; M: number };
};

export type Motor = { solid: string; omega: number; theta0: number };

export type Diagram = {
  solids: Solid[];
  joints: JointNode[];
  motor: Motor | null;
  groundId: string | null;
};

export const uid = () => Math.random().toString(36).slice(2, 9);

export const emptyDiagram = (): Diagram => ({ solids: [], joints: [], motor: null, groundId: null });

export const toWorldPoint = (x: number, y: number, th: number, l: Vec): Vec => {
  const c = Math.cos(th);
  const s = Math.sin(th);
  return [x + c * l[0] - s * l[1], y + s * l[0] + c * l[1]];
};

export const solidFrame = (s: Solid, d: Diagram): { x: number; y: number; theta: number } => {
  if (s.grounded && s.origin) return { x: s.origin[0], y: s.origin[1], theta: 0 };
  const js = s.jointIds.map((id) => d.joints.find((j) => j.id === id)).filter((j): j is JointNode => !!j);
  if (js.length === 0) return s.origin ? { x: s.origin[0], y: s.origin[1], theta: 0 } : { x: 0, y: 0, theta: 0 };
  const theta = js.length > 1 ? Math.atan2(js[1].y - js[0].y, js[1].x - js[0].x) : 0;
  return { x: js[0].x, y: js[0].y, theta };
};

export const ensureGround = (d: Diagram): Diagram => {
  if (d.groundId) return d;
  const id = uid();
  return { ...d, groundId: id, solids: [...d.solids, { id, name: "BÂTI", grounded: true, jointIds: [] }] };
};

export const assignJointToSolid = (d: Diagram, jointId: string, solidId: string): Diagram => {
  const j = d.joints.find((x) => x.id === jointId);
  if (!j || !d.solids.find((x) => x.id === solidId)) return d;
  if (j.sideA === solidId || j.sideB === solidId) return d;
  if (j.sideA !== null && j.sideB !== null) return d;
  const nj: JointNode = j.sideA === null ? { ...j, sideA: solidId } : { ...j, sideB: solidId };
  return {
    ...d,
    joints: d.joints.map((x) => (x.id === jointId ? nj : x)),
    solids: d.solids.map((s) => (s.id === solidId ? { ...s, jointIds: s.jointIds.includes(jointId) ? s.jointIds : [...s.jointIds, jointId] } : s)),
  };
};

export const assignJointSide = (d: Diagram, jointId: string, solidId: string, side: "A" | "B"): Diagram => {
  const j = d.joints.find((x) => x.id === jointId);
  if (!j || !d.solids.find((x) => x.id === solidId)) return d;
  const cur = side === "A" ? j.sideA : j.sideB;
  if (cur !== null) return d;
  const nj: JointNode = side === "A" ? { ...j, sideA: solidId } : { ...j, sideB: solidId };
  return {
    ...d,
    joints: d.joints.map((x) => (x.id === jointId ? nj : x)),
    solids: d.solids.map((s) => (s.id === solidId ? { ...s, jointIds: s.jointIds.includes(jointId) ? s.jointIds : [...s.jointIds, jointId] } : s)),
  };
};

export const detachJointSide = (d: Diagram, jointId: string, side: "A" | "B"): Diagram => {
  const j = d.joints.find((x) => x.id === jointId);
  if (!j) return d;
  const sid = side === "A" ? j.sideA : j.sideB;
  if (!sid) return d;
  return {
    ...d,
    joints: d.joints.map((x) => (x.id === jointId ? (side === "A" ? { ...x, sideA: null } : { ...x, sideB: null }) : x)),
    solids: d.solids.map((s) => (s.id === sid ? { ...s, jointIds: s.jointIds.filter((id) => id !== jointId) } : s)),
  };
};

export const swapJointSides = (d: Diagram, jointId: string): Diagram => {
  const j = d.joints.find((x) => x.id === jointId);
  if (!j) return d;
  return { ...d, joints: d.joints.map((x) => (x.id === jointId ? { ...x, sideA: j.sideB, sideB: j.sideA } : x)) };
};

export const mergeSolidsAtFixed = (d: Diagram, jointId: string): Diagram => {
  const j = d.joints.find((x) => x.id === jointId);
  if (!j || j.type !== "fixed" || !j.sideA || !j.sideB) return d;
  const a = d.solids.find((s) => s.id === j.sideA);
  const b = d.solids.find((s) => s.id === j.sideB);
  if (!a || !b || a.grounded || b.grounded) return d;
  const keep = a.id;
  const drop = b.id;
  const remap = (sid: string | null) => (sid === drop ? keep : sid);
  return {
    ...d,
    joints: d.joints.filter((x) => x.id !== jointId).map((x) => ({ ...x, sideA: remap(x.sideA), sideB: remap(x.sideB) })),
    solids: d.solids
      .filter((s) => s.id !== drop)
      .map((s) => (s.id === keep ? { ...s, jointIds: [...new Set([...s.jointIds, ...b.jointIds])].filter((id) => id !== jointId) } : s)),
    motor: d.motor ? { ...d.motor, solid: remap(d.motor.solid) ?? d.motor.solid } : d.motor,
  };
};

export const linkNewSolid = (
  d: Diagram,
  aId: string,
  bId: string
): { diagram: Diagram; error: string | null } => {
  const a = d.joints.find((x) => x.id === aId);
  const b = d.joints.find((x) => x.id === bId);
  if (!a || !b || aId === bId) return { diagram: d, error: "Il faut deux liaisons différentes." };
  if ((a.sideA !== null && a.sideB !== null) || (b.sideA !== null && b.sideB !== null))
    return { diagram: d, error: "Cette liaison a déjà ses 2 solides — tire plutôt la liaison sur une barre (solide) existante pour l'y attacher." };
  const sid = uid();
  const solid: Solid = { id: sid, name: "Solide-" + sid.slice(0, 3), grounded: false, jointIds: [] };
  let out: Diagram = { ...d, solids: [...d.solids, solid] };
  out = assignJointToSolid(out, aId, sid);
  out = assignJointToSolid(out, bId, sid);
  return { diagram: out, error: null };
};

export const plantGround = (d: Diagram, at: Vec): Diagram => {
  const g = ensureGround(d);
  return {
    ...g,
    solids: g.solids.map((s) => (s.id === g.groundId ? { ...s, origin: [at[0], at[1]] } : s)),
  };
};

export const createSolidAt = (d: Diagram, at: Vec): { diagram: Diagram; solidId: string } => {
  const id = uid();
  const s: Solid = { id, name: "Solide-" + id.slice(0, 3), grounded: false, jointIds: [], origin: [at[0], at[1]] };
  return { diagram: { ...d, solids: [...d.solids, s] }, solidId: id };
};

export const createLinkedJoint = (
  d: Diagram,
  type: JointType,
  x: number,
  y: number,
  axisDeg: number,
  sideA: string,
  sideB: string
): { diagram: Diagram; jointId: string; error: string | null } => {
  if (sideA === sideB)
    return { diagram: d, jointId: "", error: "Les 2 clics tombent sur le même solide : une liaison relie deux solides différents." };
  if (!d.solids.find((s) => s.id === sideA) || !d.solids.find((s) => s.id === sideB))
    return { diagram: d, jointId: "", error: "Solide introuvable." };
  const id = uid();
  const j: JointNode = { id, type, x, y, axisDeg, sideA, sideB };
  return {
    diagram: {
      ...d,
      joints: [...d.joints, j],
      solids: d.solids.map((s) => (s.id === sideA || s.id === sideB ? { ...s, jointIds: s.jointIds.includes(id) ? s.jointIds : [...s.jointIds, id] } : s)),
    },
    jointId: id,
    error: null,
  };
};

export const sanitizeDiagram = (d: any): Diagram => ({
  solids: (d?.solids ?? []).map((s: any) => ({ ...s, jointIds: [...new Set<string>(s.jointIds ?? [])] })),
  joints: d?.joints ?? [],
  motor: d?.motor ?? null,
  groundId: d?.groundId ?? null,
});

export const removeJoint = (d: Diagram, jointId: string): Diagram => ({
  ...d,
  joints: d.joints.filter((x) => x.id !== jointId),
  solids: d.solids.map((s) => ({ ...s, jointIds: s.jointIds.filter((id) => id !== jointId) })),
});

export const removeSolid = (d: Diagram, solidId: string): Diagram => {
  const s = d.solids.find((x) => x.id === solidId);
  if (!s) return d;
  let out: Diagram = {
    ...d,
    solids: d.solids.filter((x) => x.id !== solidId),
    groundId: d.groundId === solidId ? null : d.groundId,
    motor: d.motor?.solid === solidId ? null : d.motor,
  };
  for (const jid of s.jointIds) {
    out = {
      ...out,
      joints: out.joints.map((j) =>
        j.id === jid
          ? { ...j, sideA: j.sideA === solidId ? null : j.sideA, sideB: j.sideB === solidId ? null : j.sideB }
          : j
      ),
    };
  }
  return out;
};

export const toBackendDiagram = (d: Diagram) => {
  const pointOf = new Map<string, string>();
  const bodies = d.solids
    .filter((s) => s.jointIds.length > 0)
    .map((s) => {
      const f = solidFrame(s, d);
      const js = s.jointIds.map((id) => d.joints.find((j) => j.id === id)).filter((j): j is JointNode => !!j);
      const points: Record<string, Vec> = {};
      js.forEach((j, i) => {
        pointOf.set(s.id + ":" + j.id, "J" + (i + 1));
        const c = Math.cos(-f.theta);
        const si = Math.sin(-f.theta);
        const dx = j.x - f.x;
        const dy = j.y - f.y;
        points["J" + (i + 1)] = [dx * c - dy * si, dx * si + dy * c];
      });
      return { id: s.id, name: s.name, grounded: s.grounded, x: f.x, y: f.y, theta: f.theta,
               mass: s.mass ?? 1.0, inertia: s.inertia ?? 0.0, points };
    });
  const joints = d.joints
    .filter((j) => j.sideA && j.sideB)
    .map((j) => ({
      node: j.id,
      type: j.type,
      a: j.sideA!,
      la: pointOf.get(j.sideA + ":" + j.id)!,
      b: j.sideB!,
      lb: pointOf.get(j.sideB + ":" + j.id)!,
      axisDeg: j.axisDeg,
      orient: j.orient ?? defaultOrient(j.type),
      v: j.v ?? 0.05,
      s0: j.s0 ?? 0,
      ratio: j.ratio ?? -1,
      rayon: j.rayon ?? 0.05,
    }));
  const motor = d.motor ? { body: d.motor.solid, omega: d.motor.omega, theta0: d.motor.theta0 } : null;
  const external_loads: { body: string; point: string; force: number[]; torque: number }[] = [];
  for (const s of d.solids) {
    if (!s.load || s.jointIds.length === 0) continue;
    const ptKey = s.load.point && pointOf.has(s.id + ":" + s.load.point) ? s.id + ":" + s.load.point : s.id + ":" + s.jointIds[0];
    external_loads.push({
      body: s.id,
      point: pointOf.get(ptKey) ?? "J1",
      force: [s.load.fx, s.load.fy],
      torque: s.load.M ?? 0,
    });
  }
  return { bodies, joints, motor, external_loads };
};
