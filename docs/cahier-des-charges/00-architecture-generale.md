# 00 — Architecture générale : modules et « briques »

## Principe de travail (cycle en V, brique par brique)

- L'application est découpée en **modules**, chaque module en **briques**.
- Une brique ne se code que quand :
  1. sa **spec est écrite et validée** par le demandeur (fonctionnalités cochables `[ ]`),
  2. ses **tests d'acceptation** sont définis,
  3. on développe sur une branche `vibe/<slug>-c3546b` + **PR brouillon**,
  4. le demandeur **teste et merge** via l'interface GitHub,
  5. on coche la spec (`[x]`) dans le même commit que la fonctionnalité.
- **Règle d'or pour les symboles normalisés** (ISO 3952 liaisons, ISO 1219 fluides, IEC 60617 élec…) :
  ils sont **fournis ou validés un par un par le demandeur** (fichiers SVG, ou page de référence
  norme). On ne reprend jamais le code d'une application tierce (ex. schema-cinematique.com est
  AGPL-3.0 : on s'en inspire pour l'ergonomie, on ne copie pas son code ni ses assets).
- **Légende** : ✅ existe + testé · 🟡 existe mais à re-valider / incomplet · ❌ à faire · ⏸ en stand-by

---

## Module 00 — Socle applicatif (l'app web elle-même)

**Spec** : app web multi-utilisateurs ; chaque utilisateur a des **projets** ; chaque projet contient
un schéma par **domaine** (cinématique, hydraulique…) ; les simulations tournent en **job isolé**
(file d'attente) avec retour d'état **temps réel** (WebSocket) ; déploiement **cloud** (étudiants)
et **LAN atelier** (jumeau numérique, sans sortie Internet).

| Brique | Nom | État | Détail / ce qui manque | Tests |
|---|---|---|---|---|
| B0.1 | API REST (FastAPI) : auth, projets, schémas, runs | ✅ | routes en place | import app.main |
| B0.2 | Base Postgres, multi-tenant (`owner_id` partout) | ✅ | | — |
| B0.3 | File d'attente Redis + RQ + worker isolé | ✅ | job `sim` | — |
| B0.4 | WebSocket de progression `run:{id}` | ✅ | | — |
| B0.5 | Authentification | 🟡 | dev-login email→jeton ; **OAuth2 / comptes école à définir** | — |
| B0.6 | Front React + TypeScript + Vite | ✅ | routage login/projets/éditeur | tsc + build |
| B0.7 | Docker Compose (cloud) | ✅ | services db, redis, backend, worker, frontend | `docker compose up --build` |
| B0.7b | Déploiement LAN atelier (durci, OPC UA/Modbus) | ❌ | à définir avec toi (quels protocoles, quelles machines) | — |
| B0.8 | Moteur de dessin mutualisé (nœuds/composants + lignes, ports, pan/zoom, grille) | 🟡 | **décision proposée : React Flow (@xyflow/react, MIT)** — comparatif en section B0.8 ci-dessous ; le canvas actuel du module 01 reste en stand-by | — |
| B0.9 | Édition à plusieurs, historique des versions | ❌ | | — |

**Questions pour toi (module 00)** : quels comptes pour l'authentification (école, perso) ? Le LAN
atelier : quelles machines réelles, quels protocoles (OPC UA, Modbus TCP…) ?

---

## Module 01 — Schéma cinématique 2D (+ dynamique/statique) — ⏸ stand-by

Tant que **B1.2** (symboles SVG validés avec toi) et **B1.4** (ancres, point ouvert ci-dessous) ne sont
pas validées, **on ne touche plus au code du module 01**.

| Brique | Nom | État | Détail / ce qui manque | Tests |
|---|---|---|---|---|
| B1.1 | Canvas 2D : pan/zoom, snap 5 mm, coordonnées x/y éditables | ✅ | grille « lignes » ou « points » en option : ❌ | tsc |
| B1.2 | **Bibliothèque de symboles de liaisons NF EN ISO 3952 en SVG, 3 orientations (X/Y/Z)** | ❌ | **À construire AVEC toi** : tu fournis les SVG ou tu valides un par un. Référence visuelle : ta page `liaisons.html` (on redessine, on ne copie pas). Liste actuelle dans la palette : Bâti, Pivot, Glissière, Pivot glissant, Appui plan, Ponctuelle, Engrenage, Poulies+courroie, Roue-crémillère, Encastrement, Vérin | — |
| B1.3 | Modèle de schéma : solides, liaisons, ancres A/B, moteur, charges + export/import JSON | ✅ | | test-examples, test-convert, repro-user |
| B1.4 | Ancres : toujours visibles, saisissables individuellement, ✕ détacher A/B, ↔ inverser A/B, ⛓ fusion encastrement | 🟡 | fait (build 23:58, PR #7) ; **point ouvert à re-valider visuellement avec toi : rendu animé de la glissière** (rail côté bâti, course complète) | test-sides |
| B1.5 | Outil « Solide » = polyligne | 🟡 | point solide posé (clic-clic ou glisser-déposer) ; **dessin clic-clic de la polyligne : ❌** | — |
| B1.6 | Solveur cinématique 2D (Newton + LM ancré sur le dessin, pas adaptatif, jacobien analytique) | ✅ | 29 tests pytest | pytest |
| B1.7 | Analyse de structure : mobilité m, hyperstatisme h, anomalies, avertissements Grashof | ✅ | | pytest |
| B1.8 | Dynamique (KKT : masses/inerties, efforts aux liaisons, couple/puissance moteur) | ✅ PR #7 à merger | | pytest |
| B1.9 | Statique (réactions aux liaisons, couple moteur) | ✅ PR #7 à merger | | pytest |
| B1.10 | Animation du mécanisme + courbes (angle, puissance, efforts) | ✅ | trajectoires de points à l'animation ❌, export SVG/PNG ❌ | — |
| B1.11 | Solveur 3D (PyChrono) | ❌ | reporté au module 06 | — |

**Points ouverts module 01 (à régler ensemble)** :
1. Rendu animé de la glissière (brique B1.4) : valider avec une capture pendant l'animation.
2. Symboles SVG (brique B1.2) : lesquels d'abord, et sous quelle forme tu me les fournis.
3. Outil solide « polyligne dessinée » (B1.5) : confirmer le geste (clic-clic pour les sommets ?).

---

## Module 02 — Hydraulique 0D (ISO 1219)

| Brique | Nom | État | Détail |
|---|---|---|---|
| B2.1 | Canvas + bibliothèque de symboles ISO 1219 (pompe, limiteur, distributeur 4/3, vérin, tuyau, orifice, clapet) | ❌ | SVG à construire AVEC toi |
| B2.2 | Modèle acausal : nœuds de pression, `dp/dt = β/V · ΣQ` | ❌ | spec PR #4 |
| B2.3 | Solveur raide (CVODE/IDA) | ❌ | spec PR #4 |
| B2.4 | Sondes (pression, débit) + courbes | ❌ | réutilise B1.10 |
| B2.5 | Couplage vérin ↔ module 01 (cinématique) | ❌ | spec PR #4 |

Spec : `02-hydraulique.md` (PR #4, à valider). **Code : rien.**

## Module 03 — Pneumatique

Idem module 02 avec les composants pneumatiques (ISO 1219) : spec ❌, code ❌.

## Module 04 — Électrotechnique

| Brique | Nom | État |
|---|---|---|
| B4.1 | Bibliothèque symboles IEC 60617 (avec toi) | ❌ |
| B4.2 | Solveur de circuits (MNA) | ❌ |
| B4.3 | Capteurs/actionneurs reliés au module 05 (automate) | ❌ |

Spec ❌, code ❌.

## Module 05 — Automatisme (IEC 61131-3)

Briques : éditeur ladder/ST (Beremiz/OpenPLC, PLCopen XML) ❌ ; exécution pas-à-pas liée aux schémas
des autres modules (capteurs/actionneurs) ❌ ; spec ❌.

## Module 06 — Vue 3D

Import STEP (SolidWorks) via OCCT (occt-import-js / opencascade.js) ❌ ; rendu three.js ❌ ;
vues de dessus/gauche + orbite ❌ ; liaisons 3D via PyChrono ❌ ; spec ❌.

## Module 07 — Jumeau numérique (atelier, LAN)

OPC UA (asyncua) / Modbus ❌ ; MQTT ❌ ; stockage des séries (TimescaleDB/InfluxDB) ❌ ;
supervision IHM + alarmes ❌ ; spec ❌.

## Module 08 — GMAO

**API externe uniquement** (webhooks vers GLPI/OpenMaint) — pas de GMAO intégrée. Spec ❌, code ❌.

## Module 09 — Exercices guidés (pédagogie)

Spec : `09-exercices-pedagogiques.md` (PR #6, à valider). Briques : énoncés réutilisant le format
de schéma du module 01 ❌ ; statique/cinématique graphiques (polygone des forces, CIR…) vérifiés
contre le solveur ❌ ; panneau « équations visibles » ❌ ; quiz ❌ ; mode enseignant + export CSV ❌.

---

## Ce dont j'ai besoin de toi maintenant

1. **Les SVG des symboles de liaisons** (brique B1.2) : sous quelle forme ? (fichiers SVG que tu
   exportes, ou on les dessine un par un selon la norme NF EN ISO 3952 et tu valides chacun,
   la page `liaisons.html` servant de référence visuelle).
2. **La liste des liaisons prioritaires** pour le module 01 (ordre dans lequel on valide les SVG).
3. **Validation du point ouvert B1.4** (rendu animé glissière) avec une capture pendant l'animation.
4. **Validation des specs** des PR ouvertes : #3 (bases open source), #4 (hydraulique), #5 (explication
   du code), #6 (exercices) — puis merge quand tu veux.

## Ordre de travail proposé

1. Module 00 : on valide ensemble les briques B0.5 (auth) et B0.7b (LAN) — spec d'abord.
2. Module 01 : on termine **brique par brique** — B1.2 (SVG avec toi), puis B1.4/B1.5 (points ouverts),
   puis B1.10 (trajectoires, export SVG/PNG). Le reste (B1.6–B1.9) est déjà livré dans la PR #7.
3. Ensuite module 09 (spec prête), puis 02 (spec prête), puis 03, 04, 05, 06, 07, 08.

---

## Brique B0.8 — comparatif des moteurs de dessin (étudié le 2026-11-28)

**Besoin** : dessiner des schémas normalisés (composants reliés par des lignes) ; pan/zoom, grille,
connexion par glisser (ports/poignées) ; symboles SVG personnalisés ; export SVG/PNG ; et surtout
le schéma doit rester un **modèle de données** lisible par nos solveurs (pas seulement une image).

| Outil | Licence | Intégration | Avantages | Inconvénients | Verdict |
|---|---|---|---|---|---|
| **React Flow / xyflow** (`@xyflow/react`) | **MIT** | bibliothèque React (npm) | nœuds = composants React (nos SVG ISO) ; ports et connexions par glisser intégrés ; pan/zoom/grille/minicarte ; état = JSON simple, stockable en base et lisible par nos solveurs | on construit l'UI nous-mêmes (pas d'app clé en main) | ✅ **proposé pour B0.8** |
| **draw.io / diagrams.net** | code **Apache-2.0** (icônes/stencils embarqués : CC BY 4.0 / termes Atlassian — **on ne les copie pas**) | app complète self-hostable (Docker `jgraph/drawio`), intégrable en iframe, desktop dispo ; export SVG/PNG/XML | éditeur très complet, bibliothèques process/P&ID existantes | le schéma draw.io est un XML propriétaire ; couplage simulation fragile (il faut parser le XML) | 🟡 option complémentaire « éditeur de schémas libre » (dessin libre + export élèves), **pas** le cœur simulé |
| **maxGraph** (successeur maintenu de mxGraph, le moteur de draw.io) | **Apache-2.0** | bibliothèque JS/TS (npm) | puissance de draw.io intégrable dans notre propre UI ; formes personnalisées (stencils XML) | courbe d'apprentissage élevée | 🟡 si un jour besoin de la puissance draw.io dans notre UI |
| **Excalidraw** | **MIT** | bibliothèque React | croquis main levée, annotations | peu adapté aux schémas normalisés précis | 🟡 couche « croquis » optionnelle |
| **Mermaid** | MIT | texte → SVG | diagrammes depuis du texte | pas de dessin interactif libre | ❌ hors besoin |
| **tldraw** | ❌ depuis la v4.0 (sept. 2025) : **clé de licence obligatoire en production** (payant en commercial, filigrane en hobby) | — | — | licence non libre en production | ❌ **exclu** (règle : MIT/Apache/LGPL/MPL uniquement) |

**Décision proposée pour B0.8** (à valider par le demandeur) :
- **Cœur** : React Flow (MIT) comme moteur de dessin mutualisé pour les modules 02/03/04/05
  (et à terme 01). Chaque composant = un nœud React rendu avec **nos SVG** ; les tuyaux/câbles =
  arêtes avec ports ; l'état du schéma = JSON → stocké en base → envoyé tel quel aux solveurs.
- **Option** : draw.io self-hosté (Docker `jgraph/drawio`, Apache-2.0) comme « éditeur de schémas
  libre » pour les élèves (dessin libre, export SVG/PNG) — **sans couplage simulation**.
- **Symboles** : on ne reprend pas les icônes de draw.io (CC BY / termes Atlassian) ; on dessine
  nos symboles nous-mêmes selon les normes, validés un par un par le demandeur (voir B1.2).

## Brique B1.2 — méthode retenue (décision du 2026-11-28 : options 1A + 2A)

- On dessine **un symbole à la fois** selon la norme **NF EN ISO 3952** (3 orientations X/Y/Z quand
  pertinent), dans nos propres fichiers SVG (`frontend/src/kinematics/symbols/`).
- Le demandeur **valide chaque symbole un par un** (rendu dans l'app ou capture).
- La page `liaisons.html` de schema-cinematique.com sert de **référence visuelle uniquement** :
  on ne copie ni son code (AGPL-3.0) ni ses assets.
- **Première livraison : PR #9** (branche `vibe/brique-b12-symboles-iso-c3546b`) — lot 1 :
  Bâti, Pivot, Glissière, Pivot glissant, Encastrement, Appui plan, Ponctuelle, en vues X/Y/Z,
  avec prévisualisation (`frontend/symbols-preview.html`). **En attente de validation symbole par
  symbole par le demandeur** ; lot 2 ensuite (transmissions : engrenages, poulies+courroie,
  pignon+chaîne, roue-crémillère, vérin, came, roues de friction).
- **Liste des composants à dessiner/valider** (définie avec le demandeur le 2026-11-28) :
  - **Liaisons NF EN ISO 3952** (prioritaires) : Bâti, Pivot, Glissière, Pivot glissant,
    Encastrement, Appui plan, Ponctuelle.
  - **Transmissions / mécanismes** (ensuite, détail en temps voulu) : engrenages (**plusieurs
    types** : extérieurs, intérieurs, coniques… à lister), poulies + courroie, **pignon + chaîne**,
    roue + crémillère, vérin, **cames (mécanismes à cames)**, **roues à adhérence (friction)**.
