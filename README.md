<p align="center">
  <img src="public/logo.png" alt="EmoLens Logo" width="120" height="120" />
</p>

<h1 align="center">EmoLens</h1>

<p align="center">
  <strong>AI Body-to-Emotion Translator for Neurodivergent Youth</strong>
</p>

<p align="center">
  <em>Instead of asking "How do you feel?" — a question many cannot answer —<br/>EmoLens asks "What does your body feel like?" and uses AI to bridge the gap.</em>
</p>

<p align="center">
  <a href="#-the-problem"><img src="https://img.shields.io/badge/Track_2-AI_for_Connection_%26_Wellbeing-8ecae6?style=for-the-badge&labelColor=1a1b2e" alt="Track 2 — AI for Connection & Wellbeing" /></a>
  <a href="#-tech-stack"><img src="https://img.shields.io/badge/Next.js_16-black?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js 16" /></a>
  <a href="#-ai-architecture"><img src="https://img.shields.io/badge/GPT--OSS_120B_on_Groq-F55036?style=for-the-badge" alt="GPT-OSS 120B on Groq" /></a>
  <a href="#-ai-architecture"><img src="https://img.shields.io/badge/LangGraph_JS-1C3C3C?style=for-the-badge&logo=langchain&logoColor=white" alt="LangGraph JS" /></a>
  <a href="#-3d-body-mapping"><img src="https://img.shields.io/badge/Three.js-1B2CB8?style=for-the-badge&logo=three.js&logoColor=white" alt="Three.js" /></a>
  <a href="#-data--privacy"><img src="https://img.shields.io/badge/Saved_words-On_device-10163F?style=for-the-badge" alt="Saved words stay on the device" /></a>
</p>

<p align="center">
  <strong><a href="https://emo-lens-navy.vercel.app/">🚀 Live Demo</a></strong> · 
  <a href="#-quick-start">Quick Start</a> · 
  <a href="#-the-problem">The Problem</a> · 
  <a href="#-how-it-works">How It Works</a> · 
  <a href="#-features">Features</a> · 
  <a href="#-tech-stack">Tech Stack</a> · 
  <a href="#-ai-architecture">AI Architecture</a> · 
  <a href="#-future-scope">Future Scope</a>
</p>

---

## The Problem

### The Alexithymia Gap

**Alexithymia** — the inability to identify and describe one's own emotions — affects approximately **50% of autistic individuals**, compared to roughly 10% in the general population (Cambridge Research, 2024). For neurodivergent youth aged 10–18, this creates a devastating cascading failure:

```
Physical Sensation → Cannot Name Emotion → Cannot Communicate Distress
        → Escalation → Meltdown / Shutdown → Shame & Confusion
```

Every existing tool makes the same mistake: they ask **"How do you feel?"** — the exact question someone with alexithymia *cannot answer*. It's like asking someone who's lost their glasses to "just look harder."

### What Clinical Research Tells Us

NIH network analysis (2026) established that **"difficulty describing feelings" links directly to anxiety and depression** in neurodivergent populations. But the research also revealed a pathway forward:

> Clinical interoception research (2025–2026) has established that the pathway to emotional awareness for alexithymic individuals is **body-first, not label-first**.

The body already knows. The vocabulary is missing. **EmoLens bridges that gap.**

### The Competitive Landscape

| Existing Tool | Fatal Flaw |
|:---|:---|
| Zones of Regulation | Requires a trained therapist |
| Mightier | $50/month + proprietary hardware |
| Mood Meter | Asks "how do you feel?" (circular) |
| How We Feel | Same label-first approach |
| Generic AI Chatbots | Unscaffolded, no body awareness |

**EmoLens is the first tool to start from the body, not the label.**

---

## How It Works

EmoLens follows a clinically-informed, four-step flow that translates physical sensations into emotional vocabulary:

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   1. TAP        │     │   2. DESCRIBE    │     │   3. MAP        │     │   4. SHARE      │
│                 │     │                  │     │                 │     │                 │
│  Select zones   │────▷│  Choose body     │────▷│  AI translates  │────▷│  Get coping     │
│  on the 3D      │     │  sensations &    │     │  sensations to  │     │  strategies &   │
│  body model     │     │  set intensity   │     │  emotions       │     │  communication  │
│                 │     │                  │     │                 │     │  cards          │
└─────────────────┘     └─────────────────┘     └─────────────────┘     └─────────────────┘
```

**Step 1 — Tap Where You Feel It:** Users interact with a 3D human body model, selecting from 26 body areas (head, chest, stomach, hands, etc.), on the figure or from a list

**Step 2 — Describe What You Feel:** For each zone, users select sensations — tightness, tingling, warmth, pressure, heaviness — and set intensity on a 1–5 scale

**Step 3 — AI Maps Your Emotions:** A LangGraph-powered AI pipeline analyzes the constellation of body signals and suggests 2–4 emotion hypotheses. Users confirm or remap ("None of these feel right")

**Step 4 — Share Your Way:** Get personalized coping strategies and a **Communication Card** — a shareable visual card that tells parents, teachers, or therapists *"This is what I'm feeling and what helps me"*

---

## Features

### Interactive 3D Body Mapping
- **26 body areas** on an original 3D figure. Touch one, or use the matching text list, which works with a keyboard or screen reader and without 3D
- Every sensation has its own **living ring pattern** on the skin: "tight" closes in, "buzzing" shivers, "heavy" sags
- **The number of rings is the intensity**, 1 to 5, so strength never depends on colour alone
- Two neutral figures to choose from, front and back

### AI-Powered Emotion Translation
- **LangGraph JS** stateful directed graph — not a simple chain, but a multi-node workflow with branching logic
- **Dual LLM architecture**: GPT-OSS 120B answers first, GPT-OSS 20B steps in if it can't, both on Groq
- Human-in-the-loop: users confirm or reject suggestions with up to 2 remapping cycles
- Crisis detection: monitors for distress signals and routes to 988 Suicide & Crisis Lifeline
- Never diagnoses — always uses language like *"This might be..."*

### Personal Emotion Dictionary
- **Local-first learning engine** that maps recurring body sensation patterns to emotions over time
- Each user builds their own vocabulary — their body, their patterns, their words
- Dictionary data feeds back into AI for increasingly personalized results
- Each word shows its own ring pattern, and appears on the 3D figure as you browse

### Communication Cards
- Exportable, shareable cards designed for non-verbal communication
- Contains: emotion label, body signals, intensity level, validation message, and personalized coping strategies
- Navigable via unique URLs — save and revisit any card
- Perfect for showing a teacher, parent, or therapist *"This is what's happening and what helps me"*

### Evidence-Based Coping Engine
- AI-generated coping strategies personalized to the specific emotion and body patterns
- Sensory-preference filtering for neurodivergent-friendly suggestions
- "Was this helpful?" feedback loop that improves suggestions over time
- Strategies include: sensory regulation, cognitive techniques, social scripting, and physical grounding

### Privacy-First Architecture
- **No accounts** — nothing to sign up for or sign in to
- Saved words and cards live in the browser's own database, with no copy on a server
- Zero PII required at any point

---

## Tech Stack

### Frontend
| Technology | Purpose |
|:---|:---|
| **Next.js 16** (App Router) | Full-stack React framework with server-side API routes |
| **React 19** | UI component library |
| **TypeScript** | End-to-end type safety |
| **CSS Modules** | Scoped styling on a small set of design tokens |
| **View Transitions** | Pages change around the 3D figure, which never reloads |
| **Native `<dialog>` and popovers** | Focus, Escape and layering handled by the browser |

### 3D Engine
| Technology | Purpose |
|:---|:---|
| **Three.js** | WebGL rendering, one canvas shared by every page |
| **Custom GLSL shaders** | Ring patterns, pigment surface, soft wall shadow, contour-line reveal |
| **`scripts/build-figures.mjs`** | Sculpts both figures in code and exports them as compressed GLB |

### AI & Orchestration
| Technology | Purpose |
|:---|:---|
| **LangGraph JS** | Stateful directed graph for multi-step AI workflows |
| **GPT-OSS 120B** (Groq) | Primary LLM for words, coping strategies and cards |
| **GPT-OSS 20B** (Groq) | Backup LLM with its own rate limit |
| **Zod** | Runtime schema validation for AI outputs |

### Data
| Technology | Purpose |
|:---|:---|
| **IndexedDB** (via `idb`) | Everything a person saves, kept in their own browser |
| **Zustand v5** | Client-side state management |

### Design & UX
| Technology | Purpose |
|:---|:---|
| **Anybody** (variable) | Display type and sensation words, from half to one and a half times normal width |
| **Atkinson Hyperlegible Next** | Reading text, drawn by the Braille Institute so letters are hard to mix up |
| **Comfort settings** | Day or night, moving or still, text size, letter spacing, contrast |
| **`prefers-reduced-motion`** | Stops CSS, page transitions and the 3D engine itself |

---

## AI Architecture

EmoLens uses a **LangGraph JS StateGraph** — a directed graph with persistent state, not a simple prompt chain. The graph runs server-side in Next.js API routes.

```
                    ┌──────────────┐
                    │  User Input  │
                    │  (Body Data) │
                    └──────┬───────┘
                           │
                    ┌──────▼───────┐
                    │  parseBody   │ ← Validates input + crisis detection
                    └──────┬───────┘
                           │
                  ┌────────▼────────┐
                  │  mapEmotion     │ ← GPT-OSS 120B (primary)
                  │                 │   GPT-OSS 20B (backup)
                  └────────┬────────┘
                           │
              ┌────────────▼────────────┐
              │  HTTP Pause             │ ← Human-in-the-loop
              │  (User selects emotion  │
              │   or requests remap)    │
              └────┬───────────────┬────┘
                   │               │
            ┌──────▼──────┐  ┌─────▼──────┐
            │ "None fit"  │  │  Selected  │
            │   Remap     │  │  Emotion   │
            │  (max 2x)   │  │            │
            └──────┬──────┘  └─────┬──────┘
                   │               │
                   └───────┬───────┘
                           │
           ┌───────────────▼───────────────┐
           │     Parallel Execution        │
           │                               │
           │  ┌─────────────────────────┐  │
           │  │  updateDictionary       │  │ ← Deterministic pattern merge
           │  │  suggestCoping          │  │ ← Same two models
           │  │  generateCard           │  │ ← Communication card output
           │  └─────────────────────────┘  │
           └───────────────┬───────────────┘
                           │
                    ┌──────▼───────┐
                    │   Results    │
                    │   Page       │
                    └──────────────┘
```

### Dual LLM Strategy

| Model | Role | Why |
|:---|:---|:---|
| **GPT-OSS 120B** | Asked first, for words, coping strategies and cards | Clear, specific answers in 1–2 seconds |
| **GPT-OSS 20B** | Asked if the first gives no usable answer within 5 seconds | Has its own rate limit, so one model running out doesn't stop the other |

If neither gives an answer the app can use, people get a built-in list, and the app says so. Every failure is logged as `[ai]`, without anything the person shared.

Both run on [Groq](https://groq.com), which doesn't train on what is sent and by default doesn't keep it. Gemini isn't used, because [its terms](https://ai.google.dev/gemini-api/terms) rule out apps for people under 18.

### Safety Guardrails

- **Crisis Detection**: Monitors for keywords ("hurt myself", "want to die") or 3+ max-intensity zones combined with numbness → immediately routes to **988 Suicide & Crisis Lifeline** and halts AI mapping
- **Never Diagnoses**: All suggestions are framed as hypotheses (*"This might be..."*) — never clinical labels
- **Age-Appropriate Language**: All AI output is validated against 6th–8th grade reading level
- **Prompt Injection Defense**: XML delimiter wrapping and DOMPurify sanitization
- **Rate Limiting**: Custom sliding window middleware (10 check-ins/minute per IP)

### Cost

The AI runs on Groq's **free plan**: 100 requests a day for each model. A full check-in takes three requests, so that covers about 65 check-ins a day. After that, people get the built-in list until the limit resets.

---

## 3D Body Mapping

The 3D body model is the centerpiece of EmoLens — designed so that a neurodivergent teen looks at it and feels *"I can do this"*, not *"This is a medical exam."*

### Technical Specifications

| Spec | Value |
|:---|:---|
| Body areas | 26, stored on every vertex of the model |
| Figures | Two original, neutral mannequins (`scripts/build-figures.mjs`) |
| Size | About 300 KB each, meshopt-compressed GLB |
| Surface | Matte ultramarine pigment with baked soft light |
| Shadow | Real cast shadow on the wall, softer with distance |
| Fallback | The list of body areas becomes the whole interface if WebGL fails |

### Reading the rings

| Rings | Meaning |
|:---|:---|
| 1 | Barely there |
| 2 | Mild |
| 3 | Clear |
| 4 | Strong |
| 5 | Very strong |

Colour groups sensations by kind (heat, cold, pressure, energy, pain, unease, faintness). The pattern and look of all 46 words live in `src/stage/looks.ts`.


---

## Data & Privacy

### What Stays on the Device

Everything a person saves is kept in their own browser, in an IndexedDB database called `emolens-local`:

| Store | What it holds |
|:---|:---|
| `dictionary` | Saved words, with the body patterns and coping strategies for each |
| `cards` | Saved communication cards |
| `copingLog` | Which coping strategies helped |

There is no account and no backup. Clearing the browser deletes everything, and a new device starts empty.

### What Leaves the Device

A check-in sends the marked body areas, the sensations, the optional note and the saved words to EmoLens's server. The server passes the areas, sensations and saved words to the AI service (Groq) and checks the note for signs of danger. EmoLens has no database on a server.

---

## Design Philosophy

> *"Calm over clever. Everything breathes. Nothing sudden, nothing bouncy."*

| Principle | Implementation |
|:---|:---|
| **Two inks** | Ultramarine and celadon. Day prints blue on green, night swaps them. Any other colour on screen is a sensation |
| **Rings are the language** | The same contour rings are the map, the loading state, the cards, the dictionary and the logo |
| **Words look like they feel** | "Tight" is narrow, "swollen" is wide, "numb" is faint |
| **Sensory-safe** | Follows the device's light and motion settings, with a Still mode that stops everything; no sound |
| **Zero emojis** | Emojis are ambiguous and culturally inconsistent |
| **WCAG 2.1 AA** | Text contrast of at least 5:1 in both lights; full keyboard use; 44px touch targets |


---

## Project Structure

```
emolens/
├── public/
│   ├── logo.png                    # App logo
│   └── figures/                    # The two 3D figures (generated)
├── scripts/
│   └── build-figures.mjs           # Sculpts the 3D figures
├── src/
│   ├── app/
│   │   ├── page.tsx                # Landing page
│   │   ├── checkin/                # Body check-in flow
│   │   ├── results/                # AI results & coping strategies
│   │   ├── dictionary/             # Personal emotion dictionary
│   │   ├── card/[id]/              # Shareable communication cards
│   │   └── api/
│   │       └── checkin/            # LangGraph AI pipeline
│   ├── components/
│   │   ├── home/                   # Hero, scroll chapters, word wall
│   │   ├── checkin/                # Body list, sensation panel, reading state
│   │   ├── results/                # Suggestions, things that help, crisis screen
│   │   ├── card/                   # Hold-up card, lanyard, saving and sharing
│   │   ├── words/                  # My words (the dictionary)
│   │   ├── shell/                  # Header, footer, comfort settings, logo
│   │   └── ui/                     # Buttons, sheet, ring artwork, strength control
│   ├── stage/                      # The 3D stage: engine, shaders, sensation looks
│   ├── lib/
│   │   ├── ai/                     # LangGraph graph, nodes, LLM config
│   │   ├── prompts/                # All AI system/user prompts
│   │   ├── db/                     # On-device storage (IndexedDB)
│   │   ├── store/                  # Zustand state stores
│   │   └── utils/                  # Card pictures, ring fingerprints
│   ├── constants/                  # Sensation vocabulary
│   ├── hooks/                      # useWide
│   └── types/                      # TypeScript types for saved data
└── package.json
```

---

## Quick Start

### Prerequisites

- **Node.js** 18+
- **npm** 9+
- A [Groq](https://console.groq.com) API key (free tier)

### 1. Clone & Install

```bash
git clone https://github.com/z-lovejeet/EmoLens.git
cd EmoLens
npm install
```

### 2. Configure Environment

Create a `.env.local` file in the project root:

```env
# AI Models
GROQ_API_KEY=your_groq_api_key
```

### 3. Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — EmoLens is ready.

### 4. Deploy to Vercel

```bash
npm run build      # Verify build succeeds locally
```

Then deploy via [Vercel](https://vercel.com):
1. Import the GitHub repository
2. Add all environment variables from `.env.local` to the Vercel project settings
3. Deploy — Vercel auto-detects Next.js and configures everything

---

## User Personas

### Maya, 13 — Autistic + ADHD
> *"I freeze when someone asks 'what's wrong?' My meltdowns get called defiance. I need a way to show my teacher what's happening without having to find the words myself."*

**Uses EmoLens to:** Generate Communication Cards to hand to teachers during overwhelm.

### Kai, 16 — Autistic, High Alexithymia
> *"I tell my therapist everything is 'fine' or 'not fine.' There's nothing in between. Therapy feels wasted because I can't give them data."*

**Uses EmoLens to:** Build a Personal Emotion Dictionary and bring body-pattern data to therapy sessions.

### Priya, 42 — Parent
> *"I watch my son Arjun shut down and I can't reach him. I don't know if he's angry, scared, or in pain. I just want to understand."*

**Uses EmoLens to:** Receive Communication Cards from Arjun that explain what he's feeling and what helps.

---

## Performance Targets

| Metric | Target | Notes |
|:---|:---|:---|
| First Contentful Paint | < 1.5s | Optimized font loading, code splitting |
| 3D Model Load | < 1s | About 300 KB, one figure at a time |
| AI Mapping Latency | < 5s | Dual LLM with automatic failover |
| Mobile FPS | 30+ | Capped pixel count that drops further on slow devices; sleeps when still or hidden |
| JS Bundle | < 400KB gzipped | Including Three.js, loaded after the page |
| Total Page Weight | < 1MB | Home page, including fonts and the 3D figure |

---

## Resilience & Fallbacks

EmoLens is built with a 4-layer fallback architecture to ensure it **never leaves a user stranded**:

| Layer | Condition | Fallback |
|:---|:---|:---|
| **LLM Primary** | GPT-OSS 120B available | Full AI emotion mapping |
| **LLM Fallback** | No usable answer within 5 seconds | Auto-switch to GPT-OSS 20B |
| **Static Fallback** | Both LLMs fail | Pre-mapped sensation → emotion JSON lookup table |
| **3D Fallback** | WebGL crashes or unsupported | The full list of body areas, which works on its own |

---

## Future Scope

### v1.1 — Enhanced Experience
- **PWA Offline Support** — Full service worker for complete offline functionality
- **PDF Therapist Export** — Generate professional reports for clinical sessions
- **Multi-language Support** — Spanish, Mandarin, Hindi localization

### v1.5 — Connected Health
- **Apple Watch Integration** — Heart rate data as additional body signal input
- **Guided Interoception Training** — Structured body-awareness exercises
- **Anonymized Community Dictionary** — Aggregate learning from opt-in users

### v2.0 — Institutional
- **School Admin Dashboard** — Aggregate wellbeing insights for student support teams
- **Therapist Portal** — Dedicated view for clinical professionals
- **Wearable Ecosystem** — Integration with biosensors and smartwatches

---

## Research Foundation

EmoLens is grounded in peer-reviewed clinical research:

- **Interoception & Alexithymia** — NIH network analysis (2026) linking "difficulty describing feelings" to anxiety/depression
- **Body-First Emotional Awareness** — Clinical interoception research (2025–2026) establishing somatic pathways for alexithymic individuals
- **Alexithymia Prevalence** — Cambridge Research (2024): ~50% of autistic individuals experience alexithymia vs. ~10% in the general population
- **TAII Framework** — Technology-Aided Instruction and Intervention systematic review for neurodivergent populations
- **Neurodiversity-Affirming Design** — Participatory co-design methodology following IncludAI criteria

---

## License

**Copyright © 2026 Lovejeet Singh. All Rights Reserved.**

This repository and its source code, designs, and assets are proprietary. No portion of this software may be copied, reproduced, modified, distributed, deployed, or commercially used without prior express written permission from the author. See the [LICENSE](LICENSE) file for full legal terms.

---

<p align="center">
  Built with care for neurodivergent youth everywhere.
</p>
