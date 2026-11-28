import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import type { Project } from "../App";
import SvgPlot from "../components/SvgPlot";
import {
  Diagram,
  JointNode,
  JointType,
  Solid,
  Orient,
  Vec,
  assignJointSide,
  detachJointSide,
  defaultOrient,
  emptyDiagram,
  linkNewSolid,
  mergeSolidsAtFixed,
  plantGround,
  swapJointSides,
  removeJoint,
  removeSolid,
  sanitizeDiagram,
  solidFrame,
  toBackendDiagram,
  toWorldPoint,
  uid,
} from "../kinematics/model";
import { EXAMPLES, buildExample } from "../kinematics/examples";

const JOINT_LABEL: Record<JointType, string> = {
  revolute: "Pivot",
  prismatic: "Glissière",
  pivot_glissant: "Pivot glissant",
  appui_plan: "Appui plan",
  ponctuelle: "Ponctuelle",
  engrenage: "Engrenage",
  poulie_courroie: "Poulies + courroie",
  roue_cremaillere: "Roue-crémillère",
  fixed: "Encastrement",
  motor_linear: "Vérin (moteur linéaire)",
};
const SOLID_COLORS = ["#1f77b4", "#d62728", "#2ca02c", "#9467bd", "#ff7f0e", "#8c564b"];
const RED = "#c8413b";
const BUILD = "2026-11-28 23:58 (rail glissière au côté BÂTI + course complète, clic-outil puis clic-canevas, Solide visible, ↔ inverser A/B, fusion encastrement)";
const BLUE = "#1f6fb2";

type PalType = JointType | "bati" | "solid";
const PALETTE: { type: PalType; label: string; hint: string }[] = [
  { type: "bati", label: "Bâti", hint: "Pièce fixe (solide 0). Tire une ancre de liaison dessus pour l'y attacher." },
  { type: "solid", label: "Solide", hint: "Solide = polyligne : clique sur l'outil puis sur le canevas (ou glisse-dépose) pour poser un point solide, puis tire les ancres bleu/rouge des liaisons dessus. Deux solides reliés par un Encastrement = le même solide (bouton « fusionner » au panneau)." },
  { type: "revolute", label: "Pivot", hint: "1 rotation. Ancres : centre bleu (côté A) + anneau rouge (côté B)." },
  { type: "prismatic", label: "Glissière", hint: "1 translation, pas de rotation relative. Ancres : ligne d'axe bleue + bloc rouge. Axe réglable dans le panneau." },
  { type: "pivot_glissant", label: "Pivot glissant", hint: "Rotation + translation selon l'axe (bielle-manivelle). Symbole ISO : cercle sur la ligne d'axe. Ancres : centre bleu + cercle rouge." },
  { type: "appui_plan", label: "Appui plan", hint: "Contact plan : 1 contrainte en 2D (glissement + rotation libres). Deux traits parallèles." },
  { type: "ponctuelle", label: "Ponctuelle", hint: "Contact ponctuel : 1 contrainte en 2D. Cercle rouge sur ligne bleue." },
  { type: "engrenage", label: "Engrenage", hint: "Rapport de transmission i = θb/θa (négatif = extérieur). Chaque roue a aussi son pivot sur le bâti. Règle i dans le panneau." },
  { type: "poulie_courroie", label: "Poulies + courroie", hint: "Rapport i = θb/θa (positif = courroie ouverte). Chaque poulie a son pivot sur le bâti." },
  { type: "roue_cremaillere", label: "Roue-crémillère", hint: "Le pignon tourne (pivot sur le bâti), la crémillère coulisse (glissière sur le bâti) : s = r·θ. Règle r et l'axe dans le panneau." },
  { type: "fixed", label: "Encastrement", hint: "0 degré de liberté. Ancres : moitié bleue + moitié rouge." },
  { type: "motor_linear", label: "Vérin (moteur linéaire)", hint: "Glissière motrice : course imposée s = s0 + v·t. Dépose-le puis tire ses 2 ancres." },
];

const PalIcon = ({ type, orient }: { type: PalType; orient?: Orient }) => {
  const o = orient ?? defaultOrient(type as JointType);
  return (
  <svg viewBox="-20 -14 40 28" width={46} height={32}>
    {type === "solid" && (
      <rect x={-14} y={-4} width={28} height={8} rx={3} fill="#1f77b4" stroke="#0d3c61" strokeWidth={1.5} />
    )}
    {type === "bati" && (
      <g stroke="#888" strokeLinecap="round">
        <line x1={-18} y1={-5} x2={18} y2={-5} strokeWidth={2.5} />
        <path d="M -14 -5 L -18 5 M -6 -5 L -10 5 M 2 -5 L -2 5 M 10 -5 L 6 5 M 16 -5 L 12 5" strokeWidth={1.2} fill="none" />
      </g>
    )}
    {type === "revolute" && o === "Z" && (
      <g>
        <circle cx={0} cy={0} r={9} fill="#fff" stroke={RED} strokeWidth={2.5} />
        <circle cx={0} cy={0} r={3.5} fill={BLUE} />
      </g>
    )}
    {type === "revolute" && o !== "Z" && (
      <g>
        <line x1={-16} y1={0} x2={16} y2={0} stroke={BLUE} strokeWidth={2.5} />
        <line x1={-11} y1={-3} x2={-11} y2={3} stroke={BLUE} strokeWidth={2} />
        <line x1={11} y1={-3} x2={11} y2={3} stroke={BLUE} strokeWidth={2} />
        <rect x={-7} y={-4} width={14} height={8} fill="#fff" stroke={RED} strokeWidth={2.5} />
      </g>
    )}
    {type === "prismatic" && o === "Z" && (
      <g>
        <rect x={-8} y={-8} width={16} height={16} fill="#fff" stroke={RED} strokeWidth={2.5} />
        <path d="M -8 -8 L 8 8 M 8 -8 L -8 8" stroke={BLUE} strokeWidth={2} fill="none" />
      </g>
    )}
    {type === "prismatic" && o !== "Z" && (
      <g>
        <line x1={-18} y1={0} x2={18} y2={0} stroke={BLUE} strokeWidth={2.5} />
        <rect x={-8} y={-8} width={16} height={16} fill="#fff" stroke={RED} strokeWidth={2.5} />
      </g>
    )}
    {type === "pivot_glissant" && o === "Z" && (
      <g>
        <circle cx={0} cy={0} r={9} fill="#fff" stroke={RED} strokeWidth={2.5} />
        <circle cx={0} cy={0} r={3.5} fill={BLUE} />
      </g>
    )}
    {type === "pivot_glissant" && o !== "Z" && (
      <g>
        <line x1={-18} y1={0} x2={18} y2={0} stroke={BLUE} strokeWidth={2.5} />
        <circle cx={0} cy={0} r={8} fill="#fff" stroke={RED} strokeWidth={2.5} />
        <circle cx={0} cy={0} r={3} fill={BLUE} />
      </g>
    )}
    {type === "appui_plan" && (
      <g>
        <line x1={-16} y1={5} x2={16} y2={5} stroke={BLUE} strokeWidth={2.5} />
        <line x1={-16} y1={-5} x2={16} y2={-5} stroke={RED} strokeWidth={2.5} />
      </g>
    )}
    {type === "ponctuelle" && (
      <g>
        <line x1={-20} y1={0} x2={20} y2={0} stroke={BLUE} strokeWidth={2.5} />
        <circle cx={0} cy={-9} r={8} fill="#fff" stroke={RED} strokeWidth={2.5} />
      </g>
    )}
    {type === "fixed" && (
      <g>
        <rect x={-8} y={-8} width={8} height={16} fill={BLUE} />
        <rect x={0} y={-8} width={8} height={16} fill={RED} />
        <rect x={-8} y={-8} width={16} height={16} fill="none" stroke="#333" strokeWidth={1.5} />
      </g>
    )}
    {type === "engrenage" && o === "Z" && (
      <g>
        <circle cx={-9} cy={0} r={8} fill="#fff" stroke={BLUE} strokeWidth={2.5} />
        <circle cx={9} cy={0} r={8} fill="#fff" stroke={RED} strokeWidth={2.5} />
        <circle cx={-9} cy={0} r={2} fill={BLUE} />
        <circle cx={9} cy={0} r={2} fill={RED} />
      </g>
    )}
    {type === "engrenage" && o !== "Z" && (
      <g strokeWidth={2.5}>
        <line x1={-20} y1={0} x2={0} y2={0} stroke={BLUE} />
        <line x1={-20} y1={-4} x2={-20} y2={4} stroke={BLUE} strokeWidth={2} />
        <line x1={0} y1={0} x2={20} y2={0} stroke={RED} />
        <line x1={20} y1={-4} x2={20} y2={4} stroke={RED} strokeWidth={2} />
        <line x1={0} y1={-4} x2={0} y2={4} stroke="#333" strokeWidth={2} />
      </g>
    )}
    {type === "poulie_courroie" && (
      <g>
        <circle cx={-12} cy={0} r={6} fill="#fff" stroke={BLUE} strokeWidth={2.5} />
        <circle cx={12} cy={0} r={6} fill="#fff" stroke={RED} strokeWidth={2.5} />
        <line x1={-12} y1={-6} x2={12} y2={-6} stroke="#333" strokeWidth={1.5} />
        <line x1={-12} y1={6} x2={12} y2={6} stroke="#333" strokeWidth={1.5} />
      </g>
    )}
    {type === "roue_cremaillere" && (
      <g>
        <line x1={0} y1={-14} x2={0} y2={14} stroke={BLUE} strokeWidth={2.5} />
        <line x1={-4} y1={-14} x2={4} y2={-14} stroke={BLUE} strokeWidth={2} />
        <line x1={-4} y1={14} x2={4} y2={14} stroke={BLUE} strokeWidth={2} />
        <rect x={4} y={-7} width={16} height={14} fill="#fff" stroke={RED} strokeWidth={2.5} />
        <path d="M 8 7 L 8 11 M 12 7 L 12 11 M 16 7 L 16 11" stroke={RED} strokeWidth={1.5} fill="none" />
      </g>
    )}
    {type === "motor_linear" && o !== "Z" && (
      <g>
        <line x1={-16} y1={0} x2={18} y2={0} stroke="#2ca02c" strokeWidth={2.5} />
        <line x1={-20} y1={0} x2={-8} y2={0} stroke={RED} strokeWidth={2.5} />
        <rect x={-8} y={-8} width={16} height={16} fill="#e6f4e6" stroke={RED} strokeWidth={2.5} />
      </g>
    )}
    {type === "motor_linear" && o === "Z" && (
      <g>
        <rect x={-8} y={-8} width={16} height={16} fill="#e6f4e6" stroke={RED} strokeWidth={2.5} />
        <path d="M -8 -8 L 8 8 M 8 -8 L -8 8" stroke="#2ca02c" strokeWidth={2} fill="none" />
      </g>
    )}
  </svg>
  );
};

const distToSegment = (p: Vec, a: Vec, b: Vec): number => {
  const abx = b[0] - a[0];
  const aby = b[1] - a[1];
  const den = abx * abx + aby * aby;
  const t = den > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * abx + (p[1] - a[1]) * aby) / den)) : 0;
  return Math.hypot(p[0] - (a[0] + t * abx), p[1] - (a[1] + t * aby));
};

const snap = (w: Vec): Vec => [Math.round(w[0] / 0.005) * 0.005, Math.round(w[1] / 0.005) * 0.005];

export default function KinematicsEditor({ project, onBack }: { project: Project; onBack: () => void }) {
  const [diagram, setDiagram] = useState<Diagram>(emptyDiagram());
  const [sel, setSel] = useState<{ kind: "joint" | "solid"; id: string } | null>(null);
  const [view, setView] = useState({ s: 300, ox: 420, oy: 280 });
  const [msg, setMsg] = useState("");
  const [analysis, setAnalysis] = useState<any>(null);
  const [run, setRun] = useState<any>(null);
  const [frame, setFrame] = useState<number | null>(null);
  const [forceJoint, setForceJoint] = useState("");
  const [backendDiag, setBackendDiag] = useState<any>(null);
  const [dragTo, setDragTo] = useState<Vec | null>(null);
  const [palPos, setPalPos] = useState<{ cx: number; cy: number } | null>(null);
  const [armed, setArmed] = useState<PalType | null>(null);
  const [example, setExample] = useState("");
  const [orient, setOrient] = useState<Orient>("Z");
  const drag = useRef<
    | { kind: "joint"; jointId: string; side: "A" | "B"; moved: boolean }
    | { kind: "ground"; moved: boolean }
    | null
  >(null);
  const pan = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const palDragRef = useRef<PalType | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const timer = useRef<number | null>(null);
  const raf = useRef<number | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const orientRef = useRef(orient);
  orientRef.current = orient;

  const stopAnim = () => {
    if (raf.current) {
      cancelAnimationFrame(raf.current);
      raf.current = null;
    }
    setFrame(null);
  };

  useEffect(() => {
    stopAnim();
  }, [diagram]);

  useEffect(() => {
    api
      .diagrams(project.id)
      .then((list) => {
        const d = list.find((x: any) => x.domain === "kinematics");
        if (d?.data?.joints && d?.data?.solids) setDiagram(sanitizeDiagram(d.data));
      })
      .catch(() => {});
    return () => {
      if (timer.current) window.clearInterval(timer.current);
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [project.id]);

  useEffect(() => {
    if (raf.current) {
      cancelAnimationFrame(raf.current);
      raf.current = null;
    }
    if (run?.status === "done" && run.result?.ok) {
      const steps = run.result.t.length - 1;
      const period = run.result.period || 1;
      const start = performance.now();
      const loop = () => {
        const ph = (((performance.now() - start) / 1000) % period) / period;
        setFrame(Math.floor(ph * steps));
        raf.current = requestAnimationFrame(loop);
      };
      raf.current = requestAnimationFrame(loop);
    } else {
      setFrame(null);
    }
  }, [run?.status, run?.result?.ok]);

  const placePalItem = (t: PalType, w: Vec) => {
    if (t === "bati") {
      setDiagram((d) => plantGround(d, w));
      setMsg(`Bâti planté en (${w[0].toFixed(3)}, ${w[1].toFixed(3)}) — tire une ancre de liaison dessus pour l'y attacher.`);
    } else if (t === "solid") {
      const sid = uid();
      setDiagram((d) => ({ ...d, solids: [...d.solids, { id: sid, name: "Solide-" + sid.slice(0, 3), grounded: false, jointIds: [], origin: [w[0], w[1]] }] }));
      setSel({ kind: "solid", id: sid });
      setMsg("Solide créé (carré coloré) — tire les ancres bleu/rouge des liaisons dessus pour l'y relier.");
    } else {
      const id = uid();
      const o0 = orientRef.current;
      const j: JointNode = { id, type: t, x: w[0], y: w[1], axisDeg: o0 === "Y" ? 90 : 0, orient: o0, sideA: null, sideB: null, ...(t === "motor_linear" ? { v: 0.05, s0: 0 } : {}) };
      setDiagram((d) => ({ ...d, joints: [...d.joints, j] }));
      setSel({ kind: "joint", id });
      setMsg(`Liaison « ${JOINT_LABEL[t]} » posée en (${w[0].toFixed(3)}, ${w[1].toFixed(3)}) — tire ses 2 ancres (bleu A / rouge B) vers une autre liaison (crée la barre), le BÂTI ou une barre (attache ce côté).`);
    }
  };

  useEffect(() => {
    if (!palPos) return;
    const mv = (e: PointerEvent) => setPalPos({ cx: e.clientX, cy: e.clientY });
    const up = (e: PointerEvent) => {
      const rect = svgRef.current?.getBoundingClientRect();
      const t = palDragRef.current;
      if (rect && t && e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
        const v = viewRef.current;
        placePalItem(t, snap([((e.clientX - rect.left) - v.ox) / v.s, (v.oy - (e.clientY - rect.top)) / v.s]));
      } else if (t) {
        setArmed(t);
        setMsg(`Outil « ${PALETTE.find((p) => p.type === t)?.label ?? t} » sélectionné : clique maintenant sur le canevas pour le poser (Échap = annuler).`);
      }
      palDragRef.current = null;
      setPalPos(null);
    };
    window.addEventListener("pointermove", mv);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", mv);
      window.removeEventListener("pointerup", up);
    };
  }, [!!palPos]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setArmed(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);


  const toWorldXY = (e: { clientX: number; clientY: number }): Vec => {
    const rect = svgRef.current!.getBoundingClientRect();
    return [((e.clientX - rect.left) - view.ox) / view.s, (view.oy - (e.clientY - rect.top)) / view.s];
  };
  const sx = (x: number) => view.ox + x * view.s;
  const sy = (y: number) => view.oy - y * view.s;

  const anchorAtFrame = (j: JointNode, f: number | null): { pa: Vec; pb: Vec } => {
    if (f !== null && run?.result?.ok && backendDiag) {
      const bj = backendDiag.joints.find((x: any) => x.node === j.id);
      if (bj) {
        const ra = run.result.bodies.find((x: any) => x.id === bj.a);
        const rb = run.result.bodies.find((x: any) => x.id === bj.b);
        const qa = ra?.qs?.[f];
        const pa = ra?.points?.[bj.la];
        const qb = rb?.qs?.[f];
        const pb = rb?.points?.[bj.lb];
        if (qa && pa && qb && pb)
          return { pa: toWorldPoint(qa[0], qa[1], qa[2], pa), pb: toWorldPoint(qb[0], qb[1], qb[2], pb) };
      }
    }
    return { pa: [j.x, j.y], pb: [j.x, j.y] };
  };

  const jointAnchors = (j: JointNode): { pa: Vec; pb: Vec } => anchorAtFrame(j, frame);

  const railSideOf = (j: JointNode): "A" | "B" => {
    const gA = j.sideA ? !!diagram.solids.find((s) => s.id === j.sideA)?.grounded : false;
    const gB = j.sideB ? !!diagram.solids.find((s) => s.id === j.sideB)?.grounded : false;
    return gB && !gA ? "B" : "A";
  };

  const railExtent = (j: JointNode, rp: Vec): { lo: number; hi: number } => {
    const a = (j.axisDeg * Math.PI) / 180;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    let lo = -0.08;
    let hi = 0.08;
    if (run?.result?.ok && backendDiag) {
      const bj = backendDiag.joints.find((x: any) => x.node === j.id);
      if (bj) {
        const n = run.result.t.length;
        let L = Infinity;
        let H = -Infinity;
        for (let f = 0; f < n; f += Math.max(1, Math.floor(n / 80))) {
          const an = anchorAtFrame(j, f);
          for (const p of [an.pa, an.pb]) {
            const t = (p[0] - rp[0]) * ux + (p[1] - rp[1]) * uy;
            if (t < L) L = t;
            if (t > H) H = t;
          }
        }
        if (isFinite(L)) {
          lo = L - 0.04;
          hi = H + 0.04;
        }
      }
    }
    return { lo, hi };
  };

  const jointWorld = (j: JointNode): Vec => {
    const { pa, pb } = jointAnchors(j);
    const bj = backendDiag?.joints?.find((x: any) => x.node === j.id);
    if (bj && run?.result?.bodies) {
      const ga = !!run.result.bodies.find((x: any) => x.id === bj.a)?.grounded;
      const gb = !!run.result.bodies.find((x: any) => x.id === bj.b)?.grounded;
      if (gb && !ga) return pb;
      if (ga && !gb) return pa;
    }
    return pa;
  };

  const jointWorldFor = (j: JointNode, solidId: string): Vec => {
    const bj = backendDiag?.joints?.find((x: any) => x.node === j.id);
    const { pa, pb } = jointAnchors(j);
    if (bj && bj.a === solidId) return pa;
    if (bj && bj.b === solidId) return pb;
    return jointWorld(j);
  };

  const pickJoint = (w: Vec, exclude?: string): JointNode | null => {
    let best: JointNode | null = null;
    let bd = 0.08;
    for (const j of diagram.joints) {
      if (exclude && j.id === exclude) continue;
      const [wx, wy] = jointWorld(j);
      const d = Math.hypot(wx - w[0], wy - w[1]);
      if (d < bd) {
        best = j;
        bd = d;
      }
    }
    return best;
  };

  const pickSolid = (w: Vec): Solid | null => {
    let best: Solid | null = null;
    let bd = 0.05;
    for (const s of diagram.solids) {
      if (s.grounded) continue;
      if (s.origin) {
        const d = Math.hypot(w[0] - s.origin[0], w[1] - s.origin[1]);
        if (d < 0.08) {
          best = s;
          bd = d;
        }
      }
      const pts = s.jointIds.map((id) => jointWorld(diagram.joints.find((j) => j.id === id)!));
      for (let i = 0; i + 1 < pts.length; i++) {
        const d = distToSegment(w, pts[i], pts[i + 1]);
        if (d < bd) {
          best = s;
          bd = d;
        }
      }
      if (pts.length === 1) {
        const d = Math.hypot(pts[0][0] - w[0], pts[0][1] - w[1]);
        if (d < bd) {
          best = s;
          bd = d;
        }
      }
    }
    const g = diagram.groundId ? diagram.solids.find((s) => s.id === diagram.groundId) : null;
    if (g) {
      const f = solidFrame(g, diagram);
      let dg = distToSegment(w, [f.x - 0.15, f.y], [f.x + 0.15, f.y]);
      const gpts = g.jointIds.map((id) => jointWorld(diagram.joints.find((j) => j.id === id)!));
      for (let i = 0; i + 1 < gpts.length; i++) dg = Math.min(dg, distToSegment(w, gpts[i], gpts[i + 1]));
      const inRect = Math.abs(w[0] - f.x) <= 0.12 && Math.abs(w[1] - f.y) <= 0.12;
      if (dg < bd && dg < 0.05) return g;
      if (!best && inRect) return g;
      if (inRect && dg < 0.05 && bd >= 0.05) return g;
    }
    return best;
  };

  const solidColorOf = (id: string): string => {
    const i = diagram.solids.findIndex((s) => s.id === id);
    if (i < 0) return "#888";
    return diagram.solids[i].grounded ? "#888" : SOLID_COLORS[i % SOLID_COLORS.length];
  };

  const anchorHandles = (j: JointNode): { ha: Vec; hb: Vec } => {
    const { pa, pb } = jointAnchors(j);
    const s = view.s;
    if (Math.hypot(pa[0] - pb[0], pa[1] - pb[1]) * s < 10) return { ha: pa, hb: [pb[0] + 8 / s, pb[1] - 8 / s] };
    return { ha: pa, hb: pb };
  };

  const partOf = (j: JointNode, w: Vec): "A" | "B" => {
    const s = view.s;
    const { ha, hb } = anchorHandles(j);
    if (Math.hypot(w[0] - ha[0], w[1] - ha[1]) < 6 / s) return "A";
    if (Math.hypot(w[0] - hb[0], w[1] - hb[1]) < 6 / s) return "B";
    const [wx, wy] = jointWorld(j);
    const d = Math.hypot(w[0] - wx, w[1] - wy);
    if (j.type === "revolute") return d < 5 / s ? "A" : "B";
    if (j.type === "fixed") return w[0] < wx ? "A" : "B";
    const { pa, pb } = jointAnchors(j);
    const railSide = railSideOf(j);
    const blockSide: "A" | "B" = railSide === "A" ? "B" : "A";
    const rp = railSide === "A" ? pa : pb;
    const bp = railSide === "A" ? pb : pa;
    const ang = (j.axisDeg * Math.PI) / 180;
    const rel = [w[0] - rp[0], w[1] - rp[1]];
    const a = rel[0] * Math.cos(ang) + rel[1] * Math.sin(ang);
    const b = -rel[0] * Math.sin(ang) + rel[1] * Math.cos(ang);
    if (j.type === "engrenage") return a < 0 ? "A" : "B";
    if (j.type === "poulie_courroie") return Math.hypot(w[0] - pa[0], w[1] - pa[1]) < 7 / s ? "A" : "B";
    if (j.type === "roue_cremaillere") return Math.hypot(w[0] - pb[0], w[1] - pb[1]) < 10 / s ? "B" : "A";
    if (j.type === "appui_plan") return b > 0 ? "A" : "B";
    if (j.type === "pivot_glissant" || j.type === "ponctuelle")
      return Math.hypot(w[0] - bp[0], w[1] - bp[1]) < 9 / s ? blockSide : railSide;
    if (Math.hypot(w[0] - bp[0], w[1] - bp[1]) < 9 / s) return blockSide;
    if (Math.abs(b) < 4 / s && a > -24 / s && a < 24 / s) return railSide;
    return railSide;
  };

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const w = toWorldXY(e);
    const j = pickJoint(w);
    if (j) {
      drag.current = { kind: "joint", jointId: j.id, side: partOf(j, w), moved: false };
      setSel({ kind: "joint", id: j.id });
      return;
    }
    const s = pickSolid(w);
    if (s) {
      setSel({ kind: "solid", id: s.id });
      if (s.grounded) drag.current = { kind: "ground", moved: false };
      return;
    }
    if (armed) {
      placePalItem(armed, snap(w));
      setArmed(null);
      return;
    }
    pan.current = { x: e.clientX, y: e.clientY, ox: view.ox, oy: view.oy };
  };

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const w = toWorldXY(e);
    const dr = drag.current;
    if (dr && dr.kind === "joint") {
      const j = diagram.joints.find((x) => x.id === dr.jointId);
      if (!j) return;
      if (Math.hypot(w[0] - j.x, w[1] - j.y) > 0.02) dr.moved = true;
      if (dr.moved) setDragTo(w);
    } else if (dr && dr.kind === "ground") {
      const g = diagram.groundId ? diagram.solids.find((s) => s.id === diagram.groundId) : null;
      if (g) {
        const f = solidFrame(g, diagram);
        if (Math.hypot(w[0] - f.x, w[1] - f.y) > 0.02) {
          dr.moved = true;
          setDiagram((d) => plantGround(d, snap(w)));
        }
      }
    } else if (pan.current) {
      setView((v) => ({
        ...v,
        ox: pan.current!.ox + (e.clientX - pan.current!.x),
        oy: pan.current!.oy + (e.clientY - pan.current!.y),
      }));
    }
  };

  const onUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const w = toWorldXY(e);
    const dr = drag.current;
    drag.current = null;
    setDragTo(null);
    if (dr && dr.kind === "ground") {
      const j2 = pickJoint(w);
      if (j2 && diagram.groundId) {
        const j = diagram.joints.find((x) => x.id === j2.id);
        if (j) {
          if (j.sideA && j.sideB) {
            setMsg("Cette liaison a déjà ses 2 solides.");
          } else {
            const freeSide = j.sideA === null ? "A" : "B";
            setDiagram((d) => assignJointSide(d, j2.id, d.groundId!, freeSide));
            setMsg(`Ancre ${freeSide === "A" ? "bleue" : "rouge"} attachée au BÂTI.`);
          }
        }
      } else if (dr.moved) {
        setMsg("Bâti déplacé — tire une liaison dessus pour l'y attacher.");
      }
      pan.current = null;
      return;
    }
    if (dr && dr.kind === "joint") {
      const id = dr.jointId;
      const side = dr.side;
      const moved = dr.moved;
      const j = diagram.joints.find((x) => x.id === id);
      if (!j || !moved) {
        pan.current = null;
        return;
      }
      const j2 = pickJoint(w, id);
      if (j2) {
        const res = linkNewSolid(diagram, id, j2.id);
        if (!res.error) {
          setDiagram(res.diagram);
          const sid = res.diagram.solids[res.diagram.solids.length - 1].id;
          setSel({ kind: "solid", id: sid });
          setMsg(`Solide « ${res.diagram.solids.find((s) => s.id === sid)?.name} » créé : barre entre les 2 liaisons.`);
          return;
        }
        const s2 = pickSolid(w);
        if (s2 && !(j.sideA && j.sideB)) {
          const freeSide = side === "A" && j.sideA === null ? "A" : side === "B" && j.sideB === null ? "B" : j.sideA === null ? "A" : "B";
          setDiagram((d) => assignJointSide(d, id, s2.id, freeSide));
          setMsg(`Ancre ${freeSide === "A" ? "bleue" : "rouge"} attachée à « ${s2.name} »${s2.grounded ? " (bâti)" : ""} (l'autre liaison avait déjà ses 2 solides).`);
          return;
        }
        setMsg(res.error);
        return;
      }
      const s = pickSolid(w);
      if (s) {
        if (j.sideA && j.sideB) {
          setMsg("Cette liaison a déjà ses 2 solides — tu ne peux plus l'attacher ailleurs.");
          return;
        }
        const freeSide = side === "A" && j.sideA === null ? "A" : side === "B" && j.sideB === null ? "B" : j.sideA === null ? "A" : "B";
        setDiagram((d) => assignJointSide(d, id, s.id, freeSide));
        setMsg(`Ancre ${freeSide === "A" ? "bleue" : "rouge"} attachée à « ${s.name} »${s.grounded ? " (bâti)" : ""}.`);
        return;
      }
      if (j.sideA && j.sideB) {
        const ws = snap(w);
        setDiagram((d) => ({
          ...d,
          joints: d.joints.map((x) => (x.id === id ? { ...x, x: ws[0], y: ws[1] } : x)),
        }));
        return;
      }
      setMsg("⚠ Cette liaison a une ancre non attachée : tire l'ancre bleue/rouge sur le BÂTI ou une barre (la liaison n'a pas été déplacée).");
      return;
    }
    pan.current = null;
  };

  const selJoint = sel?.kind === "joint" ? diagram.joints.find((j) => j.id === sel.id) : null;
  const selSolid = sel?.kind === "solid" ? diagram.solids.find((s) => s.id === sel.id) : null;
  const dj = drag.current && drag.current.kind === "joint" ? drag.current : null;

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(diagram, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${project.name}-schema-cinematique.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg("Schéma exporté en JSON (fichier téléchargé).");
  };

  const importJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        setDiagram(sanitizeDiagram(JSON.parse(String(r.result))));
        setSel(null);
        setMsg("Schéma importé.");
      } catch (err) {
        setMsg("JSON invalide : " + String(err));
      }
    };
    r.readAsText(f);
    e.target.value = "";
  };

  const save = async () => {
    try {
      await api.saveDiagram(project.id, "kinematics", diagram);
      setMsg("Schéma enregistré.");
    } catch (e) {
      setMsg(String(e));
    }
  };

  const orphanJoints = diagram.joints.filter((j) => !j.sideA || !j.sideB);

  const analyze = async () => {
    try {
      const bd = toBackendDiagram(diagram);
      setAnalysis(await api.analyze(project.id, "kinematics", bd));
      setMsg(
        orphanJoints.length
          ? `⚠ ${orphanJoints.length} liaison(s) non attachée(s) (${orphanJoints.map((j) => j.id.slice(0, 5)).join(", ")}) : tire chaque ancre bleue/rouge sur un solide.`
          : ""
      );
    } catch (e) {
      setMsg(String(e));
    }
  };

  const startRun = async (mode: "dynamics" | "statics") => {
    setMsg("");
    setRun(null);
    setAnalysis(null);
    if (orphanJoints.length) {
      setMsg(`⚠ Simulation bloquée : ${orphanJoints.length} liaison(s) non attachée(s) (${orphanJoints.map((j) => j.id.slice(0, 5)).join(", ")}). Tire chaque ancre bleue/rouge sur le BÂTI ou une barre.`);
      return;
    }
    try {
      const bd = toBackendDiagram(diagram);
      setBackendDiag(bd);
      const r = await api.createRun(project.id, "kinematics", { diagram: bd, steps: 240, mode });
      setRun(r);
      if (timer.current) window.clearInterval(timer.current);
      timer.current = window.setInterval(async () => {
        const cur = await api.run(r.id);
        setRun(cur);
        if (cur.status === "done" || cur.status === "error") {
          if (timer.current) window.clearInterval(timer.current);
        }
      }, 400);
    } catch (e) {
      setMsg(String(e));
    }
  };

  const simulate = () => startRun("dynamics");
  const statics = () => startRun("statics");

  const motorThetaSeries = () => {
    if (!run?.result?.ok || !diagram.motor) return null;
    const rb = run.result.bodies.find((x: any) => x.id === diagram.motor!.solid);
    if (!rb) return null;
    return { x: run.result.t, y: rb.qs.map((q: number[]) => q[2]) };
  };

  const jointForceSeries = () => {
    const js = run?.result?.joint_series?.[forceJoint];
    if (!js) return null;
    return {
      x: run.result.t,
      y: js.map((r: any) =>
        r.kind === "revolute" || r.kind === "fixed" ? Math.hypot(r.fx, r.fy) : Math.abs(r.F ?? r.torque ?? 0)
      ),
    };
  };

  useEffect(() => {
    if (run?.status === "done" && run.result?.ok && run.result.joint_series) {
      const keys = Object.keys(run.result.joint_series);
      if (keys.length && !keys.includes(forceJoint)) setForceJoint(keys[0]);
    }
  }, [run?.status, run?.result?.ok]);

  const inputStyle = { width: 90, padding: 4 };

  const motorSideId = selJoint ? (selJoint.sideA && selJoint.sideA !== diagram.groundId ? selJoint.sideA : selJoint.sideB) : null;
  const motorSide = motorSideId ? diagram.solids.find((s) => s.id === motorSideId) : null;

  const jointIcon = (j: JointNode, an: { pa: Vec; pb: Vec }, selJ: boolean) => {
    const colA = j.sideA ? solidColorOf(j.sideA) : BLUE;
    const colB = j.sideB ? solidColorOf(j.sideB) : RED;
    const [wx, wy] = jointWorld(j);
    const X = sx(wx);
    const Y = sy(wy);
    const AX = sx(an.pa[0]);
    const AY = sy(an.pa[1]);
    const OX = sx(an.pb[0]);
    const OY = sy(an.pb[1]);
    const MX = (AX + OX) / 2;
    const MY = (AY + OY) / 2;
    const railSide = railSideOf(j);
    const blockSide: "A" | "B" = railSide === "A" ? "B" : "A";
    const rp = railSide === "A" ? an.pa : an.pb;
    const bp = railSide === "A" ? an.pb : an.pa;
    const RX = sx(rp[0]);
    const RY = sy(rp[1]);
    const BX = sx(bp[0]);
    const BY = sy(bp[1]);
    const lineCol = railSide === "A" ? colA : colB;
    const blockCol = blockSide === "A" ? colA : colB;
    const ext = railExtent(j, rp);
    const LX = RX + ext.lo * view.s;
    const LX2 = RX + ext.hi * view.s;
    const LY = RY;
    const o = j.orient ?? defaultOrient(j.type);
    const ring = selJ && <circle cx={X} cy={Y} r={15} fill="none" stroke="#555" strokeWidth={1.5} strokeDasharray="3 3" />;
    if (j.type === "revolute") {
      if (o === "Z")
        return (
          <g key={j.id}>
            {ring}
            <circle cx={X} cy={Y} r={8} fill="#fff" stroke={colB} strokeWidth={selJ ? 3.5 : 3} />
            <circle cx={X} cy={Y} r={3.5} fill={colA} />
          </g>
        );
      return (
        <g key={j.id} transform={`rotate(${-j.axisDeg} ${X} ${Y})`}>
          {ring}
          <line x1={X - 15} y1={Y} x2={X + 15} y2={Y} stroke={colA} strokeWidth={2.5} />
          <line x1={X - 10} y1={Y - 3} x2={X - 10} y2={Y + 3} stroke={colA} strokeWidth={2} />
          <line x1={X + 10} y1={Y - 3} x2={X + 10} y2={Y + 3} stroke={colA} strokeWidth={2} />
          <rect x={X - 8} y={Y - 4.5} width={16} height={9} fill="#fff" stroke={colB} strokeWidth={selJ ? 3 : 2.5} />
        </g>
      );
    }
    if (j.type === "fixed")
      return (
        <g key={j.id}>
          {selJ && <rect x={X - 12} y={Y - 12} width={24} height={24} fill="none" stroke="#555" strokeWidth={1.5} strokeDasharray="3 3" />}
          <rect x={X - 8} y={Y - 8} width={8} height={16} fill={colA} />
          <rect x={X} y={Y - 8} width={8} height={16} fill={colB} />
          <rect x={X - 8} y={Y - 8} width={16} height={16} fill="none" stroke="#333" strokeWidth={1.5} />
        </g>
      );
    if (j.type === "engrenage") {
      if (o === "Z")
        return (
          <g key={j.id}>
            {selJ && <circle cx={MX} cy={MY} r={15} fill="none" stroke="#555" strokeWidth={1.5} strokeDasharray="3 3" />}
            <circle cx={AX} cy={AY} r={8} fill="#fff" stroke={colA} strokeWidth={selJ ? 3 : 2.5} />
            <circle cx={OX} cy={OY} r={8} fill="#fff" stroke={colB} strokeWidth={selJ ? 3 : 2.5} />
            <circle cx={AX} cy={AY} r={1.8} fill={colA} />
            <circle cx={OX} cy={OY} r={1.8} fill={colB} />
          </g>
        );
      return (
        <g key={j.id}>
          {ring}
          <line x1={X - 20} y1={Y} x2={X} y2={Y} stroke={colA} strokeWidth={3} />
          <line x1={X - 20} y1={Y - 4} x2={X - 20} y2={Y + 4} stroke={colA} strokeWidth={2} />
          <line x1={X} y1={Y} x2={X + 20} y2={Y} stroke={colB} strokeWidth={3} />
          <line x1={X + 20} y1={Y - 4} x2={X + 20} y2={Y + 4} stroke={colB} strokeWidth={2} />
          <line x1={X} y1={Y - 4} x2={X} y2={Y + 4} stroke="#333" strokeWidth={2} />
        </g>
      );
    }
    if (j.type === "poulie_courroie")
      return (
        <g key={j.id}>
          {selJ && <circle cx={MX} cy={MY} r={16} fill="none" stroke="#555" strokeWidth={1.5} strokeDasharray="3 3" />}
          <circle cx={AX} cy={AY} r={6} fill="#fff" stroke={colA} strokeWidth={selJ ? 3 : 2.5} />
          <circle cx={OX} cy={OY} r={6} fill="#fff" stroke={colB} strokeWidth={selJ ? 3 : 2.5} />
          <line x1={AX} y1={AY - 6} x2={OX} y2={OY - 6} stroke="#333" strokeWidth={1.5} />
          <line x1={AX} y1={AY + 6} x2={OX} y2={OY + 6} stroke="#333" strokeWidth={1.5} />
        </g>
      );
    if (j.type === "roue_cremaillere")
      return (
        <g key={j.id} transform={`rotate(${-j.axisDeg} ${AX} ${AY})`}>
          {selJ && <circle cx={AX} cy={AY} r={16} fill="none" stroke="#555" strokeWidth={1.5} strokeDasharray="3 3" />}
          <line x1={AX} y1={AY - 14} x2={AX} y2={AY + 14} stroke={colA} strokeWidth={selJ ? 3 : 2.5} />
          <line x1={AX - 4} y1={AY - 14} x2={AX + 4} y2={AY - 14} stroke={colA} strokeWidth={2} />
          <line x1={AX - 4} y1={AY + 14} x2={AX + 4} y2={AY + 14} stroke={colA} strokeWidth={2} />
          <rect x={OX - 9} y={OY - 7} width={18} height={14} fill="#fff" stroke={colB} strokeWidth={selJ ? 3 : 2.5} transform={`rotate(${-j.axisDeg} ${OX} ${OY})`} />
          <path d={`M ${OX - 4} ${OY + 7} L ${OX - 4} ${OY + 11} M ${OX} ${OY + 7} L ${OX} ${OY + 11} M ${OX + 4} ${OY + 7} L ${OX + 4} ${OY + 11}`} stroke={colB} strokeWidth={1.5} fill="none" transform={`rotate(${-j.axisDeg} ${OX} ${OY})`} />
        </g>
      );
    if (o === "Z")
      return (
        <g key={j.id}>
          {ring}
          <rect x={X - 8} y={Y - 8} width={16} height={16} fill={j.type === "motor_linear" ? "#e6f4e6" : "#fff"} stroke={colB} strokeWidth={selJ ? 3.5 : 3} />
          {j.type === "pivot_glissant" ? (
            <circle cx={X} cy={Y} r={3.5} fill={colA} />
          ) : (
            <path d={`M ${X - 8} ${Y - 8} L ${X + 8} ${Y + 8} M ${X + 8} ${Y - 8} L ${X - 8} ${Y + 8}`} stroke={colA} strokeWidth={2} fill="none" />
          )}
        </g>
      );
    return (
      <g key={j.id} transform={`rotate(${-j.axisDeg} ${RX} ${RY})`}>
        {selJ && <circle cx={RX} cy={RY} r={15} fill="none" stroke="#555" strokeWidth={1.5} strokeDasharray="3 3" />}
        {j.type === "pivot_glissant" ? (
          <>
            <line x1={LX} y1={LY} x2={LX2} y2={LY} stroke={lineCol} strokeWidth={selJ ? 3 : 2.5} />
            <circle cx={BX} cy={BY} r={8} fill="#fff" stroke={blockCol} strokeWidth={selJ ? 3.5 : 3} />
            <circle cx={BX} cy={BY} r={3} fill={lineCol} />
          </>
        ) : j.type === "appui_plan" ? (
          <>
            <line x1={AX - 16} y1={AY + 5} x2={AX + 16} y2={AY + 5} stroke={colA} strokeWidth={selJ ? 3.5 : 3} />
            <line x1={OX - 16} y1={OY - 5} x2={OX + 16} y2={OY - 5} stroke={colB} strokeWidth={selJ ? 3.5 : 3} />
          </>
        ) : j.type === "ponctuelle" ? (
          <>
            <line x1={LX} y1={LY} x2={LX2} y2={LY} stroke={lineCol} strokeWidth={selJ ? 3 : 2.5} />
            <circle cx={BX} cy={BY - 9} r={8} fill="#fff" stroke={blockCol} strokeWidth={selJ ? 3.5 : 3} />
          </>
        ) : (
          <>
            <rect x={BX - 8} y={BY - 8} width={16} height={16} fill={j.type === "motor_linear" ? "#e6f4e6" : "#fff"} stroke={blockCol} strokeWidth={selJ ? 3.5 : 3} />
            <line x1={LX} y1={LY} x2={LX2} y2={LY} stroke={j.type === "motor_linear" ? "#2ca02c" : lineCol} strokeWidth={selJ ? 3 : 2.5} />
          </>
        )}
      </g>
    );
  };

  return (
    <div style={{ fontFamily: "sans-serif", padding: 12 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <button onClick={onBack}>← projets</button>
        <h2 style={{ margin: 0 }}>{project.name}</h2>
        <button onClick={save}>Enregistrer</button>
        <button onClick={analyze}>Analyser (m, h)</button>
        <button onClick={simulate} disabled={!!run && (run.status === "running" || run.status === "queued")}>
          ▶ Simuler (dynamique)
        </button>
        <button onClick={statics} disabled={!!run && (run.status === "running" || run.status === "queued")}>
          ⚖ Statique
        </button>
        {frame !== null && <button onClick={stopAnim}>⏹ Arrêter l'animation</button>}
        <button onClick={() => setView((v) => ({ ...v, s: Math.min(3000, v.s * 1.2) }))}>Zoom +</button>
        <button onClick={() => setView((v) => ({ ...v, s: Math.max(50, v.s / 1.2) }))}>Zoom −</button>
        <select value={example} onChange={(e) => setExample(e.target.value)}>
          <option value="">Exemples…</option>
          {EXAMPLES.map((ex) => (
            <option key={ex.id} value={ex.id}>{ex.label}</option>
          ))}
        </select>
        <button
          disabled={!example}
          onClick={() => {
            if (!example) return;
            setDiagram(buildExample(example));
            setSel(null);
            setMsg(`Exemple « ${EXAMPLES.find((e) => e.id === example)?.label} » chargé — « Analyser (m, h) » puis « ▶ Simuler » pour vérifier.`);
          }}
        >
          Charger l'exemple
        </button>
        <button onClick={exportJson}>Exporter JSON</button>
        <label style={{ border: "1px solid #bbb", borderRadius: 4, padding: "4px 8px", cursor: "pointer", background: "#fff" }}>
          Importer JSON
          <input type="file" accept="application/json,.json" onChange={importJson} style={{ display: "none" }} />
        </label>
        {msg && <span style={{ color: "#1f77b4" }}>{msg}</span>}
        <span style={{ color: "#999", fontSize: 11 }}>build {BUILD}</span>
        {run && <span>Run #{run.id} : <strong>{run.status}</strong></span>}
      </div>

      <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, width: 210 }}>
          <div style={{ fontSize: 13, fontWeight: "bold" }}>Palette (glisser-déposer, ou cliquer l'outil puis cliquer le canevas)</div>
          <div style={{ display: "flex", gap: 4, alignItems: "center", fontSize: 12 }}>
            Orientation du prochain dépôt :
            {(["X", "Y", "Z"] as Orient[]).map((o) => (
              <button
                key={o}
                onClick={() => setOrient(o)}
                title={o === "Z" ? "Axe perpendiculaire à l'écran (vue de face)" : `Axe dans le plan, selon ${o}`}
                style={{ border: "1px solid #999", borderRadius: 3, padding: "2px 9px", cursor: "pointer", background: orient === o ? "#cfe3ff" : "#fff", fontWeight: orient === o ? "bold" : "normal" }}
              >
                {o}
              </button>
            ))}
          </div>
          {PALETTE.map((t) => (
            <div
              key={t.type}
              title={t.hint}
              onPointerDown={(e) => {
                e.preventDefault();
                palDragRef.current = t.type;
                setPalPos({ cx: e.clientX, cy: e.clientY });
              }}
              style={{
                display: "flex",
                gap: 8,
                alignItems: "center",
                padding: "4px 8px",
                background: armed === t.type ? "#cfe3ff" : "#fff",
                border: armed === t.type ? "2px solid #1f6fb2" : "1px solid #bbb",
                borderRadius: 6,
                cursor: "grab",
                userSelect: "none",
              }}
            >
              <PalIcon type={t.type} orient={orient} />
              <span style={{ fontSize: 13 }}>{t.label}</span>
            </div>
          ))}
          <div style={{ marginTop: 8, fontSize: 12, color: "#555" }}>
            <div><strong>Méthode :</strong> glisser-déposer, <strong>ou cliquer l'outil puis cliquer le canevas</strong>.</div>
            <div>1) poser le <strong>BÂTI</strong>,</div>
            <div>2) poser des <strong>liaisons</strong> (le centre se pose à l'endroit du clic),</div>
            <div>3) chaque liaison a <strong>2 ancres toujours visibles</strong> :</div>
            <div><span style={{ color: BLUE }}>● bleu = côté A</span>, <span style={{ color: RED }}>● rouge = côté B</span></div>
            <div>tirer une ancre vers une autre liaison → crée la barre (solide),</div>
            <div>tirer une ancre vers le BÂTI ou une barre → attache ce côté,</div>
            <div>tirer la liaison complète sur le vide → la déplacer,</div>
            <div>4) <strong>Solide</strong> = polyligne : poser un point solide, puis y tirer les ancres des liaisons ; 2 solides reliés par un <strong>Encastrement</strong> = le même solide (bouton « fusionner » au panneau de l'encastrement),</div>
            <div>5) à l'animation chaque partie du symbole suit SON solide : glissière → le <strong>rail (ligne, sur toute la course) est du côté BÂTI</strong>, le bloc coulisse ; pivot : A = centre, B = anneau ; « ↔ inverser A/B » pour changer, « ✕ détacher A/B » pour rattacher ailleurs,</div>
            <div>6) clic sur une liaison / un solide → panneau de réglages.</div>
            <div style={{ marginTop: 4 }}>Liaisons : Pivot, Glissière, Pivot glissant, Appui plan, Ponctuelle, Engrenage, Poulies+courroie, Roue-crémillère, Encastrement, Vérin.</div>
            <div style={{ marginTop: 4 }}>Symboles NF EN ISO 3952, axe dans le plan XY (comme schéma-cinématique.com).</div>
          </div>
        </div>


        <svg
          ref={svgRef}
          width={840}
          height={520}
          style={{ border: "1px solid #999", background: "#fafafa", touchAction: "none", cursor: armed ? "crosshair" : undefined }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
        >
          <line x1={0} y1={sy(0)} x2={840} y2={sy(0)} stroke="#ddd" />
          <line x1={sx(0)} y1={0} x2={sx(0)} y2={520} stroke="#ddd" />
          {diagram.groundId && (() => {
            const g = diagram.solids.find((s) => s.id === diagram.groundId);
            if (!g) return null;
            const f = solidFrame(g, diagram);
            const X = sx(f.x);
            const Y = sy(f.y);
            const x0 = sx(f.x - 0.15);
            const x1 = sx(f.x + 0.15);
            return (
              <g stroke="#888" strokeLinecap="round">
                <line x1={x0} y1={Y} x2={x1} y2={Y} strokeWidth={2.5} />
                <line x1={X} y1={Y} x2={X} y2={Y - 0.08 * view.s} strokeWidth={2.5} />
                {Array.from({ length: 8 }).map((_, i) => {
                  const hx = x0 + ((i + 0.5) / 8) * (x1 - x0);
                  return <line key={i} x1={hx} y1={Y} x2={hx - 0.03 * view.s} y2={Y + 0.05 * view.s} strokeWidth={1.2} />;
                })}
                <text x={X} y={Y - 0.1 * view.s} textAnchor="middle" fontSize={12} fill="#888" fontWeight="bold">BÂTI</text>
              </g>
            );
          })()}
          {diagram.solids.map((s, i) => {
            const pts = s.jointIds.map((id) => jointWorldFor(diagram.joints.find((j) => j.id === id)!, s.id));
            const color = s.grounded ? "#888" : SOLID_COLORS[i % SOLID_COLORS.length];
            const selS = sel?.kind === "solid" && sel.id === s.id;
            const label: Vec = pts.length ? pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0] as Vec) : s.origin ?? [0, 0];
            const segs: Vec[][] = [];
            if (pts.length > 1) segs.push(pts);
            else if (pts.length === 1 && s.origin) segs.push([[s.origin[0], s.origin[1]], pts[0]]);
            return (
              <g key={s.id}>
                {segs.map((sg, k) => (
                  <polyline
                    key={k}
                    points={sg.map((p) => `${sx(p[0])},${sy(p[1])}`).join(" ")}
                    fill="none"
                    stroke={color}
                    strokeWidth={selS ? 7 : 4}
                    strokeOpacity={s.grounded ? 0.5 : 0.8}
                  />
                ))}
                {!s.grounded && pts.length === 0 && s.origin && (
                  <rect x={sx(s.origin[0]) - 5} y={sy(s.origin[1]) - 5} width={10} height={10} fill={color} stroke="#fff" strokeWidth={1.5} style={{ cursor: "grab" }} />
                )}
                {pts.map((p, k) => (
                  <circle key={k} cx={sx(p[0])} cy={sy(p[1])} r={3} fill={color} />
                ))}
                <text x={sx(label[0])} y={sy(label[1]) - 10} textAnchor="middle" fontSize={13} fill={color} fontWeight="bold">
                  {s.name}
                  {diagram.motor?.solid === s.id ? "  ω" : ""}
                </text>
              </g>
            );
          })}
          {dragTo && dj && (() => {
            const j = diagram.joints.find((x) => x.id === dj.jointId);
            if (!j) return null;
            const an = jointAnchors(j);
            const from = dj.side === "A" ? an.pa : an.pb;
            return <line x1={sx(from[0])} y1={sy(from[1])} x2={sx(dragTo[0])} y2={sy(dragTo[1])} stroke={RED} strokeWidth={2} strokeDasharray="5 4" />;
          })()}
          {diagram.joints.map((j) => {
            const an = jointAnchors(j);
            const { ha, hb } = anchorHandles(j);
            return (
              <g key={j.id}>
                {jointIcon(j, an, sel?.kind === "joint" && sel.id === j.id)}
                <circle cx={sx(ha[0])} cy={sy(ha[1])} r={4.5} fill={BLUE} stroke="#fff" strokeWidth={1.2} style={{ cursor: "grab" }} />
                <circle cx={sx(hb[0])} cy={sy(hb[1])} r={4.5} fill={RED} stroke="#fff" strokeWidth={1.2} style={{ cursor: "grab" }} />
              </g>
            );
          })}
        </svg>

        <div style={{ width: 270, border: "1px solid #ccc", borderRadius: 6, padding: 10, fontSize: 13, height: "fit-content" }}>
          <h3 style={{ marginTop: 0 }}>Propriétés</h3>
          {selJoint && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div><strong>{JOINT_LABEL[selJoint.type]}</strong> ({selJoint.id.slice(0, 5)})</div>
              <label>x (m) <input style={inputStyle} type="number" step={0.005} value={+selJoint.x.toFixed(4)} onChange={(e) => setDiagram((d) => ({ ...d, joints: d.joints.map((j) => (j.id === selJoint.id ? { ...j, x: parseFloat(e.target.value) || 0 } : j)) }))} /></label>
              <label>y (m) <input style={inputStyle} type="number" step={0.005} value={+selJoint.y.toFixed(4)} onChange={(e) => setDiagram((d) => ({ ...d, joints: d.joints.map((j) => (j.id === selJoint.id ? { ...j, y: parseFloat(e.target.value) || 0 } : j)) }))} /></label>
              {(selJoint.type === "prismatic" || selJoint.type === "pivot_glissant" || selJoint.type === "appui_plan" || selJoint.type === "ponctuelle" || selJoint.type === "roue_cremaillere" || selJoint.type === "motor_linear") && (
                <label>axe (°) <input style={inputStyle} type="number" value={selJoint.axisDeg} onChange={(e) => setDiagram((d) => ({ ...d, joints: d.joints.map((j) => (j.id === selJoint.id ? { ...j, axisDeg: parseFloat(e.target.value) || 0 } : j)) }))} /></label>
              )}
              {selJoint.type === "motor_linear" && (
                <>
                  <label>v (m/s) <input style={inputStyle} type="number" step={0.01} value={selJoint.v ?? 0.05} onChange={(e) => setDiagram((d) => ({ ...d, joints: d.joints.map((j) => (j.id === selJoint.id ? { ...j, v: parseFloat(e.target.value) || 0 } : j)) }))} /></label>
                  <label>s0 (m) <input style={inputStyle} type="number" step={0.01} value={selJoint.s0 ?? 0} onChange={(e) => setDiagram((d) => ({ ...d, joints: d.joints.map((j) => (j.id === selJoint.id ? { ...j, s0: parseFloat(e.target.value) || 0 } : j)) }))} /></label>
                </>
              )}
              {(selJoint.type === "engrenage" || selJoint.type === "poulie_courroie") && (
                <label>rapport i = θb/θa <input style={inputStyle} type="number" step={0.1} value={selJoint.ratio ?? -1} onChange={(e) => setDiagram((d) => ({ ...d, joints: d.joints.map((j) => (j.id === selJoint.id ? { ...j, ratio: parseFloat(e.target.value) || 0 } : j)) }))} /></label>
              )}
              {selJoint.type === "roue_cremaillere" && (
                <label>rayon pignon r (m) <input style={inputStyle} type="number" step={0.005} value={selJoint.rayon ?? 0.05} onChange={(e) => setDiagram((d) => ({ ...d, joints: d.joints.map((j) => (j.id === selJoint.id ? { ...j, rayon: parseFloat(e.target.value) || 0 } : j)) }))} /></label>
              )}
              <div style={{ color: "#777" }}>
                solides : {solidName(selJoint.sideA)} ↔ {solidName(selJoint.sideB)}
              </div>
              <div style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12 }}>
                <span style={{ color: BLUE }}>● A : {solidName(selJoint.sideA)}</span>
                {selJoint.sideA && <button onClick={() => setDiagram((d) => detachJointSide(d, selJoint.id, "A"))}>✕ détacher A</button>}
                <span style={{ color: RED }}>● B : {solidName(selJoint.sideB)}</span>
                {selJoint.sideB && <button onClick={() => setDiagram((d) => detachJointSide(d, selJoint.id, "B"))}>✕ détacher B</button>}
              </div>
              <div style={{ display: "flex", gap: 4, alignItems: "center", flexWrap: "wrap" }}>
                <button
                  onClick={() => {
                    setDiagram((d) => swapJointSides(d, selJoint.id));
                    setMsg("Côtés A/B inversés — ex. pour remettre le rail de la glissière au BÂTI dans un ancien schéma.");
                  }}
                >
                  ↔ inverser A/B
                </button>
                {selJoint.type === "fixed" && selJoint.sideA && selJoint.sideB && !diagram.solids.find((s) => s.id === selJoint.sideA)?.grounded && !diagram.solids.find((s) => s.id === selJoint.sideB)?.grounded && (
                  <button
                    onClick={() => {
                      setDiagram((d) => mergeSolidsAtFixed(d, selJoint.id));
                      setSel(null);
                      setMsg("Solides fusionnés en un seul (l'encastrement les rendait déjà solidaires).");
                    }}
                  >
                    ⛓ fusionner en 1 solide
                  </button>
                )}
              </div>
              <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                orientation :
                {(["X", "Y", "Z"] as Orient[]).map((o) => (
                  <button
                    key={o}
                    onClick={() => setDiagram((d) => ({ ...d, joints: d.joints.map((j) => (j.id === selJoint.id ? { ...j, orient: o, axisDeg: o === "X" ? 0 : o === "Y" ? 90 : j.axisDeg } : j)) }))}
                    style={{ border: "1px solid #999", borderRadius: 3, padding: "1px 8px", cursor: "pointer", background: (selJoint.orient ?? defaultOrient(selJoint.type)) === o ? "#cfe3ff" : "#fff", fontWeight: (selJoint.orient ?? defaultOrient(selJoint.type)) === o ? "bold" : "normal" }}
                  >
                    {o}
                  </button>
                ))}
              </div>
              <div style={{ color: "#777", fontSize: 12 }}>
                Tire l'ancre <span style={{ color: BLUE }}>bleue (A)</span> ou <span style={{ color: RED }}>rouge (B)</span> vers une autre liaison (barre neuve), vers le BÂTI ou une barre (attacher ce côté), ou sur le vide (déplacer la liaison).
                {["prismatic", "pivot_glissant", "ponctuelle", "motor_linear"].includes(selJoint.type) && (
                  <div>À l'animation, le rail (ligne d'axe, tracée sur toute la course) est dessiné du côté BÂTI s'il y est attaché, le bloc/cercle de l'autre côté : la partie au BÂTI reste fixe, l'autre coulisse. « ↔ inverser A/B » pour changer.</div>
                )}
              </div>
              {motorSide && !motorSide.grounded && (
                <button
                  onClick={() => {
                    setDiagram((d) => ({ ...d, motor: { solid: motorSide.id, omega: 2 * Math.PI, theta0: solidFrame(motorSide, d).theta } }));
                    setMsg(`Moteur rotatif sur « ${motorSide.name} » (ω = 2π rad/s, 1 tour/s). Un seul moteur au total.`);
                  }}
                >
                  ⚙ Moteur rotatif sur « {motorSide.name} »
                </button>
              )}
              {selJoint.type === "prismatic" && (
                <button
                  onClick={() => {
                    setDiagram((d) => ({ ...d, joints: d.joints.map((j) => (j.id === selJoint.id ? { ...j, type: "motor_linear", v: 0.05, s0: 0 } : j)) }));
                    setMsg("Glissière devenue motrice (v = 0.05 m/s, réglable ci-dessus). Un seul moteur au total.");
                  }}
                >
                  ⚡ Moteur linéaire (vérin) sur cette glissière
                </button>
              )}
              {selJoint.type === "motor_linear" && (
                <button
                  onClick={() => {
                    setDiagram((d) => ({ ...d, joints: d.joints.map((j) => (j.id === selJoint.id ? { ...j, type: "prismatic" } : j)) }));
                    setMsg("Retour à une glissière simple.");
                  }}
                >
                  ↩ Revenir à une glissière simple
                </button>
              )}
              <button style={{ color: "#d62728" }} onClick={() => { setDiagram((d) => removeJoint(d, selJoint.id)); setSel(null); }}>
                Supprimer cette liaison
              </button>
            </div>
          )}

          <h3>Liaisons</h3>
          {diagram.joints.length === 0 && <div style={{ color: "#777" }}>Aucune liaison.</div>}
          {diagram.joints.map((j) => (
            <div key={j.id} style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 3 }}>
              <button
                onClick={() => setSel({ kind: "joint", id: j.id })}
                style={{ border: "1px solid #bbb", background: sel?.kind === "joint" && sel.id === j.id ? "#cfe3ff" : "#fff", borderRadius: 4, padding: "2px 8px", cursor: "pointer", fontSize: 12 }}
              >
                {JOINT_LABEL[j.type]} {j.id.slice(0, 4)}
              </button>
              <span style={{ color: (!j.sideA || !j.sideB) ? "#d62728" : "#777", fontSize: 12 }}>
                {solidName(j.sideA)} ↔ {solidName(j.sideB)}
              </span>
            </div>
          ))}

          <h3>Solides</h3>
          {orphanJoints.length > 0 && (
            <div style={{ color: "#d62728", marginBottom: 6 }}>
              ⚠ {orphanJoints.length} liaison(s) non attachée(s) : {orphanJoints.map((j) => j.id.slice(0, 5)).join(", ")} — tire chaque ancre bleue/rouge sur un solide.
            </div>
          )}
          {diagram.solids.length === 0 && <div style={{ color: "#777" }}>Aucun solide. Glisse le BÂTI puis des liaisons depuis la palette.</div>}
          {diagram.solids.map((s, i) => (
            <div key={s.id} style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 4 }}>
              <button
                onClick={() => setSel({ kind: "solid", id: s.id })}
                style={{ border: "1px solid " + (s.grounded ? "#888" : SOLID_COLORS[i % SOLID_COLORS.length]), background: sel?.kind === "solid" && sel.id === s.id ? "#cfe3ff" : "#fff", borderRadius: 4, padding: "3px 8px", cursor: "pointer" }}
              >
                {s.name}
                {s.grounded ? " (bâti)" : ""}
              </button>
              <span style={{ color: "#777" }}>{s.jointIds.length} liaison(s)</span>
            </div>
          ))}
          {selSolid && (
            <div style={{ marginTop: 6, display: "flex", flexDirection: "column", gap: 6 }}>
              <div><strong>{selSolid.name}</strong> — propriétés dynamiques</div>
              <label>masse (kg) <input style={inputStyle} type="number" step={0.1} value={selSolid.mass ?? 1} onChange={(e) => setDiagram((d) => ({ ...d, solids: d.solids.map((s) => (s.id === selSolid.id ? { ...s, mass: parseFloat(e.target.value) || 0 } : s)) }))} /></label>
              <label>inertie (kg·m²) <input style={inputStyle} type="number" step={0.001} value={selSolid.inertia ?? 0} onChange={(e) => setDiagram((d) => ({ ...d, solids: d.solids.map((s) => (s.id === selSolid.id ? { ...s, inertia: parseFloat(e.target.value) || 0 } : s)) }))} /></label>
              <div style={{ borderTop: "1px dashed #ccc", paddingTop: 4 }}>
                <div><strong>Charge extérieure</strong> (prise en compte en statique et dynamique)</div>
                {selSolid.jointIds.length > 0 ? (
                  <>
                    <label>appliquée à la liaison{" "}
                      <select
                        style={{ width: 70 }}
                        value={selSolid.load?.point ?? selSolid.jointIds[0]}
                        onChange={(e) => setDiagram((d) => ({ ...d, solids: d.solids.map((s) => (s.id === selSolid.id ? { ...s, load: { point: e.target.value, fx: s.load?.fx ?? 0, fy: s.load?.fy ?? 0, M: s.load?.M ?? 0 } } : s)) }))}
                      >
                        {selSolid.jointIds.map((jid) => <option key={jid} value={jid}>{jid.slice(0, 5)}</option>)}
                      </select>
                    </label>
                    <label>Fx (N) <input style={inputStyle} type="number" step={1} value={selSolid.load?.fx ?? 0} onChange={(e) => setDiagram((d) => ({ ...d, solids: d.solids.map((s) => (s.id === selSolid.id ? { ...s, load: { point: s.load?.point ?? s.jointIds[0], fx: parseFloat(e.target.value) || 0, fy: s.load?.fy ?? 0, M: s.load?.M ?? 0 } } : s)) }))} /></label>
                    <label>Fy (N) <input style={inputStyle} type="number" step={1} value={selSolid.load?.fy ?? 0} onChange={(e) => setDiagram((d) => ({ ...d, solids: d.solids.map((s) => (s.id === selSolid.id ? { ...s, load: { point: s.load?.point ?? s.jointIds[0], fx: s.load?.fx ?? 0, fy: parseFloat(e.target.value) || 0, M: s.load?.M ?? 0 } } : s)) }))} /></label>
                    <label>M (N·m) <input style={inputStyle} type="number" step={0.1} value={selSolid.load?.M ?? 0} onChange={(e) => setDiagram((d) => ({ ...d, solids: d.solids.map((s) => (s.id === selSolid.id ? { ...s, load: { point: s.load?.point ?? s.jointIds[0], fx: s.load?.fx ?? 0, fy: s.load?.fy ?? 0, M: parseFloat(e.target.value) || 0 } } : s)) }))} /></label>
                  </>
                ) : (
                  <div style={{ color: "#777" }}>Le solide doit avoir au moins une liaison.</div>
                )}
              </div>
              {!selSolid.grounded && (
                <button onClick={() => { setDiagram((d) => removeSolid(d, selSolid.id)); setSel(null); }} style={{ color: "#d62728" }}>
                  Supprimer « {selSolid.name} »
                </button>
              )}
            </div>
          )}

          <h3>Moteur</h3>
          {diagram.motor ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div>Solide : {diagram.solids.find((s) => s.id === diagram.motor!.solid)?.name}</div>
              <label>ω (rad/s) <input style={inputStyle} type="number" step={0.1} value={+diagram.motor.omega.toFixed(3)} onChange={(e) => setDiagram((d) => (d.motor ? { ...d, motor: { ...d.motor, omega: parseFloat(e.target.value) || 1 } } : d))} /></label>
              <button onClick={() => setDiagram((d) => ({ ...d, motor: null }))}>Retirer le moteur</button>
            </div>
          ) : (
            <div style={{ color: "#777" }}>Aucun moteur rotatif. Sélectionne une liaison d'un solide mobile → bouton « ⚙ Moteur rotatif », ou rends une glissière motrice (⚡).</div>
          )}

          {analysis && (
            <div style={{ marginTop: 10, borderTop: "1px solid #ddd", paddingTop: 8 }}>
              <h3>Analyse structurelle</h3>
              <div>Solides : <strong>{analysis.n_solids}</strong></div>
              <div>Liaisons : <strong>{analysis.n_liaisons}</strong> (Σ contraintes = {analysis.somme_contraintes})</div>
              <div>Mobilité m = <strong>{analysis.mobilite}</strong></div>
              <div>Hyperstatisme h = <strong>{analysis.hyperstatisme}</strong></div>
              {analysis.n_drivers > 0 && analysis.mobilite !== analysis.n_drivers && (
                <div style={{ color: "#d62728" }}>
                  Il faut m = nombre de moteurs (ici m = {analysis.mobilite}, moteurs = {analysis.n_drivers}).
                </div>
              )}
              {analysis.hyperstatisme > 0 && (
                <div style={{ color: "#d62728" }}>
                  Hyperstatique (h = {analysis.hyperstatisme}) : une liaison est en trop —
                  vérifie qu'elle n'est pas attachée deux fois au bâti ou au même solide.
                </div>
              )}
              {analysis.anomalies?.map((a: string, i: number) => (
                <div key={i} style={{ color: "#d62728" }}>{a}</div>
              ))}
              {analysis.grashof?.map((g: string, i: number) => (
                <div key={i} style={{ color: "#d62728", fontWeight: "bold" }}>{g}</div>
              ))}
            </div>
          )}
        </div>
      </div>

      {palPos && palDragRef.current && (
        <div style={{ position: "fixed", left: palPos.cx + 14, top: palPos.cy + 14, pointerEvents: "none", zIndex: 50, background: "#fff", border: "1px solid #999", borderRadius: 6, padding: 2, opacity: 0.95 }}>
          <PalIcon type={palDragRef.current} orient={orient} />
        </div>
      )}

      {run?.status === "done" && run.result && !run.result.ok && (
        <div style={{ color: "red" }}>
          <p>Erreur de simulation : {run.result.error}</p>
          {run.result.structure?.liaisons && (
            <details>
              <summary>Liaisons vues par le solveur (vérifie que chaque liaison est entre les 2 bons solides)</summary>
              <ul>
                {run.result.structure.liaisons.map((l: any, i: number) => (
                  <li key={i}>{l.type} : {l.a_name ?? l.a} ↔ {l.b_name ?? l.b}</li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
      {run?.status === "done" && run.result?.ok && motorThetaSeries() && (
        <div style={{ marginTop: 16 }}>
          <h3>Angle du solide moteur vs temps (animation en cours)</h3>
          <SvgPlot series={[{ x: motorThetaSeries()!.x, y: motorThetaSeries()!.y, color: "#1f77b4" }]} />
          <p style={{ color: "#555" }}>Résidu max des contraintes : {run.result.max_residual?.toExponential(2)}</p>
        </div>
      )}
      {run?.status === "done" && run.result?.ok && run.result.mode === "dynamics" && (
        <div style={{ marginTop: 16 }}>
          <h3>Dynamique : couple et puissance du moteur</h3>
          <SvgPlot
            series={[
              { x: run.result.t, y: run.result.motor_power, color: "#d62728" },
              ...(run.result.motor_torque?.length ? [{ x: run.result.t, y: run.result.motor_torque, color: "#1f77b4" }] : []),
            ]}
          />
          <p style={{ color: "#555" }}>rouge = puissance P (W), bleu = couple C (N·m)</p>
          <h3>Effort dans une liaison</h3>
          <select value={forceJoint} onChange={(e) => setForceJoint(e.target.value)}>
            {Object.keys(run.result.joint_series || {}).map((k) => (
              <option key={k} value={k}>{k}</option>
            ))}
          </select>
          {forceJoint && jointForceSeries() && (
            <SvgPlot series={[{ x: run.result.t, y: jointForceSeries()!.y, color: "#2ca02c" }]} />
          )}
          <p style={{ color: "#555" }}>vert = norme de la résultante de réaction dans la liaison (N)</p>
        </div>
      )}
      {run?.status === "done" && run.result?.ok && run.result.mode === "statics" && (
        <div style={{ marginTop: 16 }}>
          <h3>⚖ Étude statique : torseurs de réaction dans les liaisons</h3>
          {run.result.loads?.length > 0 && (
            <p style={{ color: "#555" }}>
              Charges appliquées :{" "}
              {run.result.loads.map((l: any, i: number) => (
                <span key={i}>
                  {l.body} en {l.point} : F = ({l.force[0]}, {l.force[1]}) N{l.torque ? `, M = ${l.torque} N·m` : ""}
                  {i < run.result.loads.length - 1 ? " ; " : ""}
                </span>
              ))}
            </p>
          )}
          {run.result.reactions
            .filter((r: any) => r.kind === "motor" || r.kind === "motor_linear")
            .map((r: any, i: number) => (
              <p key={i} style={{ fontWeight: "bold", color: "#1f77b4" }}>
                ⚙ {r.kind === "motor" ? `Couple moteur nécessaire : C = ${r.torque.toFixed(2)} N·m` : `Effort moteur nécessaire : F = ${r.F.toFixed(2)} N`}
              </p>
            ))}
          <ul>
            {run.result.reactions.map((r: any, i: number) => (
              <li key={i}>
                liaison {r.node ?? i} [{r.kind}] :{" "}
                {r.fx !== undefined ? `Fx = ${r.fx.toFixed(2)} N, Fy = ${r.fy.toFixed(2)} N${r.M !== undefined ? `, M = ${r.M.toFixed(2)} N·m` : ""}` : r.F !== undefined ? `F = ${r.F.toFixed(2)} N` : `C = ${r.torque?.toFixed(2)} N·m`}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );

  function solidName(id: string | null): string {
    if (!id) return "—";
    return diagram.solids.find((s) => s.id === id)?.name ?? "—";
  }
}
