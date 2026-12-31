package pro.getuplift.app

import android.annotation.SuppressLint
import android.app.AlarmManager
import android.app.KeyguardManager
import android.app.Notification
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.ShortcutInfo
import android.content.pm.ShortcutManager
import android.graphics.drawable.Icon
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
    override fun load() {
        Taps.listener = { notifyListeners("acted", JSObject()) }
        Phone.shortcuts(context)
    }
    override fun handleOnDestroy() { Taps.listener = null }

    /** Everything tapped and not yet in the log, and where the rest stands. */
    @PluginMethod
    fun pull(call: PluginCall) = synchronized(Taps) {
        call.resolve(JSObject().put("rev", Taps.rev(context)).put("taps", Taps.all(context)).put("restEndsAt", Live.restEndsAt(context)))
    }

    @PluginMethod
    fun forget(call: PluginCall) { Taps.forget(context, call.getLong("at", 0)!!); call.resolve() }

    @PluginMethod
    fun secure(call: PluginCall) { call.resolve(JSObject().put("lock", context.getSystemService(KeyguardManager::class.java).isDeviceSecure).put("copies", Build.VERSION.SDK_INT >= 28)) }

    @PluginMethod
    fun sync(call: PluginCall) {
        val seen = call.getBoolean("seen", false)!!
        val ok = Live.sync(context, call.getInt("rev", -1)!!, call.getObject("plan"), call.getLong("restEndsAt", 0)!!, seen)
        if (ok) Reminders.sync(context, call.getArray("reminders"), call.getObject("still"), seen)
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
            "step" -> Countdown.ring(c)
            "remind" -> Reminders.ring(c)
            "still" -> Reminders.still(c)
            "weigh" -> Reminders.weighed(c, i)
        }
    }
}

/** The phone was restarted or the app updated: Android drops notifications then, and a restart drops alarms too. */
class RestartReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        if (i.action != Intent.ACTION_BOOT_COMPLETED && i.action != Intent.ACTION_MY_PACKAGE_REPLACED) return
        Live.show(c)
        Countdown.resume(c)
        Reminders.schedule(c)
    }
}

object Phone {
    /**
     * Each button has its own address, so an old notification's Done still means the set it showed. In the foreground
     * queue: in the ordinary one an alarm that rang on time can wait seconds behind other apps' when the phone wakes.
     */
    fun broadcast(c: Context, what: String, key: String, flags: Int = PendingIntent.FLAG_IMMUTABLE, with: Intent = Intent()): PendingIntent = PendingIntent.getBroadcast(c, 0,
        with.setClass(c, PhoneReceiver::class.java).addFlags(Intent.FLAG_RECEIVER_FOREGROUND).setData(Uri.parse("uplift://$what/$key")), PendingIntent.FLAG_UPDATE_CURRENT or flags)

    /** Open the app at a screen; src/phone.ts reads the address. */
    fun open(c: Context, screen: String): PendingIntent = PendingIntent.getActivity(c, 0,
        at(c, screen), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    private fun at(c: Context, screen: String) = Intent(c, MainActivity::class.java).setAction(Intent.ACTION_VIEW).setData(Uri.parse("uplift://$screen"))

    /** Hold the app icon. Set from code, not a file, so they carry the right app id in test and release builds alike. */
    fun shortcuts(c: Context) {
        fun item(screen: String, label: String, icon: Int) = ShortcutInfo.Builder(c, screen).setShortLabel(label).setIcon(Icon.createWithResource(c, icon)).setIntent(at(c, screen)).build()
        c.getSystemService(ShortcutManager::class.java).dynamicShortcuts = listOf(
            item("start", "Start next workout", R.drawable.ic_shortcut_start), item("weigh-in", "Log weight", R.drawable.ic_shortcut_weight))
    }

    /**
     * Ring at a time (0: don't), to the second if Android allows it. Works with the phone asleep. `clock`: as an alarm
     * clock, for rests. Android counts other alarms, as few as one an hour for an app it (or Xiaomi) thinks is rarely
     * used, and a workout has dozens. The price is an alarm icon in the status bar while it's set.
     */
    fun alarm(c: Context, ring: PendingIntent, at: Long, clock: Boolean = false) {
        val a = c.getSystemService(AlarmManager::class.java)
        if (at == 0L) a.cancel(ring)
        else if (exact(c)) {
            if (clock) a.setAlarmClock(AlarmManager.AlarmClockInfo(at, open(c, "active")), ring)
            else a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, ring)
        } else a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, ring)
    }

    fun exact(c: Context) = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || c.getSystemService(AlarmManager::class.java).canScheduleExactAlarms()

    @SuppressLint("MissingPermission") // checked right here
    fun notify(c: Context, id: Int, n: Notification) {
        val m = NotificationManagerCompat.from(c)
        if (m.areNotificationsEnabled()) m.notify(id, n)
    }
}
