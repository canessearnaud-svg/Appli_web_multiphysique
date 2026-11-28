# Spec module 01 : Schéma cinématique + simulation de mécanismes

Référence : [schema-cinematique.com](https://schema-cinematique.com/) (analyse faite le 2026-11-27).

## Objectif

Dessiner un schéma cinématique (liaisons normalisées + solides), l'analyser
(mobilité / hyperstatisme) et le simuler (animation + courbes), en 2D puis 3D.

## Agencement de l'écran

```
+------------------------------------------------------------------+
| ← projets | nom du projet | Enregistrer | Analyser (m,h) | ▶ Simuler | ⏹ | zoom |
+----------+---------------------------------------+-------------+
| palette  |                                       | inspecteur  |
| - Select |        canvas 2D (ou 3D)              | - propriétés|
| - Pivot  |                                       |   de la     |
| - Gliss. |                                       |   sélection |
| - ...    |                                       | - liste des |
|          |                                       |   solides   |
|          |                                       |   (couleur, |
|          |                                       |   nom, nb de|
|          |                                       |   liaisons) |
|          |                                       | - moteur ω  |
|          |                                       | - analyse   |
+----------+---------------------------------------+-------------+
| courbes de simulation (sous le canvas)                           |
+------------------------------------------------------------------+
```

## Fonctionnalités

### Édition (dessin)
- [x] **F1 — Poser une liaison au clic** : le clic = centre exact de la liaison, éditable en x/y (m, au mm).
- [x] **F2 — Relier 2 liaisons → solide** : outil « Relier », clic liaison 1 puis liaison 2 ; le solide apparaît (trait + nom + couleur auto).
- [x] **F3 — Bâti** : attacher une liaison au solide fixe « BÂTI ».
- [x] **F4 — Types de liaison v1** : pivot, glissière (axe réglable), encastrement.
- [ ] **F5 — Palette ISO 3952 complète** : hélicoïdale, pivot glissant, rotule, appui plan, sphérique, etc.
- [ ] **F6 — Éléments de transmission** : engrenages, poulies/courroies, chaîne, came, frein, accouplement, vérin.
- [x] **F7 — Déplacer / supprimer** : déplacer une liaison (le solide suit), supprimer liaison ou solide.
- [ ] **F8 — Annuler/rétablir (Ctrl+Z/Y), copier/coller/dupliquer, tout sélectionner.**
- [ ] **F9 — Grille + aimantation (15° avec Maj, sans grille avec Alt).**
- [ ] **F10 — Raccourcis clavier** (1–9 = liaisons, L = relier, M = moteur, V = sélection…).
- [ ] **F11 — Nommage** : renommer solides et liaisons (clic sur le + au survol).

### Analyse
- [x] **F12 — Mobilité m et hyperstatisme h** (Grübler plan), Σ contraintes, liste des liaisons.
- [ ] **F13 — Graphe des liaisons** (classes d'équivalence en nœuds, liaisons en arêtes) + suggestion de remplacement si h > 0.

### Simulation
- [x] **F14 — Moteur** : ω réglable (rad/s) sur un solide mobile.
- [x] **F15 — Animation en boucle** + bouton stop ; arrêt auto à la moindre édition.
- [x] **F16 — Courbe de l'angle du solide moteur** vs temps.
- [ ] **F17 — Trajectoires (drapeaux)** : poser un drapeau sur un point → courbe de sa trajectoire.
- [ ] **F18 — Sondes** : valeur d'une liaison (angle, course) en courbe.
- [x] **F19 — Dynamique** : masses/inerties des solides, forces aux liaisons, équilibrage.
- [x] **F20 — Assemblage robuste** : le solveur s'ancre sur le dessin (pas d'effondrement, pas de saut de branche).

### Études statique et dynamique (ajout demandeur, 2026-11-27)
- [x] **F26 — Moteur linéaire (vérin linéaire)** : drive une glissière en position/vitesse imposée `x(t) = x0 + v·t` (effort imposé en v2) ; course, vitesse, accélération tracées.
- [x] **F27 — Masses et inerties** par solide (saisie manuelle d'abord ; import automatique depuis le STEP SolidWorks via OCCT au module 06).
- [x] **F28 — Accélérations** des solides (q̈) : courbes + vecteurs sur le schéma animé.
- [x] **F29 — Efforts dans les liaisons** : forces de réaction aux pivots (2 composantes), effort axial en glissière, calculés par les multiplicateurs de Lagrange λ du système KKT `[M  −Jᵀ ; J  0]·[q̈ ; λ] = [Q_ext + h ; −ḊJ·q̇]` (Newton–Euler contraint).
- [x] **F30 — Couples et puissance** : couple moteur C(t), puissance P = C·ω (rotatif) ou P = F·v (linéaire), courbes + affichage en direct sur le schéma.
- [x] **F31 — Étude statique** : gravité + effort extérieur imposé sur un solide, avec q̇ = q̈ = 0 → torseur de réaction dans chaque liaison (résolution du même système KKT à l'équilibre).
- [x] **F32 — Bilan de puissance** : puissance motrice vs somme des puissances aux liaisons → rendement du mécanisme.

### Modélisation et statique résoluble (ajout demandeur, 2026-11-28)
- [x] **F33 — Palette de composants en glissé-déposé (façon schémacinématique.com)** : symboles NF EN ISO 3952 **axe dans le plan XY** (Bâti, Pivot, Glissière, Pivot glissant, Encastrement) dans une palette à gauche ; on glisse le symbole sur le canevas, son centre se pose à l'endroit lâché (snap 5 mm, ajustable au panneau x/y). Chaque liaison a **2 ancres colorées** (côté A = bleu, côté B = rouge, comme les deux couleurs d'une pièce sur schémacinématique.com) : **tirer une ancre vers une autre liaison crée la barre (solide)** entre les deux ; tirer une ancre vers le BÂTI ou une barre existante = attacher ce côté à ce solide ; tirer sur le vide = déplacer la liaison. La couleur de l'ancre prend celle du solide quand elle est attachée. Moteur rotatif / linéaire via boutons du panneau de la liaison.
- [x] **F34 — Charges extérieures multiples** : chaque solide peut recevoir une charge (Fx, Fy en N et couple M en N·m) appliquée à l'une de ses liaisons ; prise en compte en statique ET en dynamique (`external_loads`).
- [x] **F35 — Statique résoluble** : bouton « ⚖ Statique » → torseurs de réaction dans chaque liaison + couple/effort moteur nécessaire pour tenir l'équilibre (résolution à la pose assemblée, gravité + charges).
- [x] **F36 — Diagnostic bielle-manivelle** : si le mécanisme comporte une glissière ou un pivot glissant et bloque, le message indique « manivelle plus courte que la bielle » et l'orientation de l'axe (au lieu du seul hint Grashof, réservé aux boucles 4 pivots). Anomalie « aucun solide bâti » si le BÂTI n'est pas planté.
- [x] **F37 — Liaisons à 1 contrainte en plan (NF EN ISO 3952)** : pivot glissant (symbole = cercle sur la ligne d'axe, vue « axe vers l'observateur » du site), appui plan (2 traits parallèles), ponctuelle (cercle sur ligne) — chacune 1 contrainte (séparation selon la normale), utile pour la bielle-manivelle sans coulisseau séparé (la glissière, 2 contraintes, rendrait le mécanisme m = 0). Palette + solveur + réactions (F normale à l'axe). Le BÂTI est dessiné avec son symbole hachuré ISO (trait + hachures rouges), plus de rectangle gris. Les liaisons 3D (rotule, linéaire annulaire/rectiligne, hélicoïdale) arriveront avec le module 3D (PyChrono).
- [x] **F38 — Ancres fiables et avertissements** : déposer une ancre sur une autre liaison pleine essaie d'abord d'attacher au solide sous le curseur ; déposer sur le vide ne déplace la liaison que si ses 2 ancres sont posées (sinon avertissement) ; avertissement « liaisons non attachées » dans le panneau et blocage de la simulation tant qu'une ancre est orpheline (évite les m fantômes). La cible sous le curseur est choisie **au plus proche** (bâti inclus), le BÂTI est dessiné en gris avec son symbole hachuré, une liste « Liaisons » du panneau montre chaque liaison et ses 2 solides, et l'erreur de simulation détaille les liaisons vues par le solveur (noms des solides).
- [x] **F39 — Composants de transmission en palette** : engrenage (rapport i = θb/θa, négatif = extérieur), poulies + courroie (i positif), roue-crémillère (s = r·θ, avec rayon r réglable) — chacun 1 contrainte, testés (rapport respecté à 1e-8, course crémillère = 2πr). Symboles dessinés d'après les SVG NF EN ISO 3952 de la page de référence fournie (engrenage = 2 demi-lignes à coches, poulies = 2 cercles + courroie, crémillère = ligne à coches + rectangle denté).
- [x] **F40 — Débogage rapide** : exemples prêts à charger (4 barres, bielle-manivelle ×2, engrenages — tous validés m=1/h=0 et simulation OK côté solveur), export/import du schéma en JSON (boutons « Exporter JSON » / « Importer JSON »), anti-doublon des liaisons d'un solide (un solide = exactement ses liaisons, plus de « 4 liaisons » fantômes), BÂTI déplaçable (tirer le symbole hachuré ; tirer le BÂTI sur une liaison = l'y attacher), le message de blocage précise le critère complet (manivelle + |décalage axe| < bielle).
- [x] **F43 — Ancres A/B toujours visibles + saisissables, aucun côté imposé, détacher/rattacher/inverser, outil « Solide »** : chaque liaison affiche en permanence ses 2 ancres colorées (A = bleu, B = rouge ; si confondues, la rouge est décalée pour rester visible), comme sur schéma-cinématique.com. Tirer une ancre sur un solide / une barre / le BÂTI attache CE côté-là — l'utilisateur choisit librement quel côté va où ; boutons au panneau de la liaison : « ✕ détacher A » / « ✕ détacher B » (détacher puis rattacher ailleurs) et « ↔ inverser A/B » (échange les 2 côtés en un clic — ex. remettre le rail d'une glissière au bâti dans un ancien schéma). Outil palette **« Solide »** : glisser-déposer OU cliquer l'outil puis cliquer le canevas (outil « armé », Échap = annuler) → pose un point solide visible (carré coloré + nom) ; 1 liaison attachée = segment depuis l'origine, ≥2 = polyligne. Deux solides reliés par un **Encastrement = le même solide** : bouton « ⛓ fusionner en 1 solide » au panneau de l'encastrement (équivalence vérifiée côté solveur : m, h et résultat de simulation identiques avant/après fusion).
- [x] **F44 — Rendu animé fidèle : la partie au BÂTI reste fixe** : à l'animation, pour glissière / vérin / pivot glissant / ponctuelle, le rail (ligne d'axe) est dessiné **du côté BÂTI** quand un côté y est attaché (sinon côté A), le bloc/cercle de l'autre côté, chacun avec la couleur de son solide, et le rail est tracé **sur toute la course** (étendue mesurée sur les frames de la simulation) : la partie attachée au bâti est fixe, l'autre coulisse le long du rail. Vérifié sur le JSON utilisateur (bielle-manivelle-coulisseau vertical) : ancre du côté bâti constante (0, 0.79) sur les 240 frames, ancre coulisseau glissante (0.79 → 0.28 → 0.79 selon y).
- [x] **F42 — Glissière fidèle à la pose dessinée** : la contrainte de non-rotation d'une glissière/vérin reprend l'angle relatif tel que dessiné (d0 capturé à la construction), et non θ=0 forcé — un coulisseau dessiné vertical dans un guide vertical reste vertical et coulisse (régression : JSON utilisateur bielle-manivelle verticale, test dédié).
- [x] **F41 — Orientation X/Y/Z des liaisons + ancres animées par côté** : boutons X/Y/Z dans la palette (et dans le panneau de la liaison) ; Z = axe ⊥ écran « vue de face » (pivot = cercle, engrenage = 2 roues tangentes pleines, glissière = carré à croix), X/Y = axe dans le plan avec angle réglable (champ « axe (°) »). Liaison selon Z non simulable en 2D → anomalie explicite « réservée au module 3D ». À l'animation, chaque ancre suit SON solide (côté A = ancre bleue, côté B = ancre rouge) — détail par type de liaison en F43.

### Vues et fichiers
- [x] **F21 — Zoom / panoramique** du canvas.
- [x] **F22 — Sauvegarde par projet** (rechargée à l'ouverture).
- [ ] **F23 — Vue 3D** du mécanisme (orbite, plan de travail).
- [ ] **F24 — Export SVG / PNG / image copiable.**
- [ ] **F25 — Bibliothèque d'exemples** (quatre-barres, bielle-manivelle, etc.).

## Données

Schéma = JSON `{ solids, joints, motor | linearMotor, groundId }` stocké dans la table
`diagrams` (domaine `kinematics`), converti côté serveur en modèle multibody
(`toBackendDiagram` → `Mechanism`). Chaque solide peut porter `mass` et `inertia`
(F27). Simulations = runs (table `runs`).

## Hors périmètre

Modélisation 3D de pièces (voir module 06), dynamique flexible (FEM), liaisons avec jeu.
