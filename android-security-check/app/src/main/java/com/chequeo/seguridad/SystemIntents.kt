package com.chequeo.seguridad

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import android.widget.Toast

object SystemIntents {

    fun appInfo(pkg: String) =
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$pkg"))

    @Suppress("DEPRECATION")
    fun uninstall(pkg: String) = Intent(Intent.ACTION_DELETE, Uri.parse("package:$pkg"))

    fun accessibilitySettings() = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)

    fun notificationListenerSettings() = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)

    fun securitySettings() = Intent(Settings.ACTION_SECURITY_SETTINGS)

    fun launch(context: Context, intent: Intent) {
        try {
            context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (_: ActivityNotFoundException) {
            Toast.makeText(context, "No se pudo abrir esta pantalla en su teléfono", Toast.LENGTH_LONG).show()
        }
    }
}
