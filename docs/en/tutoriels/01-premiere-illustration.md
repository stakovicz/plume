# Your first illustration

In this tutorial, you will create a banner: a sun, a gradient ground and a title, then export it as a PNG image.
Allow a quarter of an hour. No prior knowledge is needed.

By the end, you will know how to draw shapes, color them, write text, align and group layers, save a document and
export it.

## 1. Open an empty document

Start Plume. If a document opens (Plume reopens the last one), choose **File › New** (⌘N).

The window has three areas:

- on the left, the **navigator**: the list of layers;
- in the middle, the **canvas**, where you draw;
- on the right, the **inspector**: the toolbar at the top, the selection's settings below.

Tool keys (A, O, R, T…) do nothing while you type in a field: after typing a value, click the tool in the toolbar,
or first click the canvas.

## 2. Create an artboard

An artboard is the “page” you will export.

1. Press **A** (Artboard tool). The inspector shows ready-made sizes.
2. In the **Screen** section, click **1920 × 1080** (Full HD).

![The inspector with the Artboard tool: the Screen and Paper sizes](../../img/en/tuto1-formats.webp)

A white artboard appears, framed in the window. Its name, “Full HD”, shows above it.
Plume is back to the Select tool.

![The white Full HD artboard in the middle of the window; the navigator on the left, the inspector on the right](../../img/en/tuto1-plan-de-travail.webp)

## 3. Draw the sun

1. In the toolbar, click the **Oval** tool (O key).
2. Near the top of the artboard, drag while holding **⇧**: you get a circle.
   Release the mouse before ⇧.

The circle is selected: eight handles surround it and the inspector shows its settings.

3. In the inspector, **Fill** section, click the color swatch.
4. A new shape is orange and a little transparent (70 %). In the field to the right of **Hex**, set the opacity to
   `100` then **Return**: the panel closes.
5. Open the swatch again, type `F5B700` in **Hex** then **Return**: the circle turns yellow.

   ![The color panel open on the circle: F5B700 typed in Hex, opacity 100 %](../../img/en/tuto1-couleur.webp)

6. **Border** section, set **Width** to `0` then **Return**:
   the black outline disappears.

## 4. Draw the gradient ground

1. Click the **Rectangle** tool (R) and drag across the whole width of the bottom of the artboard.
2. **Fill** section, open the color swatch and choose **Linear** at the top of the panel.

The rectangle fills with a gradient that runs top to bottom (**Angle** 180°), from orange to transparent.
Under the type selector, the bar shows its **stops**: on the left the top color, on the right the bottom one.

3. Click the left stop, set its opacity to `100` (field to the right of **Hex**) and **Return**:
   the panel closes. Open it again, click the left stop, type `2E7D32` in **Hex** and **Return**.
4. Open the panel again, click the right stop, set its opacity to `100` and **Return**;
   open it again, click the right stop, type `A5D6A7` in **Hex** and **Return**.

![The ground's linear gradient: dark green stop on the left, light green on the right, angle 180°](../../img/en/tuto1-degrade.webp)

Remove the border too: **Width** to `0`.

## 5. Write a title

1. Click the **Text** tool (T), then the middle of the artboard.
2. Type `Hello`, then **Esc** to finish typing.

The text stays selected. In the inspector's **Text** section:

3. **Font**: choose **PT Serif**.
4. **Weight**: **Bold**.
5. **Size**: `120` then **Return**.

With the Select tool, drag the text to place it under the sun. Magenta lines appear when it lines up with the
center of the artboard or of the sun: release at that moment to center it.

![The Hello title under the sun; the inspector's Text section: PT Serif, Bold, size 120](../../img/en/tuto1-texte.webp)

## 6. Align and group the sun and the title

1. Click the sun, then **⇧-click** the title: both are selected.
2. **Arrange › Align › Align Horizontal Centers** (⌥H), or the second icon of the row at the top of the inspector:
   the title is exactly centered under the sun, without hunting for the guide with the mouse.
3. **Arrange › Group Layers** (⌘G).

In the navigator, a “Group 1” layer now holds the sun and the text.

4. Triple-click “Group 1” in the navigator, type `Motif` and **Return**.
5. In the inspector, turn on the **Shadow** section's switch: the sun and the title get a drop shadow.

![The Motif group, centered and unfolded in the navigator; in the inspector, the row of alignment icons and the shadow turned on](../../img/en/tuto1-groupe.webp)

Drag the group on the canvas: the sun and the text move together. To put it back in the middle of the artboard,
keep it selected and press **⌥H**: on its own, a layer aligns on its artboard.

## 7. Save

**File › Save** (⌘S), name the file `banner` and confirm. Plume saves a `banner.plm` document that you can open again
and edit.

## 8. Export as PNG

1. **File › Export…** (⌘E).
2. **Content**: **Artboards**. **Format**: **PNG**. **Scale**: **2×**.
3. Click **Export** and choose where to save `Full HD@2x.png`.

![The Export dialog: Artboards, PNG, 2×](../../img/en/tuto1-export.webp)

Open the image: 3840 × 2160 pixels, with the sun, the title, the shadow and the gradient.

![The finished banner: a yellow sun, the Hello title, a green gradient ground](../../img/en/tuto1-resultat.webp)

## What you learned

- An **artboard** frames what you export.
- Each tool has its key (O, R, T, A), outside of typing in a field, and hands back to Select after drawing;
  **⇧** constrains (circle, square).
- The **inspector** sets up the selection: color, gradient, border, text, effects.
- **Align** places layers relative to each other, or a single layer on its artboard.
- **Group** makes several layers move and take a style together.

Next: [Drawing with the pen](../../tutoriels/02-dessiner-a-la-plume.md) (in French).
