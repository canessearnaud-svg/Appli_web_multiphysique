# Benchmark : schema-cinematique.com (vu dans le HTML source de la page d'accueil)

## Ce que révèlent ces lignes

- **Licence AGPL-3.0** (champ `license` du JSON-LD) : le code du site est en AGPL. Conséquence pour nous :
  on **ne copie pas leur code source** (l'AGPL s'applique dès qu'on sert du code dérivé sur le réseau) ;
  en revanche les **symboles NF EN ISO 3952 sont une norme** → reproductibles librement, et s'inspirer de
  l'ergonomie d'une page publique est licite. Notre implémentation reste la nôtre.
- Stack visible : appli React (bundles `jsx-runtime`, `main-*.js`), servie telle quelle.

## Leur liste de fonctionnalités (à comparer à notre roadmap)

| Fonctionnalité (eux) | Nous |
|---|---|
| Bibliothèque liaisons ISO 3952 (pivot, glissière, hélicoïdale, pivot glissant, rotule, appui plan, encastrement, bâti) | Fait en 2D plan (pivot, glissière, pivot glissant, appui plan, ponctuelle, encastrement, engrenage, poulies, roue-crémillère, vérin) ; rotule/hélicoïdale/linéaires = module 06 (3D, PyChrono) |
| Engrenages, poulies, courroies, chaînes, vérins à vis | Engrenage/poulie-courroie/roue-crémillère faits (F39) ; chaîne et vérin à vis à prévoir |
| Vues de face / dessus / gauche + 3D isométrique | Orientation X/Y/Z en 2D (F41) ; vues dessus/gauche + 3D = module 06 |
| Analyse hyperstatisme : h, m, **graphe des liaisons et remplacements suggérés** | m/h/anomalies faits ; graphe des liaisons + suggestion de remplacement quand h > 0 = à ajouter (prévu module 09 exercices) |
| Simulation : moteur, manivelle, trajectoires, courbes | Fait (F26–F32) + trajectoires des points à ajouter |
| Export SVG / PNG | Export JSON fait (F40) ; export SVG/PNG à ajouter |
| Licence écoles / déploiement intranet | Nous avons notre propre déploiement LAN (atelier) + cloud (étudiants) |

## Conclusion
Rien à changer immédiatement : notre module 01 couvre déjà l'essentiel en 2D. Les écarts à combler, par ordre de priorité :
1. **Graphe des liaisons + suggestion de remplacement si h > 0** (module 01, avec le module 09).
2. **Export SVG/PNG** du schéma (module 01, facile : le canevas est déjà en SVG).
3. Trajectoires des points pendant la simulation (module 01).
4. Vues dessus/gauche + 3D isométrique (module 06).
