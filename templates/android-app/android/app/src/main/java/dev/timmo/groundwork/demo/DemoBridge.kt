/**
 * Everything in the Kotlin that's only the demo, so an app copied from it
 * deletes this file: the requests the demo's pages make, and the answers to
 * the buttons on the pushes the phone shows itself.
 */
package dev.timmo.groundwork.demo

import android.Manifest
import android.app.Activity
import android.app.Application
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.net.nsd.NsdManager
import android.net.nsd.NsdServiceInfo
import android.os.BatteryManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import dev.timmo.groundwork.shell.Bridge
import dev.timmo.groundwork.shell.BridgeReply
import dev.timmo.groundwork.shell.Push
import dev.timmo.groundwork.shell.ServiceDiscovery
import dev.timmo.groundwork.shell.ShellActivity
import dev.timmo.groundwork.shell.ShellHttp
import dev.timmo.groundwork.shell.ShellHttpResult
import dev.timmo.groundwork.widgets.WidgetChoice
import dev.timmo.groundwork.widgets.WidgetStore
import java.net.ServerSocket
import org.json.JSONArray
import org.json.JSONObject

/**
 * The service the phone's own pushes come from. No request reaches it: the
 * app's action sender answers for it.
 */
private const val PHONE_SERVICE = "https://phone.invalid/"

private const val SERVICE_TYPE = "_groundwork-demo._tcp"
private const val PREFS = "demo"

/**
 * Answers the buttons on a push in place of the shell, set here so it's there
 * when a button starts the app.
 */
class DemoApplication : Application() {
  override fun onCreate() {
    super.onCreate()

    Push.actionSender =
      Push.ActionSender { context, service, method, path, bodyJson ->
        // The phone's own pushes: a path ending `fail` is turned down
        val answer =
          if (service == PHONE_SERVICE) {
            (if (path.endsWith("fail")) 500 else 200) to ""
          } else {
            send(context, service, method, path, bodyJson)
          }

        DemoActions.add(context, method, path, bodyJson, answer.first)
        answer
      }
  }

  /** A real service's button, sent as the shell would. */
  private fun send(context: Context, service: String, method: String, path: String, body: String?): Pair<Int, String> =
    when (val result = ShellHttp.request(context, service, path, method, body = body)) {
      is ShellHttpResult.Ok -> result.status to result.bytes.decodeToString()
      is ShellHttpResult.HttpError -> result.status to result.body
      ShellHttpResult.SignedOut -> 401 to ""
      is ShellHttpResult.NetworkError -> 0 to ""
    }
}

/** The buttons pressed on pushes, newest first, kept for when the page is closed. */
private object DemoActions {
  private val main = Handler(Looper.getMainLooper())

  /** Told of each new one, on the main thread. */
  var listener: ((JSONObject) -> Unit)? = null

  fun all(context: Context): JSONArray =
    JSONArray(context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("actions", "[]"))

  fun add(context: Context, method: String, path: String, bodyJson: String?, status: Int) {
    val action =
      JSONObject()
        .put("method", method)
        .put("path", path)
        .put("body", bodyJson?.let(::JSONObject) ?: JSONObject.NULL)
        .put("status", status)
        .put("at", System.currentTimeMillis())
    val kept = JSONArray().put(action)
    val before = all(context)

    for (index in 0 until minOf(before.length(), 19)) kept.put(before.get(index))

    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("actions", kept.toString()).apply()
    main.post { listener?.invoke(action) }
  }
}

/** The demo's requests. `ask` is the activity's `withPermission`. */
class DemoBridge(
  private val activity: ShellActivity,
  private val ask: (String, (Boolean) -> Unit) -> Unit,
) {
  private val main = Handler(Looper.getMainLooper())
  private var offered: Pair<NsdManager.RegistrationListener, ServerSocket>? = null
  private var resumed: (() -> Unit)? = null

  fun register(bridge: Bridge) {
    DemoActions.listener = { bridge.send("demoAction", it) }
    activity.registerActivityLifecycleCallbacks(lifecycle)

    bridge.handle("battery") { _, reply ->
      reply.ok(
        activity
          .getSystemService(BatteryManager::class.java)
          .getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
      )
    }
    bridge.handle("phone") { _, reply ->
      reply.ok(
        JSONObject()
          .put("android", Build.VERSION.RELEASE)
          .put("sdk", Build.VERSION.SDK_INT)
          .put("model", "${Build.MANUFACTURER} ${Build.MODEL}")
          .put("app", activity.packageManager.getPackageInfo(activity.packageName, 0).versionName)
      )
    }

    // A request answered at once, then a message from Kotlin a moment later
    bridge.handle("ping") { request, reply ->
      main.postDelayed(
        { bridge.send("demoMessage", JSONObject().put("at", System.currentTimeMillis())) },
        request.paramsObject.optLong("delayMs", 1_000),
      )
      reply.ok(true)
    }

    // A push without a server, through the shell's own code
    bridge.handle("showPush") { request, reply ->
      val payload = request.paramsObject.getJSONObject("payload")

      ask(Manifest.permission.POST_NOTIFICATIONS) {
        reply.ok(activity.notifications.showPush(payload, PHONE_SERVICE))
      }
    }
    bridge.handle("demoActions") { _, reply -> reply.ok(DemoActions.all(activity)) }

    // A pretend download counted down as ongoing work, a Live Update on Android 16
    bridge.handle("ongoing") { request, reply ->
      val id = request.paramsObject.optString("id", "download")
      val steps = request.paramsObject.optInt("steps", 10)

      fun step(done: Int) {
        val ongoing =
          JSONObject()
            .put("id", id)
            .put("status", if (done == steps) "Done" else "${done * 100 / steps}%")
            .put("progress", JSONObject().put("value", done).put("max", steps))
            .put("done", done == steps)

        activity.notifications.showOngoing("Downloading firmware 1.21", ongoing, "groundwork-demo://notifications")

        if (done < steps) main.postDelayed({ step(done + 1) }, 1_000)
      }

      ask(Manifest.permission.POST_NOTIFICATIONS) { granted ->
        if (granted) step(0)
        reply.ok(granted)
      }
    }

    bridge.handle("permissions") { _, reply ->
      reply.ok(
        JSONObject()
          .put("notifications", activity.notifications.permission)
          .put("camera", activity.permissionState(Manifest.permission.CAMERA))
          .put("microphone", activity.permissionState(Manifest.permission.RECORD_AUDIO))
          .put("localNetwork", localNetwork())
      )
    }
    bridge.handle("askPermission") { request, reply ->
      when (request.paramsObject.getString("id")) {
        "notifications" ->
          ask(Manifest.permission.POST_NOTIFICATIONS) { reply.ok(activity.notifications.permission) }
        "camera" -> askFor(Manifest.permission.CAMERA, reply)
        "microphone" -> askFor(Manifest.permission.RECORD_AUDIO, reply)
        "localNetwork" ->
          if (localNetworkGated) askFor(ShellActivity.ACCESS_LOCAL_NETWORK, reply) else reply.ok(localNetwork())
        else -> reply.error("No permission has that id")
      }
    }

    // Android's own settings, where a refused permission is turned back on
    bridge.handle("openSettings") { request, reply ->
      val intent =
        if (request.paramsObject.optString("screen") == "notifications") {
          Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE, activity.packageName)
        } else {
          Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", activity.packageName, null))
        }

      activity.startActivity(intent)
      reply.ok(true)
    }

    // The demo's widgets on the home screen, and what each one shows
    bridge.handle("widgets") { _, reply -> reply.ok(widgets()) }
    // False when the home screen can't pin one. Pinning doesn't open its setup
    bridge.handle("pinWidget") { request, reply ->
      val manager = AppWidgetManager.getInstance(activity)
      val provider =
        if (request.paramsObject.getString("widget") == "samples") SamplesWidget::class.java
        else SampleWidget::class.java

      reply.ok(
        manager.isRequestPinAppWidgetSupported &&
          manager.requestPinAppWidget(ComponentName(activity, provider), null, null)
      )
    }
    bridge.handle("setUpWidget") { request, reply ->
      val id = request.paramsObject.getInt("id")
      val screen = AppWidgetManager.getInstance(activity).getAppWidgetInfo(id)?.configure

      if (screen == null) {
        reply.error("That widget is gone")
      } else {
        activity.startActivity(
          Intent(AppWidgetManager.ACTION_APPWIDGET_CONFIGURE)
            .setComponent(screen)
            .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)
        )
        reply.ok(true)
      }
    }
    // Sets what the next load finds, when a `state` is sent, and answers the one set
    bridge.handle("widgetState") { request, reply ->
      val state = request.paramsObject.optString("state")

      if (state.isNotEmpty()) {
        Samples.setState(activity, state)
        SampleWidget().refresh(activity)
        SamplesWidget().refresh(activity)
      }

      reply.ok(Samples.state(activity))
    }
    resumed = { bridge.send("demoResumed", JSONObject()) }
    SampleRemovals.listener = { bridge.send("demoWidgetRemoved", JSONObject()) }

    // A service for `discoverServices` to find, when the network has none
    bridge.handle("offerService") { request, reply ->
      withdraw()

      if (!request.paramsObject.optBoolean("on", true)) {
        reply.ok(null)
      } else if (!localNetworkGated) {
        offer(reply)
      } else {
        ask(ShellActivity.ACCESS_LOCAL_NETWORK) {
          if (it) offer(reply) else reply.error("Local network access was refused")
        }
      }
    }
  }

  private val localNetworkGated: Boolean
    get() = ServiceDiscovery(activity).localNetworkGated

  /** The permission's state, or `unavailable` before Android 17, which doesn't ask. */
  private fun localNetwork(): String =
    if (localNetworkGated) activity.permissionState(ShellActivity.ACCESS_LOCAL_NETWORK) else "unavailable"

  private fun widgets(): JSONArray {
    val manager = AppWidgetManager.getInstance(activity)
    val store = WidgetStore(activity)
    val list = JSONArray()

    for ((provider, many) in listOf(SampleWidget::class.java to false, SamplesWidget::class.java to true)) {
      for (id in manager.getAppWidgetIds(ComponentName(activity, provider))) {
        // One just taken off the home screen keeps its id for a moment
        if (manager.getAppWidgetInfo(id) == null) continue

        val choice = store.choice(id)

        list.put(
          JSONObject()
            .put("id", id)
            .put("many", many)
            .put("all", choice is WidgetChoice.All)
            .put("picked", (choice as? WidgetChoice.Picked)?.let { JSONArray(it.ids) } ?: JSONObject.NULL)
        )
      }
    }

    return list
  }

  private fun askFor(permission: String, reply: BridgeReply) =
    ask(permission) { reply.ok(activity.permissionState(permission)) }

  private fun offer(reply: BridgeReply) {
    val socket = ServerSocket(0)
    val info =
      NsdServiceInfo().apply {
        serviceName = "Groundwork demo"
        serviceType = SERVICE_TYPE
        port = socket.localPort
        setAttribute("from", "${Build.MANUFACTURER} ${Build.MODEL}")
      }
    val listener =
      object : NsdManager.RegistrationListener {
        override fun onServiceRegistered(registered: NsdServiceInfo) {
          main.post {
            reply.ok(JSONObject().put("name", registered.serviceName).put("type", SERVICE_TYPE))
          }
        }

        override fun onRegistrationFailed(failed: NsdServiceInfo, errorCode: Int) {
          main.post { reply.error("The service couldn't be offered ($errorCode)") }
        }

        override fun onServiceUnregistered(gone: NsdServiceInfo) = Unit

        override fun onUnregistrationFailed(failed: NsdServiceInfo, errorCode: Int) = Unit
      }

    offered = listener to socket
    activity.getSystemService(NsdManager::class.java).registerService(info, NsdManager.PROTOCOL_DNS_SD, listener)
  }

  private fun withdraw() {
    val (listener, socket) = offered ?: return

    offered = null
    runCatching { activity.getSystemService(NsdManager::class.java).unregisterService(listener) }
    socket.close()
  }

  private val lifecycle =
    object : Application.ActivityLifecycleCallbacks {
      override fun onActivityDestroyed(destroyed: Activity) {
        DemoActions.listener = null
        SampleRemovals.listener = null
        withdraw()
      }

      override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) = Unit

      override fun onActivityStarted(activity: Activity) = Unit

      // Also after Android's sheet for adding a widget, which only pauses the app
      override fun onActivityResumed(activity: Activity) {
        if (activity === this@DemoBridge.activity) resumed?.invoke()
      }

      override fun onActivityPaused(activity: Activity) = Unit

      override fun onActivityStopped(activity: Activity) = Unit

      override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) = Unit
    }
}
