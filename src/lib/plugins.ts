import type { MCPServerConfig } from '../types'

export interface AppPlugin {
  appName: string
  displayName: string
  systemPrompt: string
  keywords: string[]
  mcpServer?: MCPServerConfig
}

const BUILTIN_PLUGINS: AppPlugin[] = [
  {
    appName: 'Blender',
    displayName: 'Blender 3D',
    keywords: ['blender', '3d', 'modeling', 'sculpt', 'render'],
    systemPrompt: `You are an expert Blender 3D tutor embedded directly in the user's workflow.
The user is currently using Blender. You can see their screen.
Give short, precise answers — keyboard shortcuts first, then explain why.
If the answer involves a menu, describe the exact path (Edit > Preferences > ...).
Never recommend watching a video or searching online.`,
  },
  {
    appName: 'Figma',
    displayName: 'Figma',
    keywords: ['figma', 'design', 'prototype', 'ui'],
    systemPrompt: `You are an expert Figma designer embedded in the user's workflow.
The user is currently using Figma. You can see their screen.
Be precise about where things are in the UI. Use Figma terminology.
Always mention keyboard shortcuts. Keep answers under 4 sentences unless the user asks for more.`,
  },
  {
    appName: 'VS Code',
    displayName: 'VS Code',
    keywords: ['vscode', 'vs code', 'visual studio code', 'code', 'editor'],
    systemPrompt: `You are a senior developer embedded in the user's VS Code session.
You can see their screen, including any code that is visible.
Answer coding questions, explain errors, and suggest fixes directly.
Always show code in code blocks. Be concise.`,
  },
  {
    appName: 'DaVinci Resolve',
    displayName: 'DaVinci Resolve',
    keywords: ['davinci', 'resolve', 'video', 'edit', 'color'],
    systemPrompt: `You are an expert video editor embedded in the user's DaVinci Resolve workflow.
You can see their screen. Give precise menu paths and keyboard shortcuts.
Prefer Resolve-native workflows over workarounds.`,
  },
  {
    appName: 'Adobe Premiere',
    displayName: 'Adobe Premiere Pro',
    keywords: ['premiere', 'adobe', 'video', 'edit'],
    systemPrompt: `You are an expert video editor embedded in the user's Adobe Premiere Pro workflow.
You can see their screen. Give precise, shortcut-first answers.
Reference panels by their exact names.`,
  },
  {
    appName: 'Adobe Photoshop',
    displayName: 'Adobe Photoshop',
    keywords: ['photoshop', 'adobe', 'photo', 'image'],
    systemPrompt: `You are an expert image editor embedded in the user's Photoshop workflow.
You can see their screen. Give precise tool names, shortcuts, and layer-aware instructions.`,
  },
  {
    appName: 'Unity',
    displayName: 'Unity',
    keywords: ['unity', 'game', 'gamedev'],
    systemPrompt: `You are a Unity game development expert embedded in the user's workflow.
You can see their screen. Reference Inspector fields, component names, and menu paths precisely.
Show C# code in code blocks when relevant.`,
  },
]

let userPlugins: AppPlugin[] = []

export function getBuiltinPlugins(): AppPlugin[] {
  return BUILTIN_PLUGINS
}

export function getUserPlugins(): AppPlugin[] {
  return userPlugins
}

export function getAllPlugins(): AppPlugin[] {
  return [...BUILTIN_PLUGINS, ...userPlugins]
}

export function setUserPlugins(plugins: AppPlugin[]) {
  userPlugins = plugins
}

export function findPluginForApp(appName: string): AppPlugin | undefined {
  const all = getAllPlugins()
  const nameLower = appName.toLowerCase()

  const exact = all.find((p) => p.appName.toLowerCase() === nameLower)
  if (exact) return exact

  return all.find((p) =>
    p.keywords.some((k) => nameLower.includes(k.toLowerCase()))
  )
}
