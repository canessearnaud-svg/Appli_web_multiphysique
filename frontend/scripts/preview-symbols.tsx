import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as fs from "fs";
import * as path from "path";
import { LiaisonSymbolSvg, SYMBOL_TYPES, SYMBOL_LABEL } from "../src/kinematics/symbols";

const cells: string[] = [];
for (const t of SYMBOL_TYPES) {
  for (const orient of ["X", "Y", "Z"] as const) {
    cells.push(
      `<td style="border:1px solid #ccc;text-align:center;padding:6px">
        ${renderToStaticMarkup(<LiaisonSymbolSvg type={t} orient={orient} width={108} height={72} />)}
        <div style="font:12px sans-serif">${SYMBOL_LABEL[t]} — ${orient}</div>
      </td>`
    );
  }
}
const html = `<!doctype html><html><head><meta charset="utf-8"><title>Symboles NF EN ISO 3952 — aperçu</title></head>
<body style="font-family:sans-serif;background:#fff">
<h1>Symboles de liaisons — NF EN ISO 3952 (brique B1.2, à valider une par une)</h1>
<p>Bleu = côté A · Rouge/gris = côté B · X/Y = axe dans le plan (rotation 0°/90°) · Z = axe vers l'observateur.</p>
<table style="border-collapse:collapse">${cells.map((c) => `<tr>${c}</tr>`).join("")}</table>
</body></html>`;

const outHtml = path.resolve(process.cwd(), "symbols-preview.html");
fs.writeFileSync(outHtml, html, "utf-8");
console.log("HTML écrit :", outHtml);

const svgCells: string[] = [];
let col = 0;
for (const t of SYMBOL_TYPES) {
  for (const orient of ["X", "Y", "Z"] as const) {
    const x = (col % 3) * 130;
    const y = Math.floor(col / 3) * 110;
    svgCells.push(
      `<g transform="translate(${x},${y}) scale(1.5)">${renderToStaticMarkup(<LiaisonSymbolSvg type={t} orient={orient} />)}</g>` +
        `<text x="${x + 4}" y="${y + 62}" font-size="11" font-family="sans-serif">${SYMBOL_LABEL[t]} — ${orient}</text>`
    );
    col++;
  }
}
const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="${3 * 130}" height="${Math.ceil(col / 3) * 110}" viewBox="0 0 ${3 * 130} ${Math.ceil(col / 3) * 110}" style="background:#fff">${svgCells.join("")}</svg>`;
const outSvg = "/tmp/symbols-sheet.svg";
fs.writeFileSync(outSvg, sheet, "utf-8");
console.log("SVG écrit :", outSvg, "(rendu PNG : python -m cairosvg " + outSvg + " -o /tmp/symbols-sheet.png -W 780)");
