import { RuntimeClient } from './source/src/cli/runtime/client'
import { getPlatformUserDataPath } from './source/src/cli/runtime/profile/metadata'
import type { RuntimeTerminalListResult, RuntimeTerminalVisualLayoutNode } from './source/src/shared/terminal/runtime/runtime-terminal-contracts'
import type { WindowOwnershipListResult } from './source/src/shared/window-ownership/window-ownership-contracts'
import type { TabGroupLayoutNode } from './source/src/shared/workspace-layout/tab-groups/tab-types'
import { parseWorkspaceKey } from './source/src/shared/workspace/identity/workspace-scope'
import { equalizeTabGroupSizes } from './source/src/shared/workspace-layout/tab-groups/tab-group-layout-tree'
import { allSplitRatios } from './source/src/shared/workspace-layout/tab-groups/split-ratio-intents'

function toGroupLayout(node: RuntimeTerminalVisualLayoutNode): TabGroupLayoutNode {
  if (node.type === 'group') {
    if (!node.groupId) {
      throw new Error('The layout contains a group without an ID.')
    }
    return { type: 'leaf', groupId: node.groupId }
  }
  return { ...node, first: toGroupLayout(node.first), second: toGroupLayout(node.second) }
}

const preview = process.argv.includes('--preview')
const direction = process.argv.includes('--vertical') ? 'vertical' : 'horizontal'
const client = new RuntimeClient(getPlatformUserDataPath(), 3500, null, null)
try {
  const windows = (await client.call<WindowOwnershipListResult>('window.list')).result.windows
  const eligible = windows.filter((window) => window.live && window.kind === 'main' && (window.focused || preview))
  const active = eligible.length === 1 ? eligible[0]?.view.activeWorkspace : undefined
  if (active?.hostId !== 'local') {
    process.exit(0)
  }
  const scope = parseWorkspaceKey(active.workspaceKey)
  // Older window views report the repository-qualified worktree ID directly.
  const selector =
    scope?.type === 'folder'
      ? `folder:${scope.folderWorkspaceId}`
      : `id:${scope?.worktreeId ?? active.workspaceKey}`
  const { result } = await client.call<RuntimeTerminalListResult>('terminal.list', {
    worktree: selector,
    includeVisualLayouts: true,
    includePreview: false
  })
  const [current] = result.visualLayouts ?? []
  if (result.visualLayouts?.length !== 1 || !current) {
    process.exit(0)
  }
  const adjusted = equalizeTabGroupSizes(toGroupLayout(current.root), direction)
  const ratios = allSplitRatios(adjusted).filter((entry) => entry.split?.direction === direction)
  if (preview) {
    console.log(JSON.stringify({ direction, splits: ratios.length }))
  } else if (ratios.length > 0) {
    const reply = await client.call<{ ok: boolean; code?: string }>('layout.apply', {
      command: { type: 'setGroupRatios', workspace: current.worktreeId, ratios },
      durable: true
    })
    if (!reply.result.ok) {
      process.exitCode = 1
    }
  }
} catch {
  process.exitCode = 1
}
