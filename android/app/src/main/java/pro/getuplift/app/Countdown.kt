package pro.getuplift.app

import android.content.Context
import androidx.core.app.NotificationManagerCompat
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import org.json.JSONArray
import org.json.JSONObject

/** The page's way in (src/restAlerts.ts). */
@CapacitorPlugin(name = "Countdown")
class CountdownPlugin : Plugin() {
    @PluginMethod
    fun set(call: PluginCall) { Countdown.set(context, call.getArray("alerts")); call.resolve(JSObject().put("sounds", Live.sounds(context))) }

    /** Someone is looking: take down what's showing, but leave what's still to come. */
    @PluginMethod
    fun seen(call: PluginCall) { Countdown.seen(context); call.resolve() }
}

/**
 * Timed holds, and rests the workout notification doesn't look after: each step says so when it ends. One alarm at a
 * time, for the next step, and an alarm clock each time (see [Phone.alarm]), so a run of short holds stays on the beat.
 */
object Countdown {
    private const val LIST = "countdown"
    private const val ID = 9102

    /** Replaces whatever was counting, and takes down what was showing. An empty list just clears. */
    fun set(c: Context, alerts: JSONArray) = synchronized(Taps) {
        Taps.prefs(c).edit().putString(LIST, alerts.toString()).commit()
        NotificationManagerCompat.from(c).cancel(ID)
        schedule(c)
    }

    fun seen(c: Context) = NotificationManagerCompat.from(c).cancel(ID)

    /** After a restart, which drops alarms: what's still to come. */
    fun resume(c: Context) = synchronized(Taps) {
        val now = System.currentTimeMillis()
        Taps.prefs(c).edit().putString(LIST, JSONArray(list(c).filter { it.getLong("at") > now }).toString()).commit()
        schedule(c)
    }

    private fun list(c: Context) = JSONArray(Taps.prefs(c).getString(LIST, "[]")).let { a -> List<JSONObject>(a.length()) { a.getJSONObject(it) } }

    private fun schedule(c: Context) = Phone.alarm(c, Phone.broadcast(c, "step", ""), list(c).firstOrNull()?.getLong("at") ?: 0, clock = true)

    fun ring(c: Context) = synchronized(Taps) {
        val now = System.currentTimeMillis()
        val (due, later) = list(c).partition { it.getLong("at") <= now + 500 }
        Taps.prefs(c).edit().putString(LIST, JSONArray(later).toString()).commit()
        schedule(c)
        val step = due.lastOrNull() ?: return
        // Gone first: one that's still showing would make this one arrive silently.
        NotificationManagerCompat.from(c).cancel(ID)
        Phone.notify(c, ID, Live.alert(c).setContentTitle(step.getString("title")).setContentText(step.getString("body")).build())
    }
}
