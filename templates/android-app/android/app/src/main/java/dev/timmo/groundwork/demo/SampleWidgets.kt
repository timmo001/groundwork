/**
 * The demo's two widgets, one sample or many, their setup screens, and the
 * receiver that sets which state they show.
 */
package dev.timmo.groundwork.demo

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import dev.timmo.groundwork.widgets.ShellWidgetProvider
import dev.timmo.groundwork.widgets.WidgetChoice
import dev.timmo.groundwork.widgets.WidgetFrame
import dev.timmo.groundwork.widgets.WidgetGrid
import dev.timmo.groundwork.widgets.WidgetLoad
import dev.timmo.groundwork.widgets.WidgetPicture
import dev.timmo.groundwork.widgets.WidgetRender
import dev.timmo.groundwork.widgets.WidgetSetup
import kotlin.math.abs
import kotlin.math.ln
import kotlin.time.Duration.Companion.minutes

/** Told, on the main thread, once Android has deleted a widget, a moment after it left the home screen. */
object SampleRemovals {
  var listener: (() -> Unit)? = null
}

class SampleWidget : ShellWidgetProvider() {
  override fun onDeleted(context: Context, ids: IntArray) {
    super.onDeleted(context, ids)
    SampleRemovals.listener?.invoke()
  }

  override fun load(context: Context, id: Int, choice: WidgetChoice): WidgetLoad = Samples.load(context, choice)

  override fun preview(context: Context) = "porch"

  override fun render(widget: WidgetRender): RemoteViews =
    WidgetFrame.bleed(widget) { content ->
      val id = content.substringBefore(",")
      val picture =
        widget.pictures.get(id, 1, widget.px(widget.size.width), widget.px(widget.size.height)) { width, height ->
          Samples.picture(widget.palette, id, widget.loadedAt, width, height)
        }

      WidgetPicture.full(widget, picture, Samples.name(id), widget.open(Samples.link(id)))
    }
}

class SamplesWidget : ShellWidgetProvider() {
  // Only this one, so both can be tried
  override val refreshEvery = 15.minutes

  override fun onDeleted(context: Context, ids: IntArray) {
    super.onDeleted(context, ids)
    SampleRemovals.listener?.invoke()
  }

  override fun load(context: Context, id: Int, choice: WidgetChoice): WidgetLoad = Samples.load(context, choice)

  override fun preview(context: Context) = "porch,garden,roof,lake"

  override fun render(widget: WidgetRender): RemoteViews =
    WidgetFrame.header(widget, widget.context.getString(R.string.widget_samples)) { content ->
      val ids = content.split(",")
      val width = (widget.size.width - 16).coerceAtLeast(40f)
      val height = (widget.size.height - 64).coerceAtLeast(40f)
      val rows = rows(ids, width / height)
      // A cell under 48dp either way is too small to press on its own, so then
      // every tile opens the list and the grid is one target
      val longest = rows.maxOf { it.size }
      val small = (width - 2 * (longest - 1)) / longest < 48 || (height - 2 * (rows.size - 1)) / rows.size < 48
      val offline = Samples.state(widget.context) == "one-offline"
      var index = 0

      WidgetGrid.rows(
        widget.context,
        rows.map { row ->
          row.map { id ->
            val picture =
              widget.pictures.get(id, ids.size, widget.px(width / row.size), widget.px(height / rows.size)) { w, h ->
                Samples.picture(widget.palette, id, widget.loadedAt, w, h)
              }
            val badge =
              if (offline && index++ == 1) {
                widget.context.getString(R.string.widget_offline_badge, widget.time.orEmpty())
              } else {
                null
              }

            val link = if (small) Samples.LINK else Samples.link(id)

            WidgetPicture.tile(widget, picture, Samples.name(id), widget.open(link), badge)
          }
        },
      )
    }

  /** As many rows as give tiles nearest 4:3 in a space of [aspect], shorter rows first. */
  private fun rows(ids: List<String>, aspect: Float): List<List<String>> {
    val count =
      (1..ids.size).minBy { rows -> abs(ln(aspect * rows / (ids.size.toFloat() / rows) / (4f / 3f))) }
    val base = ids.size / count
    val longer = ids.size % count
    var start = 0

    return List(count) { row ->
      val length = base + if (row >= count - longer) 1 else 0

      ids.subList(start, start + length).also { start += length }
    }
  }
}

class SampleSetup : WidgetSetup() {
  override val many = false

  override fun items() = Samples.items(this)
}

class SamplesSetup : WidgetSetup() {
  override val many = true

  override fun items() = Samples.items(this)
}

class SampleStates : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    Samples.setState(context, intent.getStringExtra("state") ?: return)

    if (intent.getBooleanExtra("refresh", false)) {
      SampleWidget().refresh(context)
      SamplesWidget().refresh(context)
    }
  }
}
