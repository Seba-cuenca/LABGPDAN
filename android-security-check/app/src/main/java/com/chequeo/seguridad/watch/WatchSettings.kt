package com.chequeo.seguridad.watch

import android.content.Context

/** Local-only preferences for the background watch; nothing here ever leaves the device. */
class WatchSettings(context: Context) {

    private val prefs = context.applicationContext.getSharedPreferences("vigilancia", Context.MODE_PRIVATE)

    var enabled: Boolean
        get() = prefs.getBoolean(KEY_ENABLED, false)
        set(value) = prefs.edit().putBoolean(KEY_ENABLED, value).apply()

    var lastCheck: Long
        get() = prefs.getLong(KEY_LAST_CHECK, 0L)
        set(value) = prefs.edit().putLong(KEY_LAST_CHECK, value).apply()

    var knownHighRisk: Map<String, Set<String>>
        get() = AlertPolicy.decode(prefs.getStringSet(KEY_KNOWN, emptySet()).orEmpty())
        set(value) = prefs.edit().putStringSet(KEY_KNOWN, AlertPolicy.encode(value)).apply()

    private companion object {
        const val KEY_ENABLED = "enabled"
        const val KEY_LAST_CHECK = "last_check"
        const val KEY_KNOWN = "known_high_risk"
    }
}
