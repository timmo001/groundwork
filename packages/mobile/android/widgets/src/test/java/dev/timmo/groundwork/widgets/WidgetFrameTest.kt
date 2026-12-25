package dev.timmo.groundwork.widgets

import android.content.Context
import android.util.SizeF
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.RemoteViews
import android.widget.TextView
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
class WidgetFrameTest {
  private val context: Context = RuntimeEnvironment.getApplication()

  private fun render(
    status: WidgetStatus,
    content: String?,
    loading: Boolean = false,
    needsSetup: Boolean = false,
  ) = WidgetRender(
    context, 1, SizeF(300f, 300f), WidgetChoice.All(), status, content, if (content == null) 0 else 1, loading,
    WidgetPalette.of(context), WidgetPictures(1_000_000), needsSetup, null,
  )

  private fun apply(views: RemoteViews): View = views.apply(context, FrameLayout(context))

  private fun texts(view: View): List<String> =
    when {
      view.visibility != View.VISIBLE -> emptyList()
      view is ViewGroup -> (0 until view.childCount).flatMap { texts(view.getChildAt(it)) }
      view is TextView -> listOfNotNull(view.text.toString().ifEmpty { null })
      else -> emptyList()
    }

  private fun content(widget: WidgetRender) =
    WidgetGrid.rows(context, listOf(listOf(WidgetPicture.tile(widget, null, "Tile", widget.open()))))

  private fun states() {
    val message = { id: Int -> context.getString(id) }
    val cases = listOf(
      render(WidgetStatus.NeverLoaded, null) to message(R.string.gw_widget_never_loaded),
      render(WidgetStatus.NeverLoaded, null, loading = true) to message(R.string.gw_widget_loading),
      render(WidgetStatus.Ready, "x") to "Tile",
      render(WidgetStatus.Ready, "x", loading = true) to "Tile",
      render(WidgetStatus.Offline, "x") to "Tile",
      render(WidgetStatus.Offline, null) to message(R.string.gw_widget_offline),
      render(WidgetStatus.SignedOut, null) to message(R.string.gw_widget_signed_out),
      render(WidgetStatus.Empty, null) to message(R.string.gw_widget_empty),
      render(WidgetStatus.Gone, null) to message(R.string.gw_widget_gone),
      render(WidgetStatus.NeverLoaded, null, needsSetup = true) to message(R.string.gw_widget_setup_needed),
    )

    for ((widget, expected) in cases) {
      val header = texts(apply(WidgetFrame.header(widget, "Title") { content(widget) }))
      val bleed = texts(apply(WidgetFrame.bleed(widget) { content(widget) }))

      assertTrue("header ${widget.status}: $header", expected in header)
      assertTrue("bleed ${widget.status}: $bleed", expected in bleed)
    }
  }

  @Test
  fun everyStateInflatesInLight() = states()

  @Test
  @Config(qualifiers = "night")
  fun everyStateInflatesInDark() = states()

  @Test
  fun aGridFillsItsSpaceExactlyAtOddSizesAndCounts() {
    val widget = render(WidgetStatus.Ready, "x")

    for (counts in listOf(listOf(1), listOf(1, 2, 2), listOf(3, 4), listOf(2, 2, 3))) {
      for ((width, height) in listOf(357 to 643, 1001 to 449)) {
        val lines = counts.map { count -> List(count) { WidgetPicture.tile(widget, null, "Tile", widget.open()) } }

        for (rows in listOf(true, false)) {
          val views = apply(if (rows) WidgetGrid.rows(context, lines) else WidgetGrid.columns(context, lines)) as ViewGroup

          views.measure(
            View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.EXACTLY),
            View.MeasureSpec.makeMeasureSpec(height, View.MeasureSpec.EXACTLY),
          )
          views.layout(0, 0, width, height)

          val last = views.getChildAt(views.childCount - 1)

          assertEquals("$counts lines", if (rows) height else width, if (rows) last.bottom else last.right)

          for (index in 0 until views.childCount) {
            val line = views.getChildAt(index) as ViewGroup
            val cell = line.getChildAt(line.childCount - 1)

            assertEquals("$counts line $index", if (rows) width else height, if (rows) cell.right else cell.bottom)
          }
        }
      }
    }
  }
}
