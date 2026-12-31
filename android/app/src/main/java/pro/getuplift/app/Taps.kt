package pro.getuplift.app

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject

/**
 * What was tapped or typed in a notification, kept until the page has it safely in the log. The log itself lives in the
 * page's own storage, which nothing here can reach. Everything is written with commit(), so it's on disk before the
 * notification changes.
 */
object Taps {
    private const val TAPS = "taps"
    private const val REV = "rev" // goes up with every change made from here; the page says which one it knows
    private const val LAST = "lastTap"
    /** Set while the app is running: tells the page to come and look. */
    @Volatile var listener: (() -> Unit)? = null

    fun prefs(c: Context): SharedPreferences = c.applicationContext.getSharedPreferences("phone", Context.MODE_PRIVATE)
    fun rev(c: Context) = prefs(c).getInt(REV, 0)
    fun all(c: Context) = JSONArray(prefs(c).getString(TAPS, "[]"))
    fun tell() { listener?.invoke() }

    fun change(c: Context, also: SharedPreferences.Editor.() -> SharedPreferences.Editor) = synchronized(this) {
        prefs(c).edit().also().putInt(REV, rev(c) + 1).commit()
    }
    /** Save a tap, in the same write as whatever changes with it. Its time always goes up, whatever the clock does. */
    fun add(c: Context, tap: JSONObject, also: SharedPreferences.Editor.() -> SharedPreferences.Editor = { this }) = synchronized(this) {
        val at = maxOf(System.currentTimeMillis(), prefs(c).getLong(LAST, 0) + 1)
        val taps = all(c).put(tap.put("at", at))
        change(c) { also().putString(TAPS, taps.toString()).putLong(LAST, at) }
    }
    /** The page has everything up to `at` saved. */
    fun forget(c: Context, at: Long) = synchronized(this) {
        val old = all(c)
        val left = JSONArray()
        for (i in 0 until old.length()) old.getJSONObject(i).let { if (it.getLong("at") > at) left.put(it) }
        prefs(c).edit().putString(TAPS, left.toString()).commit()
    }
}
