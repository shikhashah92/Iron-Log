package pro.getuplift.app

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.RemoteInput as PlatformInput
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.RemoteInput
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate

/**
 * Reminders the page planned (src/reminders.ts): kept here in order, with one alarm for the next. Also "Still training?",
 * which moves on with every set logged from the lock screen.
 */
object Reminders {
    private const val LIST = "reminders"
    private const val DAY = "remindedOn"
    private const val STILL = "stillAt" // 0: no workout to ask about; ASKED: there is, and it's been an hour already
    private const val ASKED = -1L
    private const val STILL_NAME = "stillName"
    private const val ID = 9200
    private const val STILL_ID = 9201
    private const val CHANNEL = "reminders"
    private const val HOUR = 3_600_000L
    const val TYPED = "weight"

    fun sync(c: Context, list: JSONArray, still: JSONObject?, seen: Boolean) = synchronized(Taps) {
        // Already past when the page says so: someone has just opened the app, so there's nothing to ask.
        val at = still?.getLong("at") ?: 0
        Taps.prefs(c).edit().putString(LIST, list.toString()).putLong(STILL, if (at in 1..System.currentTimeMillis()) ASKED else at)
            .putString(STILL_NAME, still?.getString("name")).commit()
        if (seen) NotificationManagerCompat.from(c).run { cancel(ID); cancel(STILL_ID) }
        schedule(c)
    }

    private fun list(c: Context) = JSONArray(Taps.prefs(c).getString(LIST, "[]")).let { a -> List(a.length()) { a.getJSONObject(it) } }

    /** Set both alarms from what's saved. One that came due while the phone was off still counts for two hours. */
    // ponytail: times are fixed when planned, so after flying to another time zone they're off until Uplift is next opened.
    fun schedule(c: Context) = synchronized(Taps) {
        val now = System.currentTimeMillis()
        val next = list(c).firstOrNull { it.getLong("at") > now - 2 * HOUR }
        val still = Taps.prefs(c).getLong(STILL, 0)
        val at = next?.getLong("at") ?: 0
        // Android may allow one ordinary alarm an hour (see Phone.alarm). "Still training?" would use it up, so a reminder
        // in the hour after goes as an alarm clock. Not always: its icon would then be there day and night.
        Phone.alarm(c, Phone.broadcast(c, "remind", ""), at, clock = still > 0 && at in still..still + HOUR)
        Phone.alarm(c, Phone.broadcast(c, "still", ""), if (still > now - 2 * HOUR) still else 0)
    }

    fun ring(c: Context) = synchronized(Taps) {
        val now = System.currentTimeMillis()
        val (due, later) = list(c).partition { it.getLong("at") <= now }
        Taps.prefs(c).edit().putString(LIST, JSONArray(later).toString()).commit()
        schedule(c)
        val today = LocalDate.now().toString()
        val r = due.lastOrNull() ?: return
        if (r.getLong("at") < now - 2 * HOUR || Taps.prefs(c).getString(DAY, "") == today) return // at most one a day
        Taps.prefs(c).edit().putString(DAY, today).commit()
        show(c, r, r.getString("text"))
    }

    private fun show(c: Context, r: JSONObject, text: String) {
        val n = base(c).setContentTitle(r.getString("title")).setContentText(text).setContentIntent(Phone.open(c, r.getString("open")))
        r.optJSONObject("weigh")?.let {
            // The answer comes back in the intent, so this one has to be mutable. It names our own receiver.
            val reply = Phone.broadcast(c, "weigh", "", PendingIntent.FLAG_MUTABLE, Intent().putExtra("reminder", r.toString()))
            n.addAction(NotificationCompat.Action.Builder(0, "Log weight", reply)
                .addRemoteInput(RemoteInput.Builder(TYPED).setLabel("Weight in ${it.getString("unit")}").build()).build())
        }
        Phone.notify(c, ID, n.build())
    }

    /** A weight typed in the reminder. */
    fun weighed(c: Context, i: Intent) = synchronized(Taps) {
        val r = JSONObject(i.getStringExtra("reminder") ?: return)
        val typed = PlatformInput.getResultsFromIntent(i)?.getCharSequence(TYPED)?.toString()?.trim() ?: return
        val weigh = r.getJSONObject("weigh")
        val unit = weigh.getString("unit")
        val n = typed.lowercase().removeSuffix(unit).trim().replace(',', '.').toDoubleOrNull()
        val kg = if (unit == "lb") n?.div(2.20462262) else n
        // The same limits as the weigh-in screen. "NaN" is a number to Kotlin, but it's in no range.
        if (kg == null || kg !in 20.0..400.0) return show(c, r, "“${typed.take(20)}” doesn’t look like a weight in $unit. Try again.")
        Taps.add(c, JSONObject().put("kind", "weigh").put("profileId", weigh.getString("profileId")).put("weight", kg))
        // Said so in the same place: Android shows a spinner until the notification it was typed in changes.
        Phone.notify(c, ID, base(c).setContentTitle("Weight logged").setContentText("${typed.lowercase().removeSuffix(unit).trim()} $unit")
            .setContentIntent(Phone.open(c, "weigh-ins")).setSilent(true).setTimeoutAfter(8000).build())
        Taps.tell()
    }

    /** A set was logged from the lock screen: the workout isn't forgotten. */
    fun stillGoing(c: Context) {
        if (Taps.prefs(c).getLong(STILL, 0) == 0L) return
        Taps.prefs(c).edit().putLong(STILL, System.currentTimeMillis() + HOUR).commit()
        NotificationManagerCompat.from(c).cancel(STILL_ID)
        schedule(c)
    }

    fun still(c: Context) = synchronized(Taps) {
        val at = Taps.prefs(c).getLong(STILL, 0)
        if (at <= 0 || at > System.currentTimeMillis() + 500) return
        Taps.prefs(c).edit().putLong(STILL, ASKED).commit()
        Phone.notify(c, STILL_ID, base(c).setContentTitle("Still training?")
            .setContentText("“${Taps.prefs(c).getString(STILL_NAME, "")}” hasn’t changed for an hour. Finish it if you’re done.")
            .setContentIntent(Phone.open(c, "active")).build())
    }

    private fun base(c: Context): NotificationCompat.Builder {
        c.getSystemService(NotificationManager::class.java).createNotificationChannel(
            NotificationChannel(CHANNEL, "Reminders", NotificationManager.IMPORTANCE_DEFAULT).apply { description = "Training days, weigh-ins and forgotten workouts" })
        return NotificationCompat.Builder(c, CHANNEL).setSmallIcon(R.drawable.ic_stat_uplift).setColor(0xFF12B981.toInt())
            .setCategory(NotificationCompat.CATEGORY_REMINDER).setAutoCancel(true)
    }
}
