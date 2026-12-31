package pro.getuplift.app

import android.annotation.SuppressLint
import android.app.AlarmManager
import android.app.Notification
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationManagerCompat
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/** The page's way in (src/phone.ts). */
@CapacitorPlugin(name = "Phone")
class PhonePlugin : Plugin() {
    override fun load() { Taps.listener = { notifyListeners("acted", JSObject()) } }
    override fun handleOnDestroy() { Taps.listener = null }

    /** Everything tapped and not yet in the log, and where the rest stands. */
    @PluginMethod
    fun pull(call: PluginCall) = synchronized(Taps) {
        call.resolve(JSObject().put("rev", Taps.rev(context)).put("taps", Taps.all(context)).put("restEndsAt", Live.restEndsAt(context)))
    }

    @PluginMethod
    fun forget(call: PluginCall) { Taps.forget(context, call.getLong("at", 0)!!); call.resolve() }

    @PluginMethod
    fun live(call: PluginCall) {
        val ok = Live.sync(context, call.getInt("rev", -1)!!, call.getObject("plan"), call.getLong("restEndsAt", 0)!!, call.getBoolean("seen", false)!!)
        call.resolve(JSObject().put("ok", ok))
    }
}

/** Notification buttons and alarms land here, whether or not the app is running. */
class PhoneReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        when (i.data?.host) {
            "done" -> Live.done(c, i.data!!.path!!.drop(1))
            "more" -> Live.more(c)
            "restOver" -> Live.restOver(c)
        }
    }
}

/** The phone was restarted or the app updated: Android drops notifications then, and a restart drops alarms too. */
class RestartReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        if (i.action == Intent.ACTION_BOOT_COMPLETED || i.action == Intent.ACTION_MY_PACKAGE_REPLACED) Live.show(c)
    }
}

object Phone {
    /** Each button has its own address, so an old notification's Done still means the set it showed. */
    fun broadcast(c: Context, what: String, key: String, flags: Int = PendingIntent.FLAG_IMMUTABLE): PendingIntent = PendingIntent.getBroadcast(c, 0,
        Intent(c, PhoneReceiver::class.java).setData(Uri.parse("uplift://$what/$key")), PendingIntent.FLAG_UPDATE_CURRENT or flags)

    /** Open the app at a screen; src/phone.ts reads the address. */
    fun open(c: Context, screen: String): PendingIntent = PendingIntent.getActivity(c, 0,
        Intent(c, MainActivity::class.java).setAction(Intent.ACTION_VIEW).setData(Uri.parse("uplift://$screen")), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)

    fun exact(a: AlarmManager) = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || a.canScheduleExactAlarms()

    @SuppressLint("MissingPermission") // checked right here
    fun notify(c: Context, id: Int, n: Notification) {
        val m = NotificationManagerCompat.from(c)
        if (m.areNotificationsEnabled()) m.notify(id, n)
    }
}
