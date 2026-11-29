# Lautrec Belle Époque Lithograph · 2D — Style Prompt

Made from a blank page; techniques from Silkscreen Travel Poster (`silkscreen-poster`) and Risograph Print (`risograph`) in Lemo-Opuscar.
Default size: 1080×1920 (YouTube Shorts 9:16; master renders at 2160×3840).

> Belle Époque colour lithograph after Toulouse-Lautrec. Flat colour plates with wobbly edges; figures and main shapes outlined in a loaded brush (blunt start, swelling middle, split dry tail), about 1/250 of frame width. Crachis only on shadow sides, cast shadows and glows: 1–3 px dots at 1920×1080, sparse, under 15% of the frame, a darker step of the colour beneath. Large surfaces get grouped dry-brush streaks. Palette: yellow `#F1C232`, orange-red `#E0602C`, olive `#6E7036`, black `#1D1A16` on cream stone-grained paper `#EFE3C3`, plus a muted bottle teal `#3A6466` and greyed mauve `#8E7A85`; flesh is orange-red thinned with paper `#E9B493`. Caricatured profiles with drawn faces; one large figure cropped by the frame edge in front. Flat, even light; shadows are flat plates. Camera: shallow parallax, a slow pan settling on a medium shot. Avoid: Mucha halos, smooth gradients, regular halftone, all-over speckle.

## 1. Essence, and what it is not

An 1890s Parisian stone lithograph poster alive in motion: bold theatrical silhouettes, witty caricatured profiles, flat hand-pulled ink plates on cream limestone-grained paper, and an iconic **cropped foreground figure** anchoring depth against the mid-ground drama.

- **Not Art Nouveau / Mucha:** zero ornate floral halos, zero decorative circular hair frames, zero delicate gold filigree.
- **Not smooth digital illustration:** zero linear/radial smooth gradients anywhere; lighting and shadows are **flat colour plates** plus sparse directional **crachis** spatter.
- **Not halftone / riso dots:** zero regular halftone screens and zero all-over noise speckle; dots appear strictly as organic irregular **crachis** under 15% of frame area.

## 2. Materials & Rendering

- **Paper substrate:** Cream limestone-grained poster paper `#EFE3C3` with subtle fine organic stone tooth (never pure white, never heavy digital noise).
- **Flat colour plates with wobbly edges:** Every filled polygon/shape perturbs its contour with deterministic seeded low-frequency hand-wobble (never razor-sharp CAD vectors). Plates sit slightly off-register (0.5–1.5 px organic litho kiss).
- **Loaded brush outline:** Figures and primary silhouettes are outlined in a custom calligraphic stroke engine — **blunt start, swelling middle, split dry-brush tail** — stroke width ≈ `frameWidth / 250` (~4.3 px at 1080px width, ~8.6 px at 2160px width), inked in lithograph black `#1D1A16` (or deep tinted dark).
- **Crachis spatter (strictly < 15% of frame):** Organic irregular 1–3 px spatter dots (scaled proportionally to resolution) placed **only** on shadow sides, cast shadows, and gaslight glows — always a darker step of the colour beneath, sparse and clustered near shadow boundaries.
- **Grouped dry-brush streaks:** Large flat surfaces (walls, coats, iron lattice skies, train smoke, saloon floors) carry directional bundles of 5–9 tapered dry-brush streaks (broken bristle gaps) in a near-value step of the surface plate.
- **Flat, even light:** No soft 3D shading or specular spheres. Cast shadows are flat shapes in olive `#6E7036` or litho-black `#1D1A16` with sparse crachis fringe.

## 3. Colour Logic (Fixed Channel Signature Palette)

| Role | Hex | Usage |
|---|---|---|
| Cream stone-grained paper | `#EFE3C3` | Base paper ground, highlights, unprinted space, caption plate |
| Lithograph Black | `#1D1A16` | Loaded brush outlines, cropped foreground silhouette, Eiffel ironwork, display type |
| Gaslight Yellow | `#F1C232` | Gaslight glow, gold francs, attention focal points, key highlight words |
| Vermilion Orange-Red | `#E0602C` | Seals, stamps, dramatic accents, neckties, emotional tension |
| Olive Green | `#6E7036` | Coats, wallpaper plates, cast shadows, banknotes |
| Muted Bottle Teal | `#3A6466` | Parisian evening sky plates, hotel salon drapery, train steel |
| Greyed Mauve | `#8E7A85` | Secondary attire, newspaper columns, background crowd silhouettes |
| Thinned Flesh | `#E9B493` | Orange-red `#E0602C` thinned with cream paper `#EFE3C3` for caricatured faces/hands |

## 4. Type & Subtitles (YouTube Shorts Safe-Zone)

- **Poster Display:** Antique lithographic serif (`IM Fell English`) + bold hand-cut poster display (`Lilita One`) for French Belle Époque poster banners, years, stamps, and headline plates.
- **Shorts Safe-Zone (1080×1920):** Keep all captions & key faces inside `Y: 220..1460`, `X: 70..920` (avoiding top UI, right-side like/comment icons, and bottom channel description bar).
- **Printed Caption Strip:** Never floating generic TikTok neon text. Captions sit on a wobbly hand-inked cream `#EFE3C3` or black `#1D1A16` lithograph ticket strip with a loaded-brush border, highlighting active focal words in vermilion `#E0602C` or yellow `#F1C232`.

## 5. Motion Quality

- **Characters & expressive poses:** Animated on twos (12 fps rhythmic staging) with anticipation, caricature exaggeration (raised brows, monocle glint, gesturing glove, nervous sweat drops), and follow-through.
- **Camera & shallow parallax:** Smooth on ones (60/120 fps) so pans and depth planes never judder.
- **Zero-dead-air kinetic pacing:** Visual composition or beat shifts every 2.0–3.5 s, driven tightly by the zero-dead-air voiceover timeline.

## 6. Camera Grammar

- **Signature Move:** Shallow 3-plane parallax (cropped large foreground figure at `1.22×` speed → midground drama at `1.00×` → background architectural plate at `0.78×`) with a **slow pan settling cleanly onto a medium shot**.
- **Framing invariant:** Almost every scene anchors depth with **one large caricatured figure or hand cropped boldly by the left or right frame edge in front**.
- **Transitions:** Native lithographic transitions — stone plate wipe, bold ink-brush sweep, shape match-cut (e.g. wax seal → gas lamp → train wheel), or double-plate registration snap. Zero black fades, zero soft dissolves.

## 7. Sound Palette

- **Belle Époque Parisian Cabaret / Thriller Score (Procedural + Acoustic):** Plucked upright bass / pizzicato tension, crisp accordion/harmonium dry chords, playful cabaret snare brushes, clockwork tick under heist moments.
- **Material Foley:** Lithograph stone scrape, heavy wax stamp thud, crisp Parisian newspaper rustle, gloved tap, clinking franc coins, steam locomotive hiss & chug, gendarme whistle.
- **Mix:** Voice upfront (+10 dB over bed), ducked music under narration, −14 LUFS master, 0.00s anti-swipe opening.

## 8. Native Moves

1. **Cropped Foreground Observer:** A huge caricatured profile/silhouette enters or anchors the frame edge, framing the story like a Montmartre poster.
2. **Double-Plate Registration Snap ("×2"):** Plates split slightly off-register and snap into double-struck vermilion + black ink on dramatic twists.
3. **Loaded-Brush Reveal:** A sweeping calligraphic ink outline draws across bare cream stone paper before flat colour plates stamp into place.
4. **Gaslight Crachis Bloom:** A flat yellow lamp disc expands with sparse dark-amber crachis dots radiating on the shadow side.

## 9. Pitfalls to Avoid

- Never use `createLinearGradient` or `createRadialGradient` for shading.
- Never scatter uniform speckle/noise across >15% of the frame.
- Never draw regular halftone dot grids.
- Never use circular Art Nouveau halos behind heads.
- Never leave dead air between scenes or inside narration.

## 10. Engine

Built in `/home/sadam/yt-viral-lemo-cloud/styles/lautrec-lithograph/lautrec.js`: deterministic seeded Canvas 2D renderer providing `makePaper`, `wobblyPath`, `flatPlate`, `loadedBrushStroke`, `crachisSpatter`, `dryBrushStreaks`, `caricatureHead`, `eiffelPlate`, and `captionStrip`.
