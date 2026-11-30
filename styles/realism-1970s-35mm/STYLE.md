# 1970s 35mm Realism · 3D Sunrise — Style Prompt

Made from a blank page; built on Three.js r170 WebGL2 (`core/three/`) in Lemo-Opuscar.
Default size: 1080×1920 (YouTube Shorts 9:16; master renders at 2160×3840 @ 60fps).

> 1970s 35mm realism in a detailed 3D world, sunrise by default (sunset the same). Sun 5–10° up, warm orange `#F0A060`, lighting the hero from the side or three-quarter front so the lit body and long ground shadows read; no full backlight. Cool blue sky `#7FA3CF`, pink cloud undersides `#E6B2AE`; haze golden toward the sun, blue-violet away. Grade: fine grain (±3%), cool shadows, warm highlights, nothing clipped; flare and ghosts only with the sun in frame. Camera: a low Steadicam following the hero from behind up an ascent, then at the top one continuous orbit that circles, rises and pulls back over 6–8 s, showing the lit face, until the place spreads out below. References: John G. Avildsen, *Rocky* (1976); Steadicam operator Garrett Brown. Avoid: flat noon light, detail-less silhouettes, a static climax, plastic CG shine.

## 1. Essence, and what it is not

Grounded, tactile 1970s cinema shot on 35mm Kodak stock at golden sunrise inside a richly detailed 3D world: physical gravity, weathered matte materials, low-angle Steadicam presence climbing alongside a human hero, culminating in a continuous 6–8 second triumphant orbiting crane reveal where the entire place spreads out below.

- **Not plastic CG:** high surface roughness (`0.72–0.96`), organic procedural rock/earth/cloth bump & roughness textures, zero glossy specular sheen.
- **Not detail-less silhouettes / full backlight:** key sun strikes from side or three-quarter front (`5–10°` elevation) with cool sky fill (`#7FA3CF`) so body form, facial planes, and long ground shadows read clearly.
- **Not flat noon light or static climax:** low directional raking light everywhere; the climax MUST be a continuous rising, circling, pulling-back Steadicam orbit over 6–8 s.

## 2. Materials & Rendering (Three.js r170 WebGL2)

- **Detailed 3D world:** Stratified rock cliffs, carved stone steps, weathered earth, dry grass & scrub trees, human hero rig with articulated walking/climbing gait & cloth folds, and an expansive valley panorama with fields, roads, and distant village structures spreading out below.
- **Lighting rig:**
  - Key Sun: `DirectionalLight` warm orange `#F0A060` at `5–10°` elevation (~`7.5°`), angled side / three-quarter front to the hero; high-res soft shadows casting long ground shadows.
  - Sky/Bounce Fill: `HemisphereLight` cool blue `#7FA3CF` above + warm sandstone earth bounce below so shadows retain rich cool detail.
- **Custom Sky & Directional Aerial Haze:**
  - Zenith cool blue `#7FA3CF`, volumetric-style layered clouds with `#E6B2AE` pink undersides catching low sun, horizon transitioning seamlessly from warm golden haze toward the sun to cool blue-violet haze away from the sun.
- **1970s 35mm Filmic Post-Pass:**
  - Filmic Kodak shoulder roll-off (nothing clipped in highlights or crushed in shadows).
  - Split-tone grade: cool shadows, warm highlights.
  - Fine organic 35mm grain (`±3%`).
  - Subtle 35mm lens flare & spherical ghosts **strictly gated** on the sun actually being inside the frame (`uSunVisible > 0`).

## 3. Colour Logic

| Role | Hex | Usage |
|---|---|---|
| Sunrise Sun Key | `#F0A060` | Raking warm orange side/three-quarter light & golden horizon haze |
| Cool Sunrise Sky | `#7FA3CF` | Upper sky dome & cool shadow ambient fill |
| Cloud Undersides | `#E6B2AE` | Soft rose-pink lit bellies of sunrise clouds |
| Away Haze | `#7E8BB8` | Blue-violet atmospheric perspective opposite the sun |
| Cool Shadow Lift | `#243449` | Deep shadow tone — never pure dead black |

## 4. Type & Subtitles (YouTube Shorts Safe-Zone)

- Classic 1970s cinema serif (`IM Fell English`) / clean condensed subtitle typography in warm film-stock cream `#F5EAD6` with subtle soft drop shadow (no loud neon TikTok boxes) positioned strictly inside YouTube Shorts safe-zone (`Y: 1320..1460`, `X: 70..910`).

## 5. Motion & Camera Grammar

- **Ascent Phase:** Low Garrett Brown Steadicam (`~1.0–1.35 m` height) trailing the hero from behind / rear-three-quarter up the rocky carved ascent with subtle physical Steadicam float & breathing sway.
- **Summit Climax (6–8 s Continuous Orbit):** At the crest, one unbroken Steadicam move circles `~200°+` around the hero (revealing their warm three-quarter-lit face), rises smoothly, and pulls back wide until the carved mountain pass and the entire sunlit valley spread out far below.

## 6. Sound Palette

- Grounded 1970s cinema foley & warm analog brass/strings/percussion swell: dusty footsteps on stone, metallic hammer-on-chisel clinks echoing across rock walls, dry sunrise wind, distant village birds, building into an emotional triumphant brass/horn crest during the 7-second summit orbit.
