import { RuntimeClient } from "./source/src/cli/runtime/client";
import { getPlatformUserDataPath } from "./source/src/cli/runtime/profile/metadata";
import { parseWorkspaceKey } from "./source/src/shared/workspace/identity/workspace-scope";
import type {
  RuntimeTerminalVisualLayoutNode,
  RuntimeTerminalVisualPaneNode,
  RuntimeTerminalListResult,
  RuntimeTerminalFocus,
} from "./source/src/shared/terminal/runtime/runtime-terminal-contracts";
import type { WindowOwnershipListResult } from "./source/src/shared/window-ownership/window-ownership-contracts";

export function visibleHandles(root: RuntimeTerminalVisualLayoutNode) {
  const handles = new Set<string>();
  function findSelected(
    node: RuntimeTerminalVisualPaneNode,
    leaf: string | null,
  ): string | undefined {
    if (node.type === "terminal") return node.leafId === leaf ? node.handle : undefined;
    return findSelected(node.first, leaf) ?? findSelected(node.second, leaf);
  }
  function visit(node: RuntimeTerminalVisualLayoutNode | RuntimeTerminalVisualPaneNode) {
    if (node.type === "group") {
      const tab = node.tabs.find((t) => t.tabId === node.activeTabId);
      if (tab) {
        visit(tab.panes);
        // Return each split terminal tab to its previously selected leaf.
        const selected = findSelected(tab.panes, tab.activeLeafId);
        if (selected && handles.delete(selected)) handles.add(selected);
      }
    } else if (node.type === "terminal") {
      if (node.connected) handles.add(node.handle);
    } else {
      visit(node.first);
      visit(node.second);
    }
  }
  visit(root);
  return [...handles];
}
const keys = { in: "Cmd+=", out: "Cmd+-", reset: "Cmd+0" } as const;
type Direction = keyof typeof keys;
const sleep = (n: number) => new Promise((done) => setTimeout(done, n));

export async function zoom(client: RuntimeClient, steps: Direction[], preview = false) {
  const windows = async () =>
    (await client.call<WindowOwnershipListResult>("window.list")).result.windows.filter(
      (w) => w.live,
    );
  const initial = await windows();
  const original = initial.find((w) => w.focused) ?? (preview ? initial[0] : undefined);
  if (!original) return;
  const getTargets = async () => {
    const targets = [];
    const seen = new Set<string>();
    for (const w of [...initial.filter((t) => t !== original), original]) {
      const wk = w.view.activeWorkspace;
      if (!wk || wk.hostId !== "local" || seen.has(wk.workspaceKey)) continue;
      seen.add(wk.workspaceKey);
      const scope = parseWorkspaceKey(wk.workspaceKey);
      const worktree =
        scope?.type === "folder"
          ? "folder:" + scope.folderWorkspaceId
          : "id:" + (scope?.worktreeId ?? wk.workspaceKey);
      const { result } = await client.call<RuntimeTerminalListResult>("terminal.list", {
        worktree,
        includeVisualLayouts: true,
        includePreview: false,
      });
      if (result.visualLayouts?.length !== 1 || result.truncated) continue;
      const layout = result.visualLayouts[0];
      const handles = visibleHandles(layout.root);
      if (!handles.length) continue;
      const active = async () =>
        (await client.call<{ handle: string }>("terminal.resolveActive", { worktree })).result
          .handle;
      const start = await active();
      const ordered = handles.filter((h) => h !== start);
      if (handles.includes(start)) ordered.push(start);
      targets.push({
        windowKey: w.windowKey,
        ordered,
        start,
        active,
        key: wk.workspaceKey,
        id: layout.worktreeId,
      });
    }
    return targets;
  };
  const targets = await getTargets();
  if (preview)
    return {
      workspaces: targets.length,
      panes: targets.map((t) => t.ordered.length),
      activeVisible: targets.map((t) => t.ordered.includes(t.start)),
    };
  let count = 0;
  const allowed = new Set(initial.map((w) => w.windowKey));
  const current = async () => {
    const f = (await windows()).find((w) => w.focused);
    if (!f || !allowed.has(f.windowKey)) throw Error("focus changed");
    return f;
  };
  const select = async (terminal: string, id: string) => {
    const {
      result: { focus },
    } = await client.call<{ focus: RuntimeTerminalFocus }>("terminal.focus", {
      terminal,
      navigation: "host",
    });
    if (!focus.navigated || focus.worktreeId !== id || focus.handle !== terminal)
      throw Error("not navigated");
  };
  try {
    for (const t of targets) {
      if (!t.ordered.includes(t.start)) continue;
      if ((await current()).windowKey !== t.windowKey) {
        const { result } = await client.call<{ focused: boolean }>("window.focus", {
          windowKey: t.windowKey,
        });
        if (!result.focused) continue;
        await sleep(60);
      }
      let last = t.start;
      try {
        for (const handle of t.ordered) {
          if ((await current()).view.activeWorkspace?.workspaceKey !== t.key)
            throw Error("selection changed");
          if ((await t.active()) !== last) throw Error("selection changed");
          await select(handle, t.id);
          last = handle;
          let ready = false;
          for (let i = 0; i < 20; i++) {
            await sleep(22);
            if (
              (await current()).view.activeWorkspace?.workspaceKey === t.key &&
              (await t.active()) === handle
            ) {
              ready = true;
              break;
            }
          }
          if (!ready) throw Error("focus timeout");
          for (const step of steps) {
            if (
              (await current()).view.activeWorkspace?.workspaceKey !== t.key ||
              (await t.active()) !== handle
            )
              throw Error("selection changed");
            await client.call("computer.hotkey", {
              app: "com.stablyai.orca",
              key: keys[step],
              noScreenshot: true,
              session: "local-visible-zoom",
            });
          }
          count++;
        }
      } finally {
        if (
          last !== t.start &&
          (await current()).view.activeWorkspace?.workspaceKey === t.key &&
          (await t.active()) === last
        )
          await select(t.start, t.id);
      }
    }
  } finally {
    if (initial.length > 1 && (await current()).windowKey !== original.windowKey)
      await client.call("window.focus", { windowKey: original.windowKey });
  }
  return { count };
}
if (import.meta.main) {
  const args = process.argv.slice(2);
  const preview = args.length === 1 && args[0] === "--preview";
  if (!preview && (!args.length || !args.every((a) => Object.hasOwn(keys, a)))) process.exit(2);
  try {
    const result = await zoom(
      new RuntimeClient(getPlatformUserDataPath(), 6500, null, null),
      args as Direction[],
      preview,
    );
    if (preview) console.log(JSON.stringify(result));
  } catch (e) {
    const reason =
      e instanceof Error &&
      ["not navigated", "selection changed", "focus changed", "focus timeout"].includes(e.message)
        ? e.message
        : "runtime unavailable";
    console.error("Orca zoom: " + reason);
    process.exitCode = 1;
  }
}
