# Changelog

## Non publié

### Changements

- **Serveur MCP** : l'assistant est prié de ne modifier le dessin que par les outils de Plume, jamais en écrivant
  lui-même le fichier `.plm` ou `.svg` (la fenêtre ne le voyait pas, et l'enregistrement suivant l'écrasait). Le guide
  MCP explique comment le lui interdire dans Claude Code.

### Corrections

- **Export PDF** : le texte est exporté en contours vectoriels, exactement comme il s'affiche (graisses, polices .otf,
  interlettrage, ligatures). Il sortait dans une autre graisse ou en Times. Le texte du PDF n'est plus sélectionnable ;
  les exports SVG, PNG et JPG ne changent pas.
- **Import SVG** : les feuilles de style `<style>` sont appliquées (classes, id, éléments, tout sélecteur CSS), avec
  l'ordre de priorité du CSS. Les fichiers d'Illustrator (`.st0 { … }`) et d'autres outils gardent leurs couleurs,
  bordures, dégradés et polices au lieu de sortir en noir.
- **Combiner** : un calque dessiné par sa seule bordure (un trait, un contour sans fond) compte pour la forme de sa
  bordure, comme s'il avait été vectorisé. Il ne comptait que pour l'intérieur de son tracé, et un trait ouvert ne
  donnait rien. Les calques remplis comptent toujours pour leur remplissage.
- **Sélection au clic** : un calque se sélectionne sur ce qui est dessiné (son fond, sa bordure sur toute son épaisseur,
  à sa position intérieure, centrée ou extérieure), plus dans le vide de sa boîte englobante. Un trait ou une forme
  sans fond ne cache plus ce qui est dessous ; un trait fin reste facile à attraper, à quelques pixels près.
- **Export** : les bordures intérieures et extérieures s'exportent comme elles s'affichent (PDF, SVG, PNG, JPG et
  copie en SVG). Elles sortaient centrées, décalées de la moitié de leur épaisseur, et pouvaient recouvrir les formes
  voisines. Un SVG exporté par Plume se rouvre avec la même position de bordure.

## 0.7.0 — 2026-12-09

### Ajouts

- **Windows ARM64** : un programme d'installation natif (.exe), en plus de la version x64.

### Changements

- Fermer la fenêtre (bouton de fermeture, ⌘W ou Ctrl+W) ferme le dessin sans quitter Plume, après la proposition
  d'enregistrer. Sur macOS, Plume reste dans le Dock et la barre de menus (Nouveau, Ouvrir ou un clic sur le Dock rouvrent
  la fenêtre ; les commandes qui demandent un dessin sont désactivées en attendant) ; sous Windows et Linux, un nouveau document remplace le dessin. Plume › Quitter Plume quitte l'application.

### Corrections

- **Linux** : la barre de titre et la barre de menus suivent le mode sombre du système, comme le reste de la fenêtre.
- **Firefox** : le panneau de choix de couleur n'a plus de barre de défilement horizontale ; son contenu suit sa largeur.

## 0.6.1 — 2026-11-24

### Ajouts

- **Espace + glisser**, ou glisser avec le bouton du milieu, déplace la vue.

### Corrections

- **Zoom à la molette sous Linux** : les crans sont regroupés et appliqués une fois par image, le zoom plafonné à ×1,25
  par image ; il ne part plus trop vite ni ne saute d'un coup après un rendu lent.

## 0.6.0 — 2026-11-21

### Ajouts

- **Serveur MCP** : un agent IA (Claude Code, Claude Desktop, Cursor…) lit et modifie le document ouvert dans la fenêtre,
  en direct : arbre des calques, SVG, captures PNG ; ajout de formes en SVG, couleurs, taille, position, texte,
  grouper, combiner, aligner, ordre, suppression, annuler ; export SVG, PNG, JPG ou PDF, enregistrement. Chaque modification est une étape d'annulation ; les
  calques verrouillés restent intouchables. Désactivé par défaut
  (Plume › Activer le serveur MCP) ; l'agent lance `plume --mcp`, qui relaie vers la fenêtre par une connexion locale
  protégée par un jeton. Guide : [Piloter Plume depuis un agent IA](docs/guides/mcp.md).
- **Déformation libre** : ⌘ en glissant un coin d'un groupe ou d'une forme le déplace seul (perspective) ; ⇧ déplace
  le coin voisin en miroir, horizontalement ou verticalement selon le sens du geste. Les formes deviennent des
  tracés, un texte ses contours (seul, il se redimensionne : le grouper pour le déformer) ; les images suivent seulement.
- **Polygone** (Y) : polygone régulier tracé comme un ovale (⇧ : forme régulière, non étirée ; ⌥ : depuis le centre). L'inspecteur
  règle le nombre de **Côtés** (3 à 64) et le **Rayon intérieur** : sous 100 %, le polygone devient une étoile. Les changer ajuste la hauteur : un polygone régulier le reste.
  Exporté en `<polygon>` dans le SVG.
  Guide : [Dessiner une étoile](docs/guides/dessiner-une-etoile.md).

### Changements

- **⇧ inverse le verrou de proportions** : sur un groupe, une image ou un calque au ratio verrouillé,
  ⇧ en tirant une poignée redimensionne librement (il ne faisait que forcer les proportions).

- **Exporter** (⌘E) part du contenu sélectionné : un plan de travail sélectionné choisit « Plans de travail » et
  n'exporte que celui-ci (les sélectionnés, sinon tous) ; un groupe ou un tracé choisit « Sélection ». Le format proposé par défaut est SVG.

### Accessibilité

- Les champs numériques de l'inspecteur s'annoncent comme des compteurs (VoiceOver…) avec leur unité et leurs bornes :
  « Opacité, 50 % », au lieu de « 50 ».

### Corrections

- Choisir une couleur pour un calque sans remplissage (opacité 0 %) la rend opaque : elle restait invisible.
- Les polices installées pour l’utilisateur seul (~/Library/Fonts, ex. Horseshoes and Lemonade) s’affichent
  enfin sur le canevas au lieu d’une police de remplacement.

## 0.5.0 — 2026-11-10

### Ajouts

- **Pipette** : dans le panneau de couleur, prend la couleur d'un point du document (formes et images, telles
  qu'affichées) d'un clic sur le canevas ; Échap annule.
- **Magnétisme** : quand des lignes de repère apparaissent pendant un glissement (déplacement, redimensionnement, point,
  tracé), un indice près du pointeur rappelle que ⌘ (Ctrl) les désactive.
- **Aligner et répartir** : Disposition › Aligner (⌥A, ⌥H, ⌥D, ⌥W, ⌥V, ⌥S) et Répartir (⌥⇧H, ⌥⇧V), et une rangée
  d'icônes en haut de l'inspecteur. Plusieurs calques s'alignent sur leur cadre commun, un calque seul sur son groupe
  ou son plan de travail. ([#29](https://github.com/stakovicz/plume/issues/29))
- **Bloc de texte** : hauteur Auto ou Fixe, alignement vertical (haut, milieu, bas), texte justifié, marges intérieures,
  fond (couleur ou dégradé), bordure et coins arrondis de la zone, dans une nouvelle section Bloc de l'inspecteur.
  Redimensionner un bloc change sa zone, pas la taille du texte ; vectorisé, il devient un groupe fond + texte.
  ([#30](https://github.com/stakovicz/plume/issues/30))
- **Images** : Fichier › Importer une image… (⇧⌘I), glisser-déposer ou coller une image PNG, JPG, WebP ou GIF.
  Un calque image se déplace, se redimensionne, tourne et se retourne ; l'inspecteur montre sa taille d'origine
  (bouton Taille d'origine) et permet de la remplacer. L'image est intégrée au `.plm` et aux exports SVG, PDF, PNG
  et JPG (photos redressées selon leur orientation EXIF, y compris en PDF) ; un SVG qui contient des images intégrées
  les rend à l'ouverture.
  ([#31](https://github.com/stakovicz/plume/issues/31))

### Modifications

- **Export** : les calques masqués ne sont plus exportés (PNG, JPG, PDF, SVG, ni copiés en SVG) et n'agrandissent plus
  le cadre ; un plan de travail masqué n'est toujours pas exporté avec « Plans de travail ».
- **Sélection multiple** : ⌘-clic (Ctrl+clic) ajoute ou retire un calque sur le canevas aussi, comme dans le
  navigateur ; ⇧-clic marche toujours.
- **Nouvelle forme** : un rectangle, une ellipse, un texte, un tracé ou une image importée (Fichier › Importer) se place
  juste au-dessus du calque sélectionné (dans son groupe) quand ils sont sur le même plan de travail, au lieu de tout en haut.
- **Finitions de l'interface** : coins arrondis concentriques (menus, listes de polices, sélecteur de couleur,
  contrôles segmentés), cibles plus grandes pour le triangle des groupes et les flèches des champs numériques,
  un seul aspect pour les contrôles désactivés, icônes un peu plus épaisses, boutons des dialogues qui s'enfoncent au clic.

### Corrections

- **Couleurs du document** : une même couleur (même code hex, même opacité) n'y figure plus deux fois ; les doublons
  des documents existants disparaissent à l'ouverture.

## 0.4.1 — 2026-10-29

### Ajouts

- **Windows** : programme d'installation `.exe` ou `.msi`, `winget install Stakovicz.Plume` ou Scoop (`stakovicz/plume-editor`).
- **Grille de plan de travail** : grille carrée (taille, lignes majeures) et colonnes de mise en page (nombre, gouttière,
  marge), chacune activée dans l'inspecteur ; magnétisme en déplaçant, redimensionnant et dessinant (⌘ pour l'ignorer).
  Présentation › Afficher/Masquer les grilles (⌘'). ([#28](https://github.com/stakovicz/plume/issues/28))

### Modifications

- **Inspecteur** : un champ par ligne pour Tiret et Espace (bordure), Interligne et Approche (texte), dont les libellés
  étaient tronqués. L'ombre a sa propre section, activée par l'interrupteur à droite de son titre, comme Grille et Colonnes.

### Corrections

- **À propos de Plume** : le panneau affiche l'icône de l'application.
- **macOS** : l'application téléchargée est signée (Developer ID) et notarisée par Apple : elle n'est plus refusée comme « endommagée ».

## 0.4.0 — 2026-10-25

### Modifications

- **Format `.plm`** : les documents sont enregistrés compressés (archive zip), avec l'extension `.plm` et leur icône, et
  s'ouvrent d'un double-clic depuis le Finder. Les anciens documents `.json` ne s'ouvrent plus.
- **Gestionnaires de paquets** : Homebrew (macOS et Linux), Snap Store, dépôts APT (Debian, Ubuntu, Synaptic) et DNF (Fedora).
  Sous Linux, Plume est rangé dans la catégorie Graphisme des menus.
  Voir le guide [Installer Plume](docs/guides/installer.md).
- **Identifiant de l'application** : `cz.stakovi.plume`. La liste des documents récents repart à vide.

## 0.3.0 — 2026-10-24

### Ajouts

- **Coins arrondis** : un rayon pour les rectangles, commun ou un par coin, dans l'inspecteur (Géométrie › Rayon,
  bouton Coins indépendants). Étirer le rectangle garde ses coins, un redimensionnement proportionnel les met
  à l'échelle. Exportés en SVG (`rx`, ou un tracé si les coins diffèrent) ; les `rx`/`ry` des SVG importés
  sont désormais conservés.
- **Polices installées** : les polices du système (macOS, Linux) sont proposées dans l'inspecteur, sous
  « Installées », et chargées quand un calque les utilise. Les collections (.ttc) et les polices variables sont prises en charge.
- **Aperçu des polices** : la liste affiche chaque police dans son propre dessin, avec un champ de recherche.
- **Export PDF et PNG** avec les polices installées : elles sont intégrées au fichier (texte sélectionnable en PDF).
  Les polices .otf (contours CFF) restent remplacées par Times dans les PDF.
- **Sélection au lasso** : glisser depuis une zone vide du canevas trace un rectangle qui sélectionne les calques
  visibles qu'il touche ; ⇧ ajoute à la sélection.
- **Site de Plume** : https://stakovicz.github.io/plume/ — présentation, téléchargements, documentation et version web
  à essayer dans le navigateur, publiés depuis GitHub.
- **Fichier › Exemples** : six SVG d'exemple (illustration, icône d'application, affiche, tableau de bord,
  pictogrammes, motif) à ouvrir et retoucher. La version web s'ouvre sur l'illustration.
- **Menu Aide › Documentation de Plume** : ouvre la documentation d'utilisation dans le navigateur.
- **Tout sélectionner** (⌘A) sélectionne les calques : ceux du groupe en cours, sinon tous les calques visibles,
  ceux des plans de travail compris. Dans un champ, ⌘A sélectionne toujours son texte.

### Modifications

- Mise en page et vectorisation du texte par fontkit (au lieu d'opentype.js).
- Tailles de plan de travail : des formats génériques d'écran (HD, Desktop, Full HD, QHD, 4K UHD, Carré) et de papier
  (A5, A4, A3, Letter, Legal) ; les formats de téléphones, tablettes et réseaux sociaux sont retirés.
- Les champs numériques de l'inspecteur et le champ hexadécimal des couleurs utilisent Fira Sans avec un zéro
  barré : 0 et O ne se confondent plus.
- Un rectangle ou un ovale dessiné est rempli d'orange (#FF6F00) à 70 % d'opacité, au lieu de gris.
- Panneau de couleur : Retour dans un champ valide et ferme le panneau.
- **Gros documents plus fluides** : glisser sur le canevas (crayon, redimensionner, pivoter, éditer des points) ne
  resérialise plus tout le document à chaque mouvement ; un curseur de l'inspecteur non plus. Clic dans le vide,
  enregistrement et sélection multiple plus rapides.
- L'historique d'annulation est plafonné (~200 Mo) : les plus anciennes étapes partent sur les très gros documents.

### Corrections

- **Linux** : Fenêtre › Réduire et Fermer la fenêtre (Ctrl+W) fonctionnent ; le menu Plume n'affiche plus les
  éléments propres à macOS (Services, Masquer…) ; Premier plan / Arrière-plan passent à Ctrl+Maj+Alt+↑ / ↓ (ils
  avaient le même raccourci qu'Avancer / Reculer) ; Ctrl+clic sélectionne plusieurs calques dans le navigateur.
- Les touches d'outils (A, V, P, R, O, T) marchent aussi juste après un clic dans l'inspecteur ou le navigateur
  (version web) ; elles restent sans effet pendant la saisie dans un champ.
- Un clic, sans glisser, sur l'un des calques d'une sélection multiple ne sélectionne plus que lui, comme dans le
  navigateur ; glisser déplace toujours toute la sélection.
- Inspecteur, section Texte : le réglage Auto / Fixe s'appelait « Épaisseur » en français ; il s'appelle « Largeur ».
- Une forme vectorisée (Vectoriser le contour) n'a plus du tout de bordure : l'export SVG écrit `stroke="none"`
  au lieu d'une bordure d'épaisseur 0, comme l'attend une icône pleine.
- Le code hexadécimal tapé dans le panneau de couleur était perdu en quittant le champ par Tab ou un clic : il est appliqué.
- Un tracé de plusieurs centaines de milliers de points (SVG importé) faisait planter le calcul de ses limites.
- Un groupe sélectionné avec l'un de ses calques : le déplacement, le retournement et l'export ne s'appliquent
  plus deux fois à ce calque ; l'export de la sélection suit l'ordre d'empilement.

## 0.2.0 — 2026-10-21

### Ajouts

- **Repères d'alignement** : en déplaçant, redimensionnant (calques pivotés compris) ou dessinant, les bords et
  centres s'aimantent à ceux des autres calques ; une ligne magenta montre l'alignement. En édition de points,
  un point s'aimante aussi aux autres points du tracé.
- **Retourner** horizontalement ou verticalement la sélection (menu Outils).
- **Déplacer aux flèches** : 1 px, 10 px avec ⇧.
- **Type de point** dans l'inspecteur en édition de points : droit, miroir, déconnecté, asymétrique.
  Les poignées suivent le type choisi ; ⌥ en glissant rend une poignée indépendante.
- **Inspecteur en sélection multiple** : les réglages communs restent affichés (« Multiple » quand les valeurs
  diffèrent) et s'appliquent à tous les calques en une étape d'annulation. Un groupe sélectionné expose de même
  le remplissage, la bordure et le texte des calques qu'il contient.
- **Navigateur** : ⇧-clic sélectionne tous les calques entre le dernier cliqué et celui-ci.
- **Icônes** dans les menus Outils et Disposition, y compris dans le menu natif.
- **Icône de l'application** (macOS, Windows, Linux) et favicons pour le web.
- **Versions** macOS Intel et Linux (.AppImage, .deb, .rpm) en plus de macOS Apple Silicon.

### Modifications

- Les bordures et pointillés suivent le redimensionnement d'un calque ou d'un groupe.
- Combiner, Vectoriser le contour et Retourner sont dans le menu Outils.
- Les nouveaux calques et groupes prennent le numéro suivant le plus grand déjà utilisé : plus de doublons.
- Les documents enregistrés sont plus légers : 3 décimales pour les longueurs, 6 pour les angles et dégradés.
- Les éléments standard du menu natif sont traduits (Masquer Plume, Tout afficher, Réduire…).
- Le clic droit n'ouvre plus le menu de la page web (Recharger, Inspecter) dans l'application.
- L'épaisseur de bordure accepte les décimales.

## 0.1.0 — 2026-10-21

Première version : dessin (rectangle, ovale, plume, crayon, texte, plan de travail), édition de points, calques et
groupes, combinaison de formes, vectorisation du contour, dégradés, ombre et flou, presse-papier, ouverture de SVG,
export PDF, SVG, PNG et JPG. Interface en anglais et en français.
