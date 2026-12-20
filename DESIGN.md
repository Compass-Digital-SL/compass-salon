---
brand: HINDSIGHT
concept: fictional Colombo hair salon, a Compass Digital portfolio concept
colors:
  ground-top: "#E7F3EC"    # salon-tile mint, light end
  ground: "#D3EBDD"        # salon-tile mint
  ground-deep: "#BEDDCB"
  hairline: "#8DB09F"
  text-primary: "#10201A"  # green-black
  text-secondary: "#2E463B"
  text-muted: "#456055"
  accent: "#5A1846"        # dye plum: buttons, cut line, text accents (about 10:1 on mint)
  glow: "#9B3A84"          # lighter plum, only for the comb edge inside the 3D glass
  chrome: "#DFE3E8"        # mirror frames, wing backs, hand mirror (material, not a UI colour)
  error: "#B3261E"
typography:
  display: { family: "Playfair Display", style: italic, weights: [400, 500], scale: { h1: "clamp(2.4rem,5.4vw,5.2rem)/1.05", h2: "clamp(2rem,4vw,3.6rem)/1.05" }, tracking: "-0.015em" }
  body: { family: "Plus Jakarta Sans", weights: [400, 500, 600], size: "1.0625rem/1.6" }
spacing: 4px grid
radius: { control: 10px, card: 14px, panel: 18-20px, pill: 999px }
motion: { ease: "cubic-bezier(0.16,1,0.3,1)", scrub: "linear", hero-open: "1.4s" }
breakpoints: { phone: 520px, tablet: 860px }
---

# HINDSIGHT design

**Product.** A Colombo hair salon (fictional) for people who want to see the result from every side before they leave.
**Character.** Candid, polished, a little theatrical.
**World.** The three-panel salon mirror: chrome frames, vanity bulbs, a stone shelf with comb, scissors, round brush and a spray bottle. (Other candidates dropped: the cape, the basin, colour bowls and foils, the chair, the appointment book, the trolley.)
**Moment.** The 3D triptych mirror in the story. Everything else is quiet mint tile and green-black with chrome frames and one plum accent.
**Signature.** The comb-through: photos change with a sweep of hair-thin strands down the glass, edged in plum. The cut line in the booking form is the same plum.

## Story (told by the mirror, first person)
0. Closed mirror, chrome backs with the wordmark. Scroll opens it.
1. First look (consultation). 2. Wash. 3. Cut (the shelf scissors snip). 4. Colour. 5. Blow-dry.
6. Hindsight: a hand mirror rises and shows the back. Main action: **Book a chair**.

Each chapter combs a new photo into all three panels (wings show it flipped and offset, like a real side mirror), holds while the wings settle at a new angle, then the camera pushes into the centre glass.

## Patterns
- Hero: chapter-zero, a closed object that opens.
- 3D: three.js, procedural chrome triptych with a custom glass shader, PBR tools on a stone shelf, RoomEnvironment, soft shadows, drag to turn.
- Nav: hair swatch fan top-left; the current strand hangs longer with an plum ring. Phones: ring opens a list of horizontal strands.
- Form: length line. Drag the cut line on a side-profile drawing, colour strands tint the drawing, service and stylist chips, day and time of day, then a note tucked into a small mirror with WhatsApp and email buttons.
- Services: folded foils that open. Gallery: photos tucked into a big mirror frame.

## Do
- Keep the ground mint and the accent plum only; chrome is a material, not a second accent.
- Sentence case, verbs on buttons, sample data labelled.
## Don't
- No warm cream, no gradients between hues, no glass blur, no reviews or prices.
- Don't reuse this mirror, fan or length-line on another Compass page.
