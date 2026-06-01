const { Client } = require('@modelcontextprotocol/sdk/client/index.js')
const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js')

async function withClient(serverCommand, serverArgs, fn) {
  const client = new Client({ name: 'hdaya-sidecar', version: '1.0.0' })
  const transport = new StdioClientTransport({
    command: serverCommand,
    args: serverArgs || [],
  })

  await client.connect(transport)
  try {
    return await fn(client)
  } finally {
    await client.close()
  }
}

function parseToolArgs(toolArgs) {
  if (toolArgs == null) return {}
  if (typeof toolArgs === 'object') return toolArgs
  if (typeof toolArgs === 'string' && toolArgs.trim()) {
    return JSON.parse(toolArgs)
  }
  return {}
}

async function listTools(serverCommand, serverArgs) {
  return withClient(serverCommand, serverArgs, async (client) => {
    const result = await client.listTools()
    return { tools: result.tools ?? [] }
  })
}

async function callTool(serverCommand, serverArgs, toolName, toolArgs) {
  return withClient(serverCommand, serverArgs, async (client) => {
    const result = await client.callTool({
      name: toolName,
      arguments: parseToolArgs(toolArgs),
    })
    return result
  })
}

async function main() {
  let input = ''
  for await (const chunk of process.stdin) {
    input += chunk
  }

  const payload = JSON.parse(input)
  const { mode, serverCommand, serverArgs, toolName, toolArgs } = payload

  if (!serverCommand) {
    process.stdout.write(JSON.stringify({ error: 'serverCommand is required' }))
    return
  }

  try {
    let out
    if (mode === 'listTools') {
      out = await listTools(serverCommand, serverArgs)
    } else {
      if (!toolName) {
        process.stdout.write(JSON.stringify({ error: 'toolName is required' }))
        return
      }
      out = await callTool(serverCommand, serverArgs, toolName, toolArgs)
    }
    process.stdout.write(JSON.stringify(out))
  } catch (err) {
    process.stdout.write(
      JSON.stringify({
        error: err instanceof Error ? err.message : String(err),
      }),
    )
  }
}

main().catch((err) => {
  process.stderr.write(err instanceof Error ? err.message : String(err))
  process.exit(1)
})
