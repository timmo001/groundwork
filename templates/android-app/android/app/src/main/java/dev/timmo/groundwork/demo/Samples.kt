/**
 * The demo widgets' items, drawn on the phone from the theme's colors, with
 * no server. The demo's Widgets page sets what a load finds, to show every
 * state, and so does `SampleStates`:
 *
 *     adb shell am broadcast -n dev.timmo.groundwork.demo/.SampleStates --es state offline
 *
 * The states are `ready`, `offline`, `slow` (past the time limit), `signed-out`,
 * `empty`, `gone`, `setup-failed`, `one-offline` and `more` (an item added
 * later). Then tap refresh, or add `--ez refresh true`.
 */
package dev.timmo.groundwork.demo

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Shader
import dev.timmo.groundwork.widgets.WidgetChoice
import dev.timmo.groundwork.widgets.WidgetColor
import dev.timmo.groundwork.widgets.WidgetItem
import dev.timmo.groundwork.widgets.WidgetItems
import dev.timmo.groundwork.widgets.WidgetLoad
import dev.timmo.groundwork.widgets.WidgetPalette

object Samples {
  const val LINK = "groundwork-demo://widgets"

  fun link(id: String) = "groundwork-demo://widgets?item=$id"

  private val names = listOf("Porch", "Garden", "Roof", "Lake", "Hill", "Shed", "Orchard")

  private fun prefs(context: Context) = context.getSharedPreferences("samples", Context.MODE_PRIVATE)

  fun state(context: Context): String = prefs(context).getString("state", null) ?: "ready"

  fun setState(context: Context, state: String) = prefs(context).edit().putString("state", state).apply()

  fun all(context: Context): List<WidgetItem> =
    (if (state(context) == "more") names + "Meadow" else names).map { WidgetItem(it.lowercase(), it, "Sample picture") }

  fun load(context: Context, choice: WidgetChoice): WidgetLoad {
    wait(context)

    return when (state(context)) {
      "offline" -> WidgetLoad.Offline
      "signed-out" -> WidgetLoad.SignedOut
      "empty" -> WidgetLoad.Empty
      "gone" -> WidgetLoad.Gone
      else -> {
        val chosen = choice.from(all(context)) { it.id }

        if (chosen.isEmpty()) WidgetLoad.Gone else WidgetLoad.Ready(chosen.joinToString(",") { it.id })
      }
    }
  }

  fun items(context: Context): WidgetItems {
    wait(context)

    return when (state(context)) {
      "setup-failed" -> WidgetItems.Failed
      "signed-out" -> WidgetItems.SignedOut
      "empty" -> WidgetItems.Found(emptyList())
      else -> WidgetItems.Found(all(context))
    }
  }

  fun name(id: String): String = id.replaceFirstChar { it.uppercase() }

  // As long as a quick server would take, or one slower than the time limit
  private fun wait(context: Context) = Thread.sleep(if (state(context) == "slow") 45_000 else 600)

  /** A landscape for [id], with the sun where [time] puts it, so a refresh shows. */
  fun picture(palette: WidgetPalette, id: String, time: Long, width: Int, height: Int): Bitmap {
    val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.RGB_565)
    val canvas = Canvas(bitmap)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    val seed = (names + "Meadow").indexOfFirst { it.lowercase() == id }.coerceAtLeast(0)
    val w = width.toFloat()
    val h = height.toFloat()

    fun color(role: WidgetColor) = palette.color(role, night = true)

    paint.shader =
      LinearGradient(0f, 0f, 0f, h, color(WidgetColor.Info), color(WidgetColor.Accent), Shader.TileMode.CLAMP)
    canvas.drawRect(0f, 0f, w, h, paint)
    paint.shader = null

    paint.color = color(WidgetColor.Warning)
    canvas.drawCircle(w * (0.2f + (time / 1000 % 7) * 0.1f), h * 0.28f, minOf(w, h) * 0.11f, paint)

    paint.color = color(WidgetColor.Success)
    canvas.drawPath(
      Path().apply {
        moveTo(0f, h * (0.55f + (seed % 3) * 0.08f))
        quadTo(w * (0.25f + (seed % 4) * 0.15f), h * 0.35f, w, h * (0.6f + (seed % 2) * 0.1f))
        lineTo(w, h)
        lineTo(0f, h)
        close()
      },
      paint,
    )

    paint.color = color(WidgetColor.Danger)
    val house = minOf(w, h) * 0.22f
    val left = w * (0.12f + seed * 0.09f)

    canvas.drawRect(left, h * 0.68f, left + house, h * 0.68f + house, paint)

    return bitmap
  }
}
