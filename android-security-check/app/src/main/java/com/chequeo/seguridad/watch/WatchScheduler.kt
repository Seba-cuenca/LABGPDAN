package com.chequeo.seguridad.watch

import android.content.Context
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import com.chequeo.seguridad.scan.AppScanner
import java.util.concurrent.TimeUnit

object WatchScheduler {
    const val PERIODIC_WORK = "vigilancia-periodica"
    const val ONE_SHOT_WORK = "vigilancia-inmediata"
    const val PERIOD_MINUTES = 30L

    fun enable(context: Context) {
        val settings = WatchSettings(context)
        // Baseline: apps already high-risk when the user turns this on are visible on the main
        // screen, so only later changes produce notifications.
        settings.knownHighRisk = AlertPolicy.evaluate(emptyMap(), AppScanner(context).scan()).known
        settings.lastCheck = System.currentTimeMillis()
        settings.enabled = true
        val request = PeriodicWorkRequestBuilder<ScanWorker>(PERIOD_MINUTES, TimeUnit.MINUTES).build()
        WorkManager.getInstance(context)
            .enqueueUniquePeriodicWork(PERIODIC_WORK, ExistingPeriodicWorkPolicy.UPDATE, request)
    }

    fun disable(context: Context) {
        WatchSettings(context).enabled = false
        WorkManager.getInstance(context).apply {
            cancelUniqueWork(PERIODIC_WORK)
            cancelUniqueWork(ONE_SHOT_WORK)
        }
    }

    /** Coalesces bursts (e.g. several app updates at once) into one pending check. */
    fun checkSoon(context: Context) {
        if (!WatchSettings(context).enabled) return
        WorkManager.getInstance(context).enqueueUniqueWork(
            ONE_SHOT_WORK,
            ExistingWorkPolicy.KEEP,
            OneTimeWorkRequestBuilder<ScanWorker>().build(),
        )
    }
}
