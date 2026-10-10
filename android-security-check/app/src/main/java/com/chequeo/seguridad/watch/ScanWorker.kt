package com.chequeo.seguridad.watch

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.chequeo.seguridad.scan.AppScanner

/**
 * Full local rescan. Runs on the periodic schedule and after package broadcasts. A full scan is
 * needed (not just changed packages) because enabling Accessibility or notification access does
 * not change any package.
 */
class ScanWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {

    override suspend fun doWork(): Result {
        val settings = WatchSettings(applicationContext)
        if (!settings.enabled) return Result.success()

        val outcome = AlertPolicy.evaluate(settings.knownHighRisk, AppScanner(applicationContext).scan())
        val notifier = AlertNotifier(applicationContext)
        outcome.newAlerts.forEach(notifier::notify)

        settings.knownHighRisk = outcome.known
        settings.lastCheck = System.currentTimeMillis()
        return Result.success()
    }
}
