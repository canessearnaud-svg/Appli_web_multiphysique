# 10 — Ergonomie de l'interface (inspiré de l'éditeur schema-cinematique.com)

Source : capture de l'éditeur en ligne + HTML. Objectif : une UI claire pour des élèves de mécanique (pas de développeurs).

## Barre d'outils à gauche
- [ ] Outil **Sélectionner** (défaut)
- [x] Outils composants par glisser-déposer (palette) : BÂTI, liaisons, transmissions, vérin (F33/F37/F39)
- [ ] Créer un **solide** librement (polygone/forme), **ressort**, **amortisseur**, **masse** ponctuelle
- [ ] Éléments **chaîne / courroie**
- [ ] **Texte** (annotations sur le canevas)

## Bibliothèque de composants en fenêtre séparée (bouton « Dessiner »)
- [ ] Fenêtre **Bibliothèque** affichable/masquable, organisée par familles : Liaisons (pivot, glissière, hélicoïdale, pivot glissant, rotule à doigt, rotule, appui plan, linéaire annulaire, linéaire rectiligne, ponctuelle, encastrement), Engrenages et poulies, Roues et poulies seules, Cames, Freins, Accouplements
- [x] Liaisons 2D plan déjà en palette ; rotule/hélicoïdale/linéaires → module 06 (3D)
- [ ] Cames, freins, accouplements (modules méca avancés)

## Canevas
- [ ] **Choix du plan de vue** (XY / XZ / YZ) — sélection d'orientation X/Y/Z par liaison déjà faite (F41) ; sélecteur de plan global à ajouter
- [ ] **Grille** : lignes / points / aucune (réglable)
- [ ] **Ajuster** (zoom-to-fit sur le mécanisme) + zoom +/- (zoom +/- fait)
- [ ] Options d'affichage : **épaisseur des traits**, taille des symboles

## Inspecteur à droite
- [x] Panneau « Propriétés » à droite
- [ ] Si rien n'est sélectionné : **inspecteur général du schéma** (nom, nb solides, nb liaisons, m, h, « voir l'analyse ») — analyse existe mais dans le panneau, à structurer en mode « général vs élément »
- [x] Clic sur un élément → ses paramètres dans l'inspecteur (liaison : x/y/axe/orientation/moteur ; solide : masse/inertie/charge)

## Barre du haut
- [x] Boutons **Analyser** et **Simuler** en haut
- [x] Exemples chargeables (F40) ; [x] Enregistrer ; [x] Exporter JSON (F40)
- [ ] Bouton **Exporter SVG/PNG** (le canevas est déjà en SVG → facile)
- [ ] **Vibrations** (outil à creuser : modes propres / fréquences, module 06 ou analyse modale)
- [ ] Menu Fichier (Nouveau, Ouvrir, Enregistrer sous…)

## Bugs repérés à corriger
- [x] **Orientation X/Y/Z ignorée au dépôt** : le clic sur un élément de palette réinitialisait l'orientation → corrigé (le sélecteur X/Y/Z s'applique au prochain dépôt)
- [x] Anti-doublon des liaisons par solide (F40)
- [x] Ancres par côté à l'animation (F41)
- [x] Ancres A/B toujours visibles + saisissables, aucun côté imposé, détacher ✕ A/B, ↔ inverser A/B, outil « Solide » (F43)
- [x] Rail de la glissière dessiné au côté BÂTI + sur toute la course à l'animation : la partie au bâti reste visiblement fixe (F44)

## Règles d'ergonomie retenues
- Une seule action par geste (glisser-déposer, tirer ancre→ancre/solide).
- 2 ancres colorées par liaison (bleu A / rouge B), **toujours visibles et saisissables**, couleur = solide attaché ; aucun côté imposé : l'utilisateur choisit quelle ancre va au bâti (rail/bloc de la glissière, axe/alésage du pivot…).
- Palette utilisable en glisser-déposer **ou** clic-outil puis clic-canevas (outil armé surligné, Échap annule).
- Messages explicites en français, blocage de la simulation si ancre orpheline.
- Grille + snap 5 mm, coordonnées x/y éditables au panneau.
