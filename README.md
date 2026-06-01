# ✦ Hdaya
### *The AI that watches your screen and teaches you — without leaving your app.*

> An open-source desktop companion that lives in your system tray, wakes up when you call it, screenshots your screen the moment you do, and answers your question before you finish typing it. No tutorials. No tab switching. No bullshit.

---

## Table of Contents

1. [What This Is](#what-this-is)
2. [How It Feels To Use](#how-it-feels-to-use)
3. [Tech Stack](#tech-stack)
4. [Design System — Liquid Glass](#design-system--liquid-glass)
5. [Project Structure](#project-structure)
6. [Core Features & Implementation](#core-features--implementation)
7. [Building Each Feature — Step by Step](#building-each-feature--step-by-step)
8. [The AI Layer](#the-ai-layer)
9. [MCP Integration](#mcp-integration)
10. [Configuration & Settings](#configuration--settings)
11. [Cursor Rules](#cursor-rules)
12. [Dev Commands](#dev-commands)
13. [Environment & API Keys](#environment--api-keys)
14. [Roadmap](#roadmap)

---

## What This Is

Hdaya is a desktop app that sits invisibly in your system tray and becomes your real-time AI tutor for any app you're using — Blender, Figma, DaVinci Resolve, VS Code, anything.

**The problem it solves:**
You're in Blender. You want to extrude something. You don't know how. Right now you either:
- Stop, go to Google, watch a 12-minute video, come back, forget, repeat.
- Or you press `Ctrl+Space`, type "how do I extrude this", and Hdaya already sees your screen, already knows what you're doing, and answers in 3 seconds — in context, on the fly, without you ever leaving Blender.

**How it's different:**
- It sees your screen. Not a generic answer — a specific answer based on what's on your screen right now.
- It acts on your behalf. Via MCP, it can perform the action for you, live, and you watch it happen.
- You bring your own API key. Free to run. Open source. No subscription, no tracking.
- It's instant. The screenshot fires the moment you summon it — so by the time you finish typing, the vision analysis is already done.

---

## How It Feels To Use

```
1. You're deep in Blender, stuck.
2. You press  Ctrl + Space
3. A frosted glass overlay slides into the corner of your screen.
4. (Behind the scenes: screenshot has already been taken and sent to the vision model.)
5. You type: "how do I bevel just this edge"
6. You hit Enter.
7. Hdaya responds: "Select the edge, then press Ctrl+B. Scroll up to increase segments."
   It also highlights the relevant part of your Blender screenshot in its response.
8. You press Escape. The overlay disappears. You never left Blender.
```

If MCP is connected to Blender:
```
7. Hdaya responds with the answer AND offers "Do it for me →"
8. You click it. The bevel happens in Blender live, in front of you.
```

---

## Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Desktop shell | **Tauri 2** (Rust) | Lightweight, fast startup, native OS APIs |
| Frontend | **React 18 + TypeScript** | Component model, huge ecosystem, easy to contribute |
| Build tool | **Vite** | Instant HMR, fast builds |
| Styling | **CSS custom properties + Tailwind** | Liquid glass needs fine CSS control |
| Animation | **Framer Motion** | Spring physics for the overlay feel |
| AI calls | **fetch() to user's LLM** | BYOK — no server, no cost to us |
| Screenshot | `tauri-plugin-screenshot` | Native, instant |
| Hotkey | `tauri-plugin-global-shortcut` | Works even when app is not focused |
| System tray | Built into Tauri 2 | |
| MCP | Tauri sidecar (Node.js process) | Acts on apps on user's behalf |
| State | **Zustand** | Minimal, no boilerplate |
| Icons | **Lucide React** | Clean, consistent |

---

## Design System — Liquid Glass

> This is the most important section. Every single UI element must follow this system. Do not deviate.

### The Philosophy

Hdaya's UI is a **liquid glass overlay** — it feels like frosted glass floating above whatever app the user is in. It should not feel like a separate app. It should feel like a layer of intelligence laid on top of the world.

Inspired by: Apple's visionOS, iOS 26 liquid glass, Claude's artifact UI, Linear's overlay panels.

### Core Visual Rules

```css
/* === LIQUID GLASS DESIGN TOKENS === */
/* Add this to your global CSS / tailwind.config.ts */

:root {
  /* Glass surfaces */
  --glass-bg: rgba(255, 255, 255, 0.08);
  --glass-bg-hover: rgba(255, 255, 255, 0.13);
  --glass-bg-strong: rgba(255, 255, 255, 0.16);
  --glass-border: rgba(255, 255, 255, 0.18);
  --glass-border-strong: rgba(255, 255, 255, 0.28);
  --glass-blur: blur(24px) saturate(180%);
  --glass-blur-heavy: blur(40px) saturate(200%);

  /* Glow & light effects */
  --glow-primary: 0 0 40px rgba(120, 160, 255, 0.15);
  --glow-active: 0 0 60px rgba(120, 160, 255, 0.25);
  --inner-light: inset 0 1px 0 rgba(255,255,255,0.25);

  /* Shadows */
  --shadow-float: 0 8px 32px rgba(0,0,0,0.4), 0 2px 8px rgba(0,0,0,0.2);
  --shadow-subtle: 0 4px 16px rgba(0,0,0,0.25);

  /* Typography */
  --font-display: 'Geist', 'SF Pro Display', system-ui;
  --font-body: 'Geist Mono', 'JetBrains Mono', monospace; /* for AI responses */
  --font-ui: 'Geist', system-ui;

  /* Colors */
  --accent: #7B9FFF;
  --accent-glow: rgba(123, 159, 255, 0.4);
  --text-primary: rgba(255, 255, 255, 0.95);
  --text-secondary: rgba(255, 255, 255, 0.55);
  --text-tertiary: rgba(255, 255, 255, 0.3);

  /* Spacing */
  --radius-sm: 10px;
  --radius-md: 16px;
  --radius-lg: 24px;
  --radius-xl: 32px;
}
```

### The Glass Component

Every surface in the app uses this base pattern:

```css
.glass {
  background: var(--glass-bg);
  backdrop-filter: var(--glass-blur);
  -webkit-backdrop-filter: var(--glass-blur);
  border: 1px solid var(--glass-border);
  box-shadow: var(--shadow-float), var(--inner-light);
  border-radius: var(--radius-lg);
}

.glass:hover {
  background: var(--glass-bg-hover);
  border-color: var(--glass-border-strong);
}

/* The top edge light strip — makes it feel like real glass */
.glass::before {
  content: '';
  position: absolute;
  top: 0; left: 12px; right: 12px;
  height: 1px;
  background: linear-gradient(90deg,
    transparent,
    rgba(255,255,255,0.5) 30%,
    rgba(255,255,255,0.5) 70%,
    transparent
  );
  border-radius: 0 0 2px 2px;
}
```

### Animation Principles

```ts
// Spring config for all overlay animations
// Use these exact values — they feel "liquid"

export const SPRING_OVERLAY = {
  type: 'spring',
  stiffness: 400,
  damping: 30,
  mass: 0.8,
}

export const SPRING_SUBTLE = {
  type: 'spring',
  stiffness: 300,
  damping: 28,
}

// Overlay entry animation
// Slides in from bottom-right, fades in, scales up slightly
const overlayVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.96 },
  visible: { opacity: 1, y: 0, scale: 1, transition: SPRING_OVERLAY },
  exit: { opacity: 0, y: 10, scale: 0.97, transition: { duration: 0.15 } },
}
```

### Typography Rules

- **Headings / App name**: Geist, weight 500, letter-spacing -0.02em
- **AI responses**: Geist Mono or JetBrains Mono — makes answers feel precise and technical
- **UI labels**: Geist, weight 400, size 13px, color var(--text-secondary)
- **User input**: Geist, weight 400, size 15px, color var(--text-primary)
- **Never use**: Inter, Roboto, Arial, or anything that feels "web-generic"

### Window Appearance

The overlay window must be:
- Transparent background (Tauri `transparent: true`)
- Always on top (`always_on_top: true`)
- No title bar (`decorations: false`)
- Positioned bottom-right by default, user-moveable
- Resizable within min/max bounds
- Width: 420px default, min 360px, max 600px
- Height: auto, max 70vh

---

## Project Structure

```
hdaya/
│
├── src/                          # React frontend
│   ├── App.tsx                   # Root — renders overlay or tray menu
│   ├── main.tsx                  # Tauri + React entry point
│   ├── index.css                 # Global CSS, design tokens, glass system
│   │
│   ├── components/
│   │   ├── Overlay.tsx           # The main floating glass window
│   │   ├── ChatInput.tsx         # The text input the user types into
│   │   ├── ChatMessage.tsx       # A single AI response bubble
│   │   ├── ChatHistory.tsx       # The scrollable conversation list
│   │   ├── ScreenshotPreview.tsx # Thumbnail of captured screenshot
│   │   ├── StatusBar.tsx         # Shows model name, token count, status
│   │   ├── SettingsPanel.tsx     # API key, model picker, hotkey config
│   │   ├── AppBadge.tsx          # Detected app name badge (e.g. "Blender")
│   │   └── MCPActions.tsx        # "Do it for me" action buttons
│   │
│   ├── hooks/
│   │   ├── useScreenshot.ts      # Calls Tauri screenshot plugin
│   │   ├── useLLM.ts             # Sends prompt + screenshot to LLM API
│   │   ├── useHotkey.ts          # Listens for summon/dismiss hotkey
│   │   ├── useAppDetection.ts    # Detects which app is in focus
│   │   └── useSettings.ts        # Reads/writes settings from disk
│   │
│   ├── store/
│   │   └── index.ts              # Zustand store — global state
│   │
│   ├── lib/
│   │   ├── llm.ts                # LLM API call logic (OpenAI, Anthropic, etc.)
│   │   ├── vision.ts             # Encodes screenshot + builds vision prompt
│   │   ├── mcp.ts                # MCP client — talks to sidecar process
│   │   └── prompts.ts            # System prompts per detected app
│   │
│   └── types/
│       └── index.ts              # Shared TypeScript types
│
├── src-tauri/                    # Rust backend
│   ├── src/
│   │   ├── main.rs               # App entry — sets up window, tray, events
│   │   ├── screenshot.rs         # Native screenshot capture
│   │   ├── hotkey.rs             # Global hotkey registration
│   │   ├── tray.rs               # System tray icon + menu
│   │   └── mcp_sidecar.rs        # Spawns and manages MCP Node.js sidecar
│   │
│   ├── Cargo.toml
│   └── tauri.conf.json           # Window config, permissions, app metadata
│
├── sidecar/                      # Node.js MCP process (optional)
│   ├── index.js                  # MCP client — connects to app MCPs
│   └── package.json
│
├── public/
│   └── icon.png                  # App icon (512x512)
│
├── .cursor/
│   └── rules                     # Cursor AI rules (see section below)
│
├── package.json
├── vite.config.ts
├── tailwind.config.ts
├── tsconfig.json
└── README.md                     # You are here
```

---

## Core Features & Implementation

### Feature 1 — The Summon (Hotkey → Screenshot)

**What it does:** User presses the global hotkey. The overlay window appears. At the exact same moment the hotkey is pressed — before the user has typed anything — a screenshot is taken and sent to the vision model. By the time the user finishes typing their question, the visual context is already processed.

**Why it's the most important feature:** This is the entire UX bet. Hiding latency inside typing time is what makes Hdaya feel magical vs. feeling like a slow chatbot.

**How to build it:**

```rust
// src-tauri/src/hotkey.rs
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut};

pub fn register_hotkey(app: &tauri::AppHandle) {
    app.global_shortcut().register("Ctrl+Space", move |app, _| {
        // 1. Fire screenshot IMMEDIATELY — before window even opens
        let screenshot = capture_screenshot();
        
        // 2. Emit to frontend
        app.emit("screenshot-captured", screenshot).ok();
        
        // 3. Toggle overlay visibility
        if let Some(window) = app.get_webview_window("overlay") {
            if window.is_visible().unwrap_or(false) {
                window.hide().ok();
            } else {
                window.show().ok();
                window.set_focus().ok();
            }
        }
    }).ok();
}
```

```ts
// src/hooks/useScreenshot.ts
import { listen } from '@tauri-apps/api/event'
import { useEffect } from 'react'
import { useStore } from '../store'

export function useScreenshot() {
  const setScreenshot = useStore(s => s.setScreenshot)
  const startVisionAnalysis = useStore(s => s.startVisionAnalysis)

  useEffect(() => {
    const unlisten = listen<string>('screenshot-captured', (event) => {
      const base64Image = event.payload
      setScreenshot(base64Image)
      // Start vision analysis immediately — user is still typing
      startVisionAnalysis(base64Image)
    })
    return () => { unlisten.then(fn => fn()) }
  }, [])
}
```

---

### Feature 2 — The Overlay Window

**What it is:** A frosted glass panel that appears in the corner of the screen. Contains the screenshot thumbnail, the chat history, and the input field.

**Key rules:**
- Must be `always_on_top`
- Must have a transparent, borderless window
- Must not steal focus from the underlying app when dismissed
- Must be draggable by the user
- Pressing `Escape` dismisses it

**Tauri window config (`tauri.conf.json`):**

```json
{
  "windows": [
    {
      "label": "overlay",
      "title": "Hdaya",
      "width": 420,
      "height": 600,
      "minWidth": 360,
      "minHeight": 300,
      "maxWidth": 600,
      "decorations": false,
      "transparent": true,
      "alwaysOnTop": true,
      "skipTaskbar": true,
      "visible": false,
      "resizable": true,
      "x": 40,
      "y": 40
    }
  ]
}
```

**The Overlay component (`src/components/Overlay.tsx`):**

```tsx
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect } from 'react'
import { ChatHistory } from './ChatHistory'
import { ChatInput } from './ChatInput'
import { ScreenshotPreview } from './ScreenshotPreview'
import { StatusBar } from './StatusBar'
import { AppBadge } from './AppBadge'

const SPRING = { type: 'spring', stiffness: 400, damping: 30, mass: 0.8 }

export function Overlay() {
  // Dismiss on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') window.__TAURI__?.window.getCurrent().hide()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  return (
    <motion.div
      className="overlay-root glass"
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.97 }}
      transition={SPRING}
      data-tauri-drag-region  // makes the top bar draggable
    >
      {/* Top bar — drag handle */}
      <div className="overlay-header" data-tauri-drag-region>
        <AppBadge />
        <StatusBar />
      </div>

      {/* Screenshot thumbnail */}
      <ScreenshotPreview />

      {/* Conversation */}
      <ChatHistory />

      {/* Input */}
      <ChatInput />
    </motion.div>
  )
}
```

**CSS for the overlay (`index.css`):**

```css
.overlay-root {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  gap: 0;
  overflow: hidden;
  /* glass base */
  background: rgba(12, 14, 20, 0.75);
  backdrop-filter: blur(40px) saturate(180%);
  -webkit-backdrop-filter: blur(40px) saturate(180%);
  border: 1px solid rgba(255,255,255,0.12);
  border-radius: 20px;
  box-shadow:
    0 8px 32px rgba(0,0,0,0.5),
    0 2px 8px rgba(0,0,0,0.3),
    inset 0 1px 0 rgba(255,255,255,0.15);
}

.overlay-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px 10px;
  cursor: grab;
  border-bottom: 1px solid rgba(255,255,255,0.07);
}

/* Input area */
.chat-input-wrapper {
  padding: 12px 14px;
  border-top: 1px solid rgba(255,255,255,0.07);
  background: rgba(255,255,255,0.03);
}

.chat-input {
  width: 100%;
  background: rgba(255,255,255,0.06);
  border: 1px solid rgba(255,255,255,0.12);
  border-radius: 12px;
  padding: 10px 14px;
  color: rgba(255,255,255,0.95);
  font-family: var(--font-ui);
  font-size: 14px;
  outline: none;
  resize: none;
  transition: border-color 0.2s, background 0.2s;
}

.chat-input:focus {
  border-color: rgba(123, 159, 255, 0.5);
  background: rgba(255,255,255,0.09);
  box-shadow: 0 0 0 3px rgba(123,159,255,0.1);
}

/* AI message bubble */
.message-ai {
  background: rgba(123, 159, 255, 0.08);
  border: 1px solid rgba(123,159,255,0.15);
  border-radius: 14px;
  padding: 12px 14px;
  font-family: var(--font-body);
  font-size: 13px;
  line-height: 1.6;
  color: rgba(255,255,255,0.9);
}

/* User message bubble */
.message-user {
  background: rgba(255,255,255,0.06);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 14px;
  padding: 10px 14px;
  font-family: var(--font-ui);
  font-size: 14px;
  color: rgba(255,255,255,0.75);
  text-align: right;
}

/* Screenshot thumbnail */
.screenshot-preview {
  margin: 0 14px 6px;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid rgba(255,255,255,0.08);
  max-height: 120px;
  position: relative;
}

.screenshot-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.7;
}

.screenshot-preview::after {
  content: 'Screen captured';
  position: absolute;
  bottom: 6px;
  right: 8px;
  font-size: 10px;
  color: rgba(255,255,255,0.4);
  font-family: var(--font-ui);
  letter-spacing: 0.04em;
}

/* App badge */
.app-badge {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(255,255,255,0.07);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 20px;
  padding: 4px 10px 4px 8px;
  font-size: 12px;
  font-family: var(--font-ui);
  color: rgba(255,255,255,0.6);
}

.app-badge .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #7B9FFF;
  box-shadow: 0 0 6px rgba(123,159,255,0.8);
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(0.85); }
}
```

---

### Feature 3 — App Detection

**What it does:** When the overlay opens, Hdaya detects which app was previously in focus and shows its name as a badge. It also uses this to pick the right system prompt.

```rust
// src-tauri/src/main.rs — detect frontmost app
#[tauri::command]
fn get_active_app() -> String {
  // macOS: use NSWorkspace
  // Windows: use GetForegroundWindow + GetWindowText
  // Return the app name string
  "Blender".to_string() // placeholder
}
```

```ts
// src/lib/prompts.ts
// System prompts tuned per app

export const APP_PROMPTS: Record<string, string> = {
  Blender: `You are an expert Blender 3D tutor embedded directly in the user's workflow.
The user is currently using Blender. You can see their screen.
Give short, precise answers — keyboard shortcuts first, then explain why.
If the answer involves a menu, describe the exact path (Edit > Preferences > ...).
Never recommend watching a video or searching online.`,

  Figma: `You are an expert Figma designer embedded in the user's workflow.
The user is currently using Figma. You can see their screen.
Be precise about where things are in the UI. Use Figma terminology.
Always mention keyboard shortcuts. Keep answers under 4 sentences unless the user asks for more.`,

  'VS Code': `You are a senior developer embedded in the user's VS Code session.
You can see their screen, including any code that is visible.
Answer coding questions, explain errors, and suggest fixes directly.
Always show code in code blocks. Be concise.`,

  default: `You are Hdaya — an AI assistant that can see the user's screen and help them with whatever they're working on.
You have been given a screenshot of what they're currently looking at.
Give precise, actionable answers. Be brief. Never suggest they leave their app to find help.`,
}

export function getSystemPrompt(appName: string): string {
  return APP_PROMPTS[appName] ?? APP_PROMPTS.default
}
```

---

### Feature 4 — Streaming AI Responses

**What it does:** The AI response streams in word by word, like a typewriter. This makes latency feel shorter and gives the app a live, intelligent feel.

```ts
// src/lib/llm.ts

export interface LLMConfig {
  provider: 'openai' | 'anthropic' | 'gemini' | 'ollama'
  model: string
  apiKey: string
  baseUrl?: string
}

export async function streamLLMResponse({
  config,
  systemPrompt,
  userMessage,
  screenshotBase64,
  onChunk,
  onDone,
}: {
  config: LLMConfig
  systemPrompt: string
  userMessage: string
  screenshotBase64?: string
  onChunk: (text: string) => void
  onDone: () => void
}) {
  const messages = buildMessages(userMessage, screenshotBase64)

  if (config.provider === 'anthropic') {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': config.apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: config.model ?? 'claude-opus-4-5',
        max_tokens: 1024,
        stream: true,
        system: systemPrompt,
        messages,
      }),
    })

    const reader = res.body!.getReader()
    const decoder = new TextDecoder()

    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      const lines = decoder.decode(value).split('\n')
      for (const line of lines) {
        if (line.startsWith('data:')) {
          const json = JSON.parse(line.slice(5).trim())
          if (json.type === 'content_block_delta') {
            onChunk(json.delta.text)
          }
        }
      }
    }
    onDone()
  }

  // Add OpenAI, Gemini, Ollama variants here following the same pattern
}

function buildMessages(userMessage: string, screenshot?: string) {
  if (!screenshot) {
    return [{ role: 'user', content: userMessage }]
  }

  return [{
    role: 'user',
    content: [
      {
        type: 'image',
        source: {
          type: 'base64',
          media_type: 'image/png',
          data: screenshot,
        },
      },
      {
        type: 'text',
        text: userMessage,
      },
    ],
  }]
}
```

---

### Feature 5 — The Prefetch Magic

**This is the secret sauce.** The moment the hotkey fires, before the overlay is even visible, the screenshot goes straight to the vision model with a pre-analysis prompt. By the time the user hits Enter, we've already "seen" the screen.

```ts
// src/store/index.ts — the prefetch pipeline

async startVisionAnalysis(base64: string) {
  const config = get().settings.llm
  const appName = get().detectedApp

  // Pre-analyze the screen silently
  // We don't wait for this — it runs in parallel with the user typing
  const preAnalysisPromise = fetch(/* vision endpoint */, {
    body: JSON.stringify({
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/png', data: base64 } },
          { type: 'text', text: `Describe what the user is currently doing in ${appName}. 
            What is selected? What mode are they in? What was the last thing they appear to have done?
            Keep it to 2 sentences. This context will be used to answer their next question.` }
        ]
      }]
    })
  })

  set({ preAnalysisPromise, screenshot: base64 })
},

// When user hits send, we await the pre-analysis and inject it into context
async sendMessage(userText: string) {
  const { preAnalysisPromise, screenshot, settings, detectedApp } = get()

  // Await the pre-analysis — it's probably already done
  const screenContext = await preAnalysisPromise

  const systemPrompt = getSystemPrompt(detectedApp) + `\n\nScreen context: ${screenContext}`

  // Now stream the actual answer — with full visual context already loaded
  streamLLMResponse({ ... })
}
```

---

## The AI Layer

### Supported Providers

Hdaya is provider-agnostic. The user pastes their API key and picks their model. Support these out of the box:

| Provider | Vision | Recommended Model |
|---|---|---|
| Anthropic | ✅ | claude-opus-4-5 |
| OpenAI | ✅ | gpt-4o |
| Google | ✅ | gemini-2.0-flash |
| Ollama (local) | ⚠️ model dependent | llava |

### Settings Storage

Store settings in Tauri's app data directory (not localStorage):

```ts
// src/hooks/useSettings.ts
import { Store } from '@tauri-apps/plugin-store'

const store = new Store('.hdaya-settings.dat')

export async function saveSettings(settings: Settings) {
  await store.set('settings', settings)
  await store.save()
}

export async function loadSettings(): Promise<Settings> {
  return await store.get('settings') ?? DEFAULT_SETTINGS
}
```

---

## MCP Integration

> Optional but powerful. When an MCP server is connected for the active app, Hdaya can perform actions on the user's behalf.

### Architecture

```
User clicks "Do it for me"
       ↓
React calls Tauri command
       ↓
Tauri invokes sidecar (Node.js MCP process)
       ↓
Sidecar connects to app's MCP server (e.g. blender-mcp)
       ↓
Action executes live in Blender
       ↓
Result streams back to overlay
```

### Sidecar Setup

```js
// sidecar/index.js
const { Client } = require('@modelcontextprotocol/sdk/client/index.js')
const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js')

async function runMCPAction({ serverCommand, toolName, toolArgs }) {
  const client = new Client({ name: 'hdaya-sidecar', version: '1.0.0' })
  const transport = new StdioClientTransport({ command: serverCommand })
  await client.connect(transport)
  const result = await client.callTool({ name: toolName, arguments: toolArgs })
  process.stdout.write(JSON.stringify(result))
  await client.close()
}
```

### MCP Action UI

When MCP is connected, after each AI answer, offer action buttons:

```tsx
// src/components/MCPActions.tsx
export function MCPActions({ suggestedActions }: { suggestedActions: Action[] }) {
  return (
    <div className="mcp-actions">
      {suggestedActions.map(action => (
        <button
          key={action.id}
          className="mcp-action-btn glass"
          onClick={() => executeMCPAction(action)}
        >
          <span className="action-icon">⚡</span>
          {action.label}
        </button>
      ))}
    </div>
  )
}
```

```css
.mcp-action-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  font-size: 12px;
  font-family: var(--font-ui);
  color: rgba(255,255,255,0.8);
  background: rgba(123,159,255,0.1);
  border: 1px solid rgba(123,159,255,0.25);
  border-radius: 20px;
  cursor: pointer;
  transition: all 0.15s;
}

.mcp-action-btn:hover {
  background: rgba(123,159,255,0.2);
  border-color: rgba(123,159,255,0.45);
  box-shadow: 0 0 12px rgba(123,159,255,0.2);
  transform: translateY(-1px);
}
```

---

## Configuration & Settings

### Settings Panel

The settings panel slides in from the right over the main overlay.

```tsx
// Settings schema
interface Settings {
  llm: {
    provider: 'anthropic' | 'openai' | 'gemini' | 'ollama'
    apiKey: string
    model: string
    baseUrl?: string     // for Ollama
  }
  hotkey: string         // default: 'Ctrl+Space'
  position: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'
  screenshotOnSummon: boolean  // default: true
  showScreenshotPreview: boolean
  mcpServers: MCPServerConfig[]
  theme: {
    accentColor: string  // default: '#7B9FFF'
    opacity: number      // 0.7 - 1.0
  }
}
```

---

## Cursor Rules

Create `.cursor/rules` in the project root with the following content.
This tells Cursor exactly how to assist you while building.

```
You are helping build Hdaya — a Tauri 2 + React desktop overlay app.

# Stack
- Tauri 2 (Rust) for native capabilities
- React 18 + TypeScript for frontend
- Vite as build tool
- Framer Motion for animations
- Zustand for state
- Tailwind + CSS custom properties for styling

# Design System — ALWAYS FOLLOW THIS
- ALL surfaces use the liquid glass style: rgba backgrounds, backdrop-filter blur, subtle borders
- Use CSS variables defined in index.css (--glass-bg, --glass-border, --accent, etc.)
- Font: Geist for UI, Geist Mono for AI response text
- Animations: Framer Motion spring physics (stiffness: 400, damping: 30)
- Dark theme only. Never use light backgrounds.
- Accent color: #7B9FFF (blue-purple)

# Architecture Rules
- Screenshots are taken on hotkey press, BEFORE the window is shown
- Vision analysis starts immediately in parallel with user typing
- All AI calls go directly from the frontend to the user's LLM provider
- No backend server. No telemetry. No analytics.
- Settings are stored on disk via @tauri-apps/plugin-store
- The overlay window is transparent, always-on-top, no decorations

# Code Style
- Functional components only, no class components
- Custom hooks for all Tauri interactions (useScreenshot, useHotkey, etc.)
- Zustand store is the single source of truth
- Tauri commands are called only from hooks, never directly from components
- All async operations have loading + error states in the store

# File Naming
- Components: PascalCase (Overlay.tsx)
- Hooks: camelCase with 'use' prefix (useScreenshot.ts)
- Utilities: camelCase (llm.ts, vision.ts)
- Types: index.ts inside /types

# When writing Rust (src-tauri/src/)
- Use Tauri 2 APIs (not v1)
- All heavy work (screenshot, app detection) happens on Rust side
- Emit events to frontend instead of blocking command calls where possible
- Handle all platform differences (macOS vs Windows) inside Rust

# Priority Order When Unsure
1. Does it feel instant? (performance)
2. Does it look like glass? (design)
3. Does it work without internet? (local models)
4. Can the community add to it? (open source friendliness)
```

---

## Dev Commands

```bash
# Install dependencies
npm install

# Run in development (hot reload)
npm run tauri dev

# Build for production
npm run tauri build

# Build for a specific platform
npm run tauri build -- --target aarch64-apple-darwin   # macOS ARM
npm run tauri build -- --target x86_64-pc-windows-msvc # Windows

# Type check only
npm run type-check

# Lint
npm run lint
```

---

## Environment & API Keys

Hdaya never requires environment variables. All keys are stored locally on the user's machine via the settings panel. No `.env` file is needed.

```
Settings location (auto-managed by Tauri):
  macOS:   ~/Library/Application Support/hdaya/.hdaya-settings.dat
  Windows: C:\Users\<name>\AppData\Roaming\hdaya\.hdaya-settings.dat
  Linux:   ~/.config/hdaya/.hdaya-settings.dat
```

---

## Roadmap

### v0.1 — The Core Loop *(build this first)*
- [ ] Global hotkey summons overlay
- [ ] Screenshot fires on hotkey press
- [ ] Screenshot + question → LLM → streamed answer
- [ ] Escape closes overlay
- [ ] API key settings panel
- [ ] System tray icon

### v0.2 — Intelligence Layer
- [ ] App detection (know which app is focused)
- [ ] Per-app system prompts (Blender, Figma, VS Code presets)
- [ ] Screenshot prefetch + vision pre-analysis
- [ ] Screenshot thumbnail in overlay UI
- [ ] Conversation history within a session

### v0.3 — MCP & Actions
- [ ] MCP sidecar process
- [ ] Blender MCP integration
- [ ] "Do it for me" action buttons
- [ ] Live action feedback in overlay

### v0.4 — Polish
- [ ] Hotkey customization
- [ ] Overlay position preferences (corners)
- [ ] Multiple model support (Ollama for local)
- [ ] Smooth onboarding screen for first run
- [ ] App plugin system (community can add app presets)

### v1.0 — Open Source Launch
- [ ] GitHub release with binaries for macOS + Windows
- [ ] Community plugin registry
- [ ] Contribution guide

---

*Built to escape tutorial hell. Built to prove something to yourself.*
*Open source. Bring your own key. No nonsense.*

---

<div align="center">
  <sub>Hdaya — see more, learn faster</sub>
</div>
