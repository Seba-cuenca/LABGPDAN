package com.chequeo.seguridad.watch

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import androidx.core.content.ContextCompat

/**
 * Since Android 8, PACKAGE_ADDED / PACKAGE_REPLACED are not delivered to manifest receivers, so
 * this one is registered at runtime and only works while the app process is alive. The periodic
 * [ScanWorker] covers the rest.
 */
class PackageChangeReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.data?.schemeSpecificPart == context.packageName) return
        WatchScheduler.checkSoon(context)
    }

    companion object {
        fun register(context: Context) {
            val filter = IntentFilter().apply {
                addAction(Intent.ACTION_PACKAGE_ADDED)
                addAction(Intent.ACTION_PACKAGE_REPLACED)
                addDataScheme("package")
            }
            ContextCompat.registerReceiver(
                context.applicationContext,
                PackageChangeReceiver(),
                filter,
                ContextCompat.RECEIVER_NOT_EXPORTED,
            )
        }
    }
}

/** Manifest receiver for the broadcasts Android still delivers to stopped apps. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            Intent.ACTION_BOOT_COMPLETED, Intent.ACTION_MY_PACKAGE_REPLACED -> WatchScheduler.checkSoon(context)
        }
    }
}
