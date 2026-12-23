/** Gets the alarm for a load that was asked for and hasn't started. */
package dev.timmo.groundwork.widgets

import android.appwidget.AppWidgetManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class ShellWidgetOverdueReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    ShellWidgets.overdue(context, intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, 0))
  }
}
