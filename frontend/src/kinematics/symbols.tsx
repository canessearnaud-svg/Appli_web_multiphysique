import React from "react";

export const SYMBOL_COL_A = "#1f6fb2";
export const SYMBOL_COL_B = "#c8413b";
export const SYMBOL_COL_GROUND = "#888888";

export type SymbolType =
  | "bati"
  | "pivot"
  | "glissiere"
  | "pivot_glissant"
  | "encastrement"
  | "appui_plan"
  | "ponctuelle";

export const SYMBOL_TYPES: SymbolType[] = [
  "bati",
  "pivot",
  "glissiere",
  "pivot_glissant",
  "encastrement",
  "appui_plan",
  "ponctuelle",
];

export const SYMBOL_LABEL: Record<SymbolType, string> = {
  bati: "Bâti",
  pivot: "Pivot",
  glissiere: "Glissière",
  pivot_glissant: "Pivot glissant",
  encastrement: "Encastrement",
  appui_plan: "Appui plan",
  ponctuelle: "Ponctuelle",
};

export const SYMBOL_VIEWBOX = "-36 -24 72 48";

type GProps = { colA: string; colB: string; sw?: number };

const G: React.FC<GProps & { children: React.ReactNode }> = ({ colA, colB, sw = 2, children }) => (
  <g strokeLinecap="round" strokeLinejoin="round" fill="none" data-cola={colA} data-colb={colB} strokeWidth={sw}>
    {children}
  </g>
);

export const SymbolBody: React.FC<{ type: SymbolType; view: "plan" | "face"; colA: string; colB: string }> = ({
  type,
  view,
  colA,
  colB,
}) => {
  if (type === "bati")
    return (
      <g stroke={colB} strokeLinecap="round" fill="none">
        <line x1={0} y1={-16} x2={0} y2={0} strokeWidth={2} />
        <line x1={-22} y1={0} x2={22} y2={0} strokeWidth={2} />
        <path
          d="M -16 0 L -23 8 M -10 0 L -17 8 M -4 0 L -11 8 M 2 0 L -5 8 M 8 0 L 1 8 M 14 0 L 7 8 M 20 0 L 13 8"
          strokeWidth={1}
        />
      </g>
    );
  if (type === "pivot") {
    if (view === "face")
      return (
        <G colA={colA} colB={colB}>
          <circle cx={0} cy={0} r={10} fill="#fff" stroke={colB} strokeWidth={2} />
          <circle cx={0} cy={0} r={2.6} fill={colA} stroke="none" />
        </G>
      );
    return (
      <G colA={colA} colB={colB}>
        <rect x={-16} y={-9} width={32} height={18} fill="#fff" stroke={colB} strokeWidth={2} />
        <line x1={-30} y1={0} x2={30} y2={0} stroke={colA} strokeWidth={2} />
        <line x1={-21} y1={-6} x2={-21} y2={6} stroke={colA} strokeWidth={2} />
        <line x1={21} y1={-6} x2={21} y2={6} stroke={colA} strokeWidth={2} />
      </G>
    );
  }
  if (type === "glissiere") {
    if (view === "face")
      return (
        <G colA={colA} colB={colB}>
          <rect x={-10} y={-10} width={20} height={20} fill="#fff" stroke={colB} strokeWidth={2} />
          <path d="M -10 -10 L 10 10 M 10 -10 L -10 10" stroke={colA} strokeWidth={2} />
        </G>
      );
    return (
      <G colA={colA} colB={colB}>
        <line x1={-30} y1={0} x2={30} y2={0} stroke={colA} strokeWidth={2} />
        <rect x={-16} y={-9} width={32} height={18} fill="#fff" stroke={colB} strokeWidth={2} />
      </G>
    );
  }
  if (type === "pivot_glissant") {
    if (view === "face")
      return (
        <G colA={colA} colB={colB}>
          <circle cx={0} cy={0} r={10} fill="#fff" stroke={colB} strokeWidth={2} />
          <circle cx={0} cy={0} r={2.6} fill={colA} stroke="none" />
        </G>
      );
    return (
      <G colA={colA} colB={colB}>
        <rect x={-16} y={-9} width={32} height={18} fill="#fff" stroke={colB} strokeWidth={2} />
        <line x1={-30} y1={0} x2={30} y2={0} stroke={colA} strokeWidth={2} />
      </G>
    );
  }
  if (type === "encastrement") {
    if (view === "face")
      return (
        <G colA={colA} colB={colB}>
          <rect x={-9} y={-9} width={18} height={18} fill={colB} stroke={colB} strokeWidth={1} />
          <line x1={-30} y1={0} x2={-9} y2={0} stroke={colA} strokeWidth={2} />
        </G>
      );
    return (
      <G colA={colA} colB={colB}>
        <path d="M 0 0 L 13 0 A 13 13 0 0 0 0 -13 Z" fill={colB} stroke={colB} strokeWidth={1} />
        <line x1={-30} y1={0} x2={0} y2={0} stroke={colA} strokeWidth={2} />
      </G>
    );
  }
  if (type === "appui_plan") {
    if (view === "face")
      return (
        <G colA={colA} colB={colB}>
          <circle cx={0} cy={0} r={10} fill="none" stroke={colA} strokeWidth={2} />
          <circle cx={0} cy={0} r={4} fill={colB} stroke="none" />
        </G>
      );
    return (
      <G colA={colA} colB={colB}>
        <line x1={-20} y1={-3} x2={20} y2={-3} stroke={colB} strokeWidth={2} />
        <line x1={-20} y1={3} x2={20} y2={3} stroke={colA} strokeWidth={2} />
      </G>
    );
  }
  return (
    <G colA={colA} colB={colB}>
      {view === "face" ? (
        <>
          <circle cx={0} cy={0} r={10} fill="none" stroke={colA} strokeWidth={2} />
          <circle cx={0} cy={0} r={3} fill={colB} stroke="none" />
        </>
      ) : (
        <>
          <line x1={-22} y1={0} x2={22} y2={0} stroke={colA} strokeWidth={2} />
          <circle cx={0} cy={-9} r={9} fill="#fff" stroke={colB} strokeWidth={2} />
        </>
      )}
    </G>
  );
};

export const LiaisonSymbolSvg: React.FC<{
  type: SymbolType;
  orient: "X" | "Y" | "Z";
  axisDeg?: number;
  colA?: string;
  colB?: string;
  width?: number;
  height?: number;
}> = ({ type, orient, axisDeg, colA = SYMBOL_COL_A, colB = type === "bati" ? SYMBOL_COL_GROUND : SYMBOL_COL_B, width = 72, height = 48 }) => {
  const view = orient === "Z" ? "face" : "plan";
  const rot = type === "bati" || view === "face" ? 0 : orient === "Y" ? 90 : axisDeg ?? 0;
  return (
    <svg viewBox={SYMBOL_VIEWBOX} width={width} height={height} role="img" aria-label={`${SYMBOL_LABEL[type]}, ${view === "face" ? "axe vers l'observateur (Z)" : "axe dans le plan"}`}>
      <g transform={rot !== 0 ? `rotate(${-rot})` : undefined}>
        <SymbolBody type={type} view={view} colA={colA} colB={colB} />
      </g>
    </svg>
  );
};
