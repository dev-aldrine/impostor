---
name: neobrutalism-design
description: Design system and component conventions for building neobrutalist interfaces — thick black borders, hard offset drop shadows (no blur), flat vivid colors, and chunky high-contrast typography, built with React and Tailwind CSS. Use this skill whenever the user asks for a "neobrutalist", "brutalist", "bold", "loud", "high-contrast", or "raw/graphic-forward" UI, mentions thick borders / hard shadows / offset shadows, references sites like Gumroad, Figma community brutalist templates, or shows a screenshot with black outlines and flat bright colors, or wants a landing page / storefront / dashboard that "pops" or "demands attention." Also trigger if the user asks to restyle an existing React+Tailwind app to feel bolder, punchier, or less generic/soft-SaaS.
---

# Neobrutalism Design System

A visual language for interfaces that look intentional, loud, and structured — never soft, never generic-SaaS. Rooted in brutalist web design (raw HTML-era graphic energy) but refined with modern spacing, accessibility, and usability. Everything is built with **React + Tailwind CSS**.

The core bargain of this style: **no blur, no gradients, no subtlety — but real structure underneath.** Every element sits on a visible black outline and casts a hard, un-blurred shadow. Color is flat and saturated. Type is heavy and confident. Nothing fades in softly; things sit down decisively.

## Before building: pick a palette, don't default to one

Neobrutalism is a *structural* system (borders, shadows, weight), not a fixed palette. Don't reflexively reach for yellow+pink+mint every time — that's the "brutalist template" look, and it should be a deliberate choice, not a default. Ground the palette in the subject:

1. Pick **one background** — usually an off-white/cream (`#FDF8EE`, `#F5F0E1`) or true black/near-black for a darker variant. Avoid pure white; it reads sterile against thick black borders.
2. Pick **2–3 saturated accent colors** that fight a little (they're allowed to clash) — e.g. hot pink + acid yellow + mint, or cobalt blue + orange + lime, or violet + chartreuse + red. Pull from the subject matter when possible (a bakery brand might use egg-yolk yellow and cherry red instead of generic SaaS pink).
3. **Black** (`#0A0A0A`, not pure `#000`) is the outline/text/shadow color throughout. Keep it consistent — don't vary border color.
4. Every accent color needs a version that a black outline and black text both read clearly on top of — test contrast, don't just eyeball it.

State your 4–6 hex values before writing code, the same way you'd state a normal design plan.

## Core visual primitives

These four rules define the whole system. Apply them consistently — inconsistent application is what makes neobrutalist UI look like a template instead of a system.

### 1. Borders
- Every interactive or card-like surface gets a **solid black border, 2–4px**. Never 1px (too timid), rarely more than 4px (too heavy for small elements — reserve 4px+ for hero cards/large modules).
- Border-radius is either **0 (sharp)** or **small/pill** (`rounded-md` for cards, `rounded-full` for buttons/badges/tags) — pick one radius language per project and stay consistent. Don't mix sharp cards with pill cards in the same layout.
- No border on plain background sections — reserve borders for things that are actually a distinct surface (cards, buttons, inputs, nav, badges).

### 2. Shadows — hard offset, never blurred
This is the signature move. Shadows are flat, solid-color, and offset — they look like the element is a physical card sitting slightly in front of a solid black (or colored) copy of itself.

```css
/* Tailwind arbitrary value */
shadow-[4px_4px_0px_0px_#0A0A0A]

/* Larger elements (hero cards, modals) */
shadow-[8px_8px_0px_0px_#0A0A0A]

/* Small elements (badges, chips, buttons) */
shadow-[2px_2px_0px_0px_#0A0A0A]
```
- **No blur radius, ever.** `box-shadow: 4px 4px 0px 0px #0A0A0A` — third value is always `0`.
- Shadows should point the same direction (down-right is standard) across the whole page. Consistency of angle matters more than the exact offset size.
- On hover/press, animate the shadow, not just opacity — see Interaction states below. This is what makes the style feel tactile rather than decorative.

### 3. Color — flat and saturated, no gradients
- Every fill is a **flat, single, saturated color**. No gradients, no soft tints, no translucency (except deliberate `bg-black/80` overlays for modals).
- Contrast is the whole point: black text on bright yellow, black borders on hot pink, cream background against a black nav bar. If two adjacent blocks feel too similar, that's a signal to increase contrast, not soften it.
- Reserve black-fill blocks (nav bars, footers, sale banners) for 1–2 spots per page as anchors — don't let black backgrounds dominate, or the palette loses its punch.

### 4. Typography — heavy, confident, a little oversized
- Headlines: extra-bold to black weight sans-serif (`font-extrabold` / `font-black`), tight leading, often with one word given a treatment (underline, highlight color, or different weight) to create a focal point — see hero example below.
- Body copy stays legible: regular/medium weight, comfortable line-height, don't apply the "loud" treatment to paragraphs.
- Numbers/stats get oversized treatment (`text-4xl` to `text-6xl`, `font-black`) — brutalist layouts love a big blunt number with a small label under it.
- Labels/eyebrows are small, uppercase, letter-spaced, and often live inside a bordered pill or chip rather than as plain text.

## Interaction states (this is what separates neobrutalism from just "a bordered box")

Buttons and clickable cards should feel like physical objects you're pressing:

```jsx
// Default: offset shadow, sitting "up"
className="shadow-[4px_4px_0px_0px_#0A0A0A] translate-x-0 translate-y-0"

// Hover: shadow grows slightly, element lifts
className="hover:shadow-[6px_6px_0px_0px_#0A0A0A] hover:-translate-y-0.5"

// Active/pressed: shadow disappears, element moves into the shadow's old position
className="active:shadow-[0px_0px_0px_0px_#0A0A0A] active:translate-x-[4px] active:translate-y-[4px]"
```
Always pair `transition-all duration-100` (fast — brutalist motion is snappy, not eased/floaty) with these states. A 300ms ease-out transition will make the whole thing feel like generic soft-UI wearing a brutalist costume.

## Component recipes

### Button (primary)
```jsx
function Button({ children, variant = "primary", ...props }) {
  const variants = {
    primary: "bg-yellow-400 hover:bg-yellow-300",
    secondary: "bg-white hover:bg-gray-50",
    accent: "bg-pink-400 hover:bg-pink-300",
  };
  return (
    <button
      className={`
        ${variants[variant]}
        border-[3px] border-black rounded-full
        px-6 py-3 font-bold text-black
        shadow-[4px_4px_0px_0px_#0A0A0A]
        hover:shadow-[6px_6px_0px_0px_#0A0A0A] hover:-translate-y-0.5
        active:shadow-[0px_0px_0px_0px_#0A0A0A] active:translate-x-[4px] active:translate-y-[4px]
        transition-all duration-100
      `}
      {...props}
    >
      {children}
    </button>
  );
}
```

### Card
```jsx
function Card({ children, accent = "bg-white" }) {
  return (
    <div className={`
      ${accent} border-[3px] border-black rounded-lg
      shadow-[8px_8px_0px_0px_#0A0A0A]
      p-6
    `}>
      {children}
    </div>
  );
}
```

### Badge / pill / tag
```jsx
function Badge({ children, color = "bg-mint-300" }) {
  return (
    <span className={`
      ${color} inline-flex items-center gap-1
      border-2 border-black rounded-full
      px-3 py-1 text-sm font-bold
      shadow-[2px_2px_0px_0px_#0A0A0A]
    `}>
      {children}
    </span>
  );
}
```

### Stat block
```jsx
function Stat({ value, label }) {
  return (
    <div>
      <div className="text-4xl font-black text-black leading-none">{value}</div>
      <div className="text-sm text-gray-600 mt-1">{label}</div>
    </div>
  );
}
```

### Top nav
```jsx
function Nav() {
  return (
    <nav className="bg-[#FDF8EE] border-b-[3px] border-black px-6 py-4 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-pink-400 border-2 border-black rounded-md" />
        <span className="font-black text-lg tracking-tight">BRAND</span>
      </div>
      <div className="flex gap-3">
        {/* nav items as bordered icon buttons, see Button recipe */}
      </div>
    </nav>
  );
}
```

### Input field
```jsx
function Input(props) {
  return (
    <input
      className="
        border-[3px] border-black rounded-md
        px-4 py-3 bg-white font-medium
        placeholder:text-gray-400
        focus:outline-none focus:shadow-[4px_4px_0px_0px_#0A0A0A]
        transition-all duration-100
      "
      {...props}
    />
  );
}
```

### Hero pattern (headline + emphasized word + stacked/offset visual)
For hero sections, stack 2–3 rotated/offset bordered cards behind the main visual to create depth without gradients or blur — e.g. a small yellow card peeking out from behind a larger pink-bordered card, offset by `rotate-2` / `-rotate-1` and a few pixels of translation. Emphasize one word in the headline with an accent color and underline (`decoration-4 underline-offset-4`) rather than italics or gradient text.

## Tailwind config additions

```js
// tailwind.config.js
export default {
  theme: {
    extend: {
      colors: {
        cream: "#FDF8EE",
        ink: "#0A0A0A",
        // define your 2-3 accents here per project, e.g.:
        // brand: { yellow: "#FFC700", pink: "#FF5C8A", mint: "#7FE8C9" }
      },
      boxShadow: {
        brutal-sm: "2px 2px 0px 0px #0A0A0A",
        brutal: "4px 4px 0px 0px #0A0A0A",
        brutal-lg: "8px 8px 0px 0px #0A0A0A",
      },
      borderWidth: {
        3: "3px",
      },
    },
  },
};
```
Prefer these `shadow-brutal*` utilities over repeating arbitrary values once the config is in place.

## Do / Don't

**Do**
- Keep shadow direction and border width consistent across the whole page.
- Let flat color do the contrast work instead of shading or gradients.
- Make hover/active states move the element and its shadow, not just fade opacity.
- Leave generous whitespace around loud elements — brutalism needs breathing room to read as intentional rather than cluttered.

**Don't**
- Don't add `blur()`, soft shadows, gradients, or translucent glassmorphism panels — mixing these with hard shadows reads as an accident, not a hybrid style.
- Don't use more than 3–4 accent colors on one view; more starts to look chaotic instead of confident.
- Don't apply the border+shadow treatment to *every* element on a page (paragraph text, icons, dividers) — reserve it for genuine surfaces (cards, buttons, inputs, nav, badges) or the hierarchy collapses.
- Don't use thin 1px borders or soft `rounded-2xl`+ radii — both undercut the "raw, structural" feeling.
- Don't ease/slow the hover transitions — keep them under ~150ms.
