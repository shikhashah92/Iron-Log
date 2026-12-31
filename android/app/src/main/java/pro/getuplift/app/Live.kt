package pro.getuplift.app

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.os.Build
import android.os.SystemClock
import android.view.View
import android.widget.RemoteViews
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import org.json.JSONObject

/**
 * The workout notification: the next set, the rest countdown, Done and +30s. The page works out every set ahead
 * (src/livePlan.ts) and hands them over; from there this can go on without it, asleep or killed. A Done tap is saved in
 * [Taps] before anything else, and the page puts it into the log when it next runs.
 */
object Live {
    private const val PLAN = "plan"
    private const val POS = "pos" // how many of the plan's sets have been done from here
    private const val REST = "restEndsAt"
    private const val TAPPED = "tappedAt"
    private const val ONGOING = 9100
    private const val ALERT = 9101
    private const val DOUBLE_TAP = 2000L
    private const val CHANNEL = "workout"
    private const val REST_CHANNEL = "rest" // the one src/restAlerts.ts makes, so it's one switch in Android's settings

    /** Can't be swiped away. Not on Xiaomi: it takes such a notification down when it closes the app. (Live Updates need it.) */
    private val stays = Build.VERSION.SDK_INT >= 36 || !Build.MANUFACTURER.equals("Xiaomi", true)

    /** Android 16+, unless the person switched Live Updates off for Uplift. */
    private fun promoted(c: Context) = Build.VERSION.SDK_INT >= 36 && c.getSystemService(NotificationManager::class.java).canPostPromotedNotifications()

    private fun plan(c: Context) = Taps.prefs(c).getString(PLAN, null)?.let { JSONObject(it) }
    private fun step(c: Context, plan: JSONObject) = plan.getJSONArray("steps").optJSONObject(Taps.prefs(c).getInt(POS, 0))
    fun restEndsAt(c: Context) = Taps.prefs(c).getLong(REST, 0)

    /**
     * The page's version of things. Refused (false) if a button was tapped that the page hasn't heard of: it has to take
     * that in first. `seen`: someone is looking at the app, so a "Rest over" alert has done its job.
     */
    fun sync(c: Context, rev: Int, plan: JSONObject?, restEndsAt: Long, seen: Boolean): Boolean = synchronized(Taps) {
        if (rev != Taps.rev(c)) return false
        val e = Taps.prefs(c).edit().putInt(POS, 0)
        if (plan == null) e.remove(PLAN).remove(REST)
        else {
            e.putString(PLAN, plan.toString())
            // The page can run on behind a locked screen and see the rest end a moment before the alarm does: only
            // someone looking may call it off.
            if (restEndsAt > 0 || seen) e.putLong(REST, restEndsAt)
        }
        e.commit()
        if (plan == null || seen || restEndsAt > 0) NotificationManagerCompat.from(c).cancel(ALERT)
        show(c)
        true
    }

    /** Done: `key` is the set that was on the notification tapped, so a stale one can't log the set after it. */
    fun done(c: Context, key: String) = synchronized(Taps) {
        val plan = plan(c) ?: return
        val step = step(c, plan) ?: return show(c)
        val now = System.currentTimeMillis()
        if (key != keyOf(plan, step) || !step.getBoolean("can") || now - Taps.prefs(c).getLong(TAPPED, 0) in 0 until DOUBLE_TAP) return show(c)
        val rest = step.getInt("rest")
        Taps.add(c, JSONObject().put("kind", "set").put("workoutId", plan.getString("workoutId"))
            .put("exerciseId", step.getString("exerciseId")).put("i", step.getInt("i")).put("j", step.getInt("j")).put("w", step.opt("w")).put("r", step.opt("r"))) {
            putInt(POS, Taps.prefs(c).getInt(POS, 0) + 1).putLong(TAPPED, now).putLong(REST, if (rest > 0) now + rest * 1000L else 0)
        }
        NotificationManagerCompat.from(c).cancel(ALERT)
        Reminders.stillGoing(c)
        show(c)
        Taps.tell()
    }

    fun more(c: Context) = synchronized(Taps) {
        if (plan(c) == null) return
        Taps.change(c) { putLong(REST, maxOf(System.currentTimeMillis(), restEndsAt(c)) + 30_000) }
        NotificationManagerCompat.from(c).cancel(ALERT)
        show(c)
        Taps.tell()
    }

    /** The alarm at the end of a rest. */
    fun restOver(c: Context) = synchronized(Taps) {
        val end = restEndsAt(c)
        val plan = plan(c)
        if (plan == null || end == 0L) return
        if (end > System.currentTimeMillis() + 500) return show(c) // moved meanwhile: that sets a new alarm
        Taps.prefs(c).edit().putLong(REST, 0).commit()
        val step = step(c, plan)
        // Gone first: one that's still showing would make this one arrive silently.
        NotificationManagerCompat.from(c).cancel(ALERT)
        val n = alert(c).setContentTitle("Rest over")
            .setContentText(if (step == null) "All sets done." else "${step.getString("title")}: ${step.getString("text")}")
        if (step != null) {
            buttons(c, n, plan, step, true)
            compact(c, n, plan, step, "Rest over", "${step.getString("title")}: ${step.getString("text")}", 0, true)
        }
        Phone.notify(c, ALERT, n.build())
        show(c)
    }

    /** Draw the notification from what's saved, and set the alarm to match. Also after a restart or an update. */
    fun show(c: Context): Unit = synchronized(Taps) {
        val plan = plan(c)
        val end = restEndsAt(c)
        val resting = plan != null && end > System.currentTimeMillis()
        Phone.alarm(c, Phone.broadcast(c, "restOver", ""), if (resting) end else 0, clock = true)
        if (plan == null) return NotificationManagerCompat.from(c).cancel(ONGOING)
        channels(c)
        val step = step(c, plan)
        val n = base(c, CHANNEL).setOngoing(stays).setOnlyAlertOnce(true).setCategory(NotificationCompat.CATEGORY_WORKOUT)
            .setSubText(plan.getString("name"))
            .setContentTitle(step?.getString("title") ?: "All sets done")
            .setContentText(step?.let { (if (resting) "Rest, then " else "") + it.getString("text") } ?: "Open Uplift to finish.")
            .setShowWhen(resting).setUsesChronometer(resting).setChronometerCountDown(resting)
            .setRequestPromotedOngoing(promoted(c)) // a Live Update, with the countdown in the status bar
        if (resting) n.setWhen(end)
        if (step != null) {
            buttons(c, n, plan, step, resting)
            if (!promoted(c)) compact(c, n, plan, step, step.getString("title"), step.getString("text"), if (resting) end else 0, resting)
        }
        Phone.notify(c, ONGOING, n.build())
    }

    private fun keyOf(plan: JSONObject, step: JSONObject) = "${plan.getString("workoutId")}/${step.getInt("i")}/${step.getInt("j")}/${step.opt("w")}/${step.opt("r")}" // opt: a plan saved by an older version has neither

    private fun buttons(c: Context, n: NotificationCompat.Builder, plan: JSONObject, step: JSONObject, more: Boolean) {
        if (step.getBoolean("can")) n.addAction(0, "Done", Phone.broadcast(c, "done", keyOf(plan, step)))
        if (more) n.addAction(0, "+30s", Phone.broadcast(c, "more", ""))
    }

    /**
     * The same buttons on the folded notification. Some phones (Xiaomi's MIUI) won't unfold one on the lock screen, so
     * Done was out of reach there. Not on a Live Update: that shows its buttons, and has to use the standard look.
     */
    private fun compact(c: Context, n: NotificationCompat.Builder, plan: JSONObject, step: JSONObject, title: String, text: String, restEnd: Long, more: Boolean) {
        val v = RemoteViews(c.packageName, R.layout.live)
        v.setTextViewText(R.id.live_title, title)
        v.setTextViewText(R.id.live_text, text)
        if (restEnd > 0) {
            v.setViewVisibility(R.id.live_rest, View.VISIBLE)
            v.setChronometerCountDown(R.id.live_rest, true)
            v.setChronometer(R.id.live_rest, SystemClock.elapsedRealtime() + restEnd - System.currentTimeMillis(), null, true)
        }
        if (step.getBoolean("can")) {
            v.setViewVisibility(R.id.live_done, View.VISIBLE)
            v.setOnClickPendingIntent(R.id.live_done, Phone.broadcast(c, "done", keyOf(plan, step)))
        }
        if (more) {
            v.setViewVisibility(R.id.live_more, View.VISIBLE)
            v.setOnClickPendingIntent(R.id.live_more, Phone.broadcast(c, "more", ""))
        }
        n.setStyle(NotificationCompat.DecoratedCustomViewStyle()).setCustomContentView(v)
    }

    /** One that sounds: a rest or a hold is over. */
    fun alert(c: Context): NotificationCompat.Builder {
        channels(c)
        return base(c, REST_CHANNEL).setAutoCancel(true).setCategory(NotificationCompat.CATEGORY_ALARM).setPriority(NotificationCompat.PRIORITY_HIGH)
    }

    /** Whether an alert will really be heard, and on time. */
    fun sounds(c: Context): Boolean {
        channels(c)
        return NotificationManagerCompat.from(c).areNotificationsEnabled() && Phone.exact(c)
            && c.getSystemService(NotificationManager::class.java).getNotificationChannel(REST_CHANNEL).importance != NotificationManager.IMPORTANCE_NONE
    }

    private fun base(c: Context, channel: String) = NotificationCompat.Builder(c, channel)
        .setSmallIcon(R.drawable.ic_stat_uplift).setColor(0xFF12B981.toInt())
        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
        .setContentIntent(Phone.open(c, "active"))

    private fun channels(c: Context) {
        val m = c.getSystemService(NotificationManager::class.java)
        // Default importance with the sound taken out: a low-importance ("silent") one is left off the lock screen by newer Androids.
        m.createNotificationChannel(NotificationChannel(CHANNEL, "Workout in progress", NotificationManager.IMPORTANCE_DEFAULT).apply {
            setSound(null, null); enableVibration(false)
            description = "Your next set, on the lock screen"; lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC; setShowBadge(false)
        })
        m.createNotificationChannel(NotificationChannel(REST_CHANNEL, "Rest timer", NotificationManager.IMPORTANCE_HIGH).apply {
            description = "When your rest or hold is over"; lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC; enableVibration(true)
        })
    }
}
