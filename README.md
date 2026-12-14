> **[ 🇬🇧 Read in English ](README.md) | [ 🇷🇺 На русском ](README.ru.md)**

# ⚜️ DnD Dashboard — Master Suite

**All-in-one desktop companion for D&D 5e Dungeon Masters:** interactive DM Table, physical Trials Workshop with procedural audio, content generators, and SRD 5e references — all in a sleek, modern desktop app.

[![Electron](https://img.shields.io/badge/Electron-42-47848F?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![D&D 5e](https://img.shields.io/badge/D%26D-5e-8B0000)](https://www.dndbeyond.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## [Download DnD Dashboard 2.3.0 for Windows x64](https://github.com/KweNy3223/dnd_dashboard/releases/download/v2.3.0/DnD.Dashboard.Setup.2.3.0.exe)

The app opens maximized. Choose Classic with top tabs or Dark Fantasy with a sidebar in Settings. Both layouts support light and dark modes.

![DM Table in Dark Fantasy](docs/screenshots/fantasy.png)

### Quick start

- Press **Alt+M** to add a module. The grid button above the trash can arranges windows around pinned cards.
- **Alt+D** rolls a d20. Open **Settings → Dice** to choose from six presets, customize colors or adjust animation and sound. Dice sounds are off by default.
- **Ctrl+K** searches tools and materials. Use Campaigns to organize scenes, keep a journal and save table layouts.
- Before upgrading, export your data as JSON in Settings. On first launch, 2.3.0 migrates your previous save from the same profile to a local `workspace.json` file. Find backups under **Settings → Previous versions**.

## ✨ Features

### 🎲 DM Table
A modular workspace where each tool is a draggable, resizable card with persistent state and layout:
- **Initiative Tracker** — tracks initiative order, AC, current/max HP, and conditions.
- **Dice Roller** — choose a die, quantity and modifier, then review the roll history.
- **Tasks and resource counters** — track objectives, spell slots and supplies.
- **Scratchpad (Notes)** — quick notes with autosave, JSON scene export & import.
- **Session Timer** — countdown timer with audio alert.
- **Effect Tracker** — track spell concentration and condition durations round by round.
- **Boss Tracker** — epic health bar, legendary resistances, and legendary actions.

### ⚔️ Trials Workshop (Interactive Skill Checks)
Five physical mini-games for roleplaying skill checks instead of flat d20 rolls, powered by **procedural Web Audio API sound synthesis**:

| Trial | Mechanic |
| --- | --- |
| 🗝️ **Lockpicking** | Skyrim-inspired lock kinematics: pick angle, tension wrench control, pick breakage |
| 🎒 **Pickpocketing** | Target vigilance, living NPC eye tracking, belt tension & grab timing |
| 💣 **Trap Disarming** | 4 mechanisms: tripwire, clockwork gearwork, balance scale plate, poison gas manometer |
| 🔮 **Arcane Runes** | Concentric puzzle rings, conduit alignment, elemental flow balancing |
| 🧪 **Alchemy & Brewing** | Canonical D&D 5e potion recipes, crucible heat control, reagent balance |

**DM Curtain:** Set custom DC, character bonuses, roll behind the screen, or hand off control to players.

### 📜 Procedural Content Generators
- **NPC Generator** — 18 races, 49 professions, 24 voice-acting profiles with speech mannerisms, secrets, and session bookmarking.
- **Taverns & Inns** — ambience, local rumors, food & drink menus with Constitution saving throws, lodging tiers.
- **Shops & Merchants** — district wealth scaling, showcase items, secret counter lots, security checks.
- **Quests & Bounties** — hooks, objectives, twists, and rewards.
- **Encounters** — combat, social, travel hazards, and weather events by biome.
- **Dungeon Rooms** — architecture, sensory details, hazards, and room dressing.
- **Loot & Treasures** — scaled by encounter CR, art objects, gems, and coins.

**One-Click Table Integration:** Send monsters directly to the Initiative Tracker and notes/loot straight to the Scratchpad via toast notifications.

### 📖 References & Calculators
- **D&D 5e Rules Reference** — live search across conditions, combat actions, cover, exhaustion, rest, and concentration.
- **Price Handbook** — canonical prices for adventuring gear, weapons, armor, mounts, and services.
- **Loot Calculator** — party loot splitting and coin weight conversion.

---

## 🖼️ Screenshots

| DM Table | Trials Workshop |
| :---: | :---: |
| ![DM Table](docs/screenshots/master-table.png) | ![Trials Workshop](docs/screenshots/trials-workshop.png) |

| NPC Generator | Tavern & Inn Generator |
| :---: | :---: |
| ![NPC Generator](docs/screenshots/generator-npc.png) | ![Tavern Generator](docs/screenshots/generator-tavern.png) |

| Encounter Generator | Rules & Reference Guide |
| :---: | :---: |
| ![Encounter Generator](docs/screenshots/generator-encounters.png) | ![Rules Reference](docs/screenshots/rules.png) |

---

## 🎨 Design System
- **Classic dark theme:** Deep slate `#1e1f22`, card surfaces `#2b2d31`, clean typography.
- **Window controls:** native Windows controls overlay integrated directly into the top navigation.
- **Bilingual Interface:** Automatic system language detection (`ru` for Russian OS, `en` for all other languages) with instant manual switching in Settings.

---

## 🧱 Tech Stack

- **Electron 42** — Cross-platform desktop shell.
- **React 19** — Reactive UI and modular state management.
- **Vite 7 + electron-vite 5** — Fast bundling and hot module replacement.
- **React Router 7** — Fluid tab-based navigation.
- **react-rnd** — Free-form draggable and resizable DM Table cards.
- **lucide-react** — Minimalist fantasy & tabletop iconography.
- **Web Audio API** — Procedural trial effects and [recorded dice rolls by Wuzzy](src/renderer/assets/dice-audio.md) (CC0).
- **Pure CSS3** — Handcrafted modern dark design system without bulky external UI frameworks.

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (22.12 or later)
- npm / yarn

### Installation & Development
```bash
# 1. Clone repository
git clone https://github.com/KweNy3223/dnd_dashboard.git
cd dnd_dashboard

# 2. Install dependencies
npm install

# 3. Start development server with live preview
npm start

# 4. Build web bundle
npm run build

# 5. Build Windows installer (.exe)
npm run build:win
```

---

## 📦 Releases & Downloads
Prebuilt Windows `.exe` installers are available under the [Releases](https://github.com/KweNy3223/dnd_dashboard/releases) tab. Run the installer to get started. Node.js is only required for development.

---

## 📄 License
This project is licensed under the [MIT License](LICENSE).
