/**
 * The widget picker's live preview, on Android 15 and later. Published when
 * the kept theme changes; an app calls it again when its preview's data does.
 * Android allows about two an hour. Android 14 shows the app's `previewLayout`.
 */
package dev.timmo.groundwork.widgets

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProviderInfo
import android.content.ComponentName
import android.content.Context
import android.os.Build
import android.util.Log

object WidgetPreview {
  fun publish(context: Context, provider: ShellWidgetProvider) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) return

    val manager = AppWidgetManager.getInstance(context) ?: return

    runCatching {
      val views = provider.preview(context, WidgetPalette.of(context)) ?: return

      manager.setWidgetPreview(
        ComponentName(context, provider.javaClass),
        AppWidgetProviderInfo.WIDGET_CATEGORY_HOME_SCREEN,
        views,
      )
    }.onFailure { Log.w("GroundworkWidgets", "Couldn't publish a widget preview", it) }
  }
}
