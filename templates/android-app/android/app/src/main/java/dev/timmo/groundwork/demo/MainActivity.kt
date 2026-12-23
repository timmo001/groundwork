/**
 * The demo's activity: the shell, plus the demo's own requests beside the
 * shell's. An app copied from the demo registers its own in `onBridgeReady`.
 */
package dev.timmo.groundwork.demo

import dev.timmo.groundwork.shell.Bridge
import dev.timmo.groundwork.shell.ShellActivity

class MainActivity : ShellActivity() {
  // Demo only: delete with DemoBridge.kt
  override fun onBridgeReady(bridge: Bridge) = DemoBridge(this, ::withPermission).register(bridge)
}
