/** One argument per line — safe for Windows paths like D:\Projects\app */
export function formatMcpArgsInput(args?: string[]): string {
  return (args ?? []).join('\n')
}

export function parseMcpArgsInput(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}

/** Legacy: split a single line respecting double-quoted segments */
export function splitMcpArgsLine(line: string): string[] {
  const args: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      inQuotes = !inQuotes
      continue
    }
    if (!inQuotes && /\s/.test(ch)) {
      if (current) {
        args.push(current)
        current = ''
      }
      continue
    }
    current += ch
  }
  if (current) args.push(current)
  return args
}

/** Normalize stored args that were broken by space-split (e.g. `D:` + `\\AI\\hdaya`) */
export function repairWindowsPathArgs(args: string[]): string[] {
  if (args.length >= 2 && /^[A-Za-z]:$/.test(args[0]!)) {
    const path = args.join('').replace(/\s+/g, '')
    if (/^[A-Za-z]:[\\/]/.test(path)) return [path]
  }
  return args
}
