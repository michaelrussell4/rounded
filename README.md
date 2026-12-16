# Rounded

**A Renaissance-inspired mastery ledger across the Seven Arts.**

Rounded helps curious people cultivate breadth *and* depth across life — from running, climbing, and swordplay to piano, theology, woodworking, gardening, and cooking — without turning curiosity into cartoonish streak-guilt.

## The Seven Arts (Fixed Pillars)

Grounded in the classical *Seven Liberal Arts*, the *Seven Mechanical Arts*, and *Gymnastike*:

1. **Body & Sport** — Athletics, endurance, strength, climbing, martial arts
2. **Letters & Lore** — Languages, literature, theology, philosophy, history, rhetoric
3. **Science & Strategy** — Math, STEM, computing, electronics, chess & strategy
4. **Arts & Music** — Instruments, ear training, composition, drawing, photography
5. **Craft & Trades** — Woodworking, home DIY, electrical, automotive, leatherwork
6. **Field & Nature** — Backpacking, navigation, gardening, foraging, archery
7. **Hearth & Stewardship** — Cooking, sourdough baking, hospitality, finance, leadership

## 3-Layer Taxonomy

- **Layer 1 — Fixed Pillars:** The 7 Pillars keep every Compass chart and leaderboard comparable.
- **Layer 2 — The Canon (`data/canon.json`):** Curated disciplines with 4 classical ranks (*Apprentice → Journeyman → Craftsman → Master*). Counts toward Ranked Leaderboards.
- **Layer 3 — The Workshop:** Community-proposed and personal uncanonized pursuits tagged to a Pillar. Users can adopt them onto their profile and upvote favorites toward Canonization (10+ votes).

## Features in This Skeleton

- **7-Point Da Vinci Compass (`js/radar.js`):** Live SVG heptagon showing breadth and depth.
- **Honor System + Proof Showcase:** Check off Canon benchmarks with optional reflection notes, dates, and photo/showcase URLs.
- **Optional Knowledge Trials (`data/trials.json`):** Built-in guild examinations that award a **Verified Theory Crest**.
- **Breadth-Weighted Leaderboard:** Rewards balanced growth across all 7 Pillars (`(Feats × 10 + Trials × 25) × Breadth Multiplier`).
- **Local-First + Phase 2 Cloud Sync:** Works immediately in `localStorage` with JSON export/import, plus a ready-to-deploy Google Apps Script skeleton (`backend/Code.gs`) for Google Sheets + Google Sign-In sync.

## Project Structure

```text
rounded/
├── index.html
├── css/
│   ├── theme.css
│   └── components.css
├── data/
│   ├── pillars.json
│   ├── canon.json
│   └── trials.json
├── js/
│   ├── state.js
│   ├── scoring.js
│   ├── radar.js
│   ├── api.js
│   └── app.js
└── backend/
    └── Code.gs
```
