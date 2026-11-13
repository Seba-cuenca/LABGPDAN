package com.chequeo.seguridad.watch

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.chequeo.seguridad.MainActivity
import com.chequeo.seguridad.R
import com.chequeo.seguridad.SystemIntents
import com.chequeo.seguridad.risk.RiskAssessment

class AlertNotifier(private val context: Context) {

    fun canNotify(): Boolean {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            return false
        }
        return NotificationManagerCompat.from(context).areNotificationsEnabled()
    }

    fun notify(assessment: RiskAssessment) {
        if (!canNotify()) return
        ensureChannel()
        val pkg = assessment.signals.packageName
        val requestCode = pkg.hashCode()
        val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE

        val openDetail = PendingIntent.getActivity(
            context, requestCode, MainActivity.detailIntent(context, pkg), flags,
        )
        val openSettings = PendingIntent.getActivity(
            context, requestCode + 1, SystemIntents.appInfo(pkg).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), flags,
        )
        val uninstall = PendingIntent.getActivity(
            context, requestCode + 2, SystemIntents.uninstall(pkg).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), flags,
        )

        val reasons = assessment.flags.take(3).joinToString(" · ") { it.title }
        val notification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_shield)
            .setContentTitle("Riesgo alto: ${assessment.signals.label}")
            .setContentText(reasons)
            .setStyle(
                NotificationCompat.BigTextStyle().bigText(
                    "$reasons\n\nToque para ver por qué y decidir qué hacer. Nada se borra sin su confirmación.",
                ),
            )
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setContentIntent(openDetail)
            .setAutoCancel(true)
            .addAction(0, "Ver detalles", openDetail)
            .addAction(0, "Quitar permisos", openSettings)
            .addAction(0, "Desinstalar", uninstall)
            .build()

        try {
            NotificationManagerCompat.from(context).notify(pkg, NOTIFICATION_ID, notification)
        } catch (_: SecurityException) {
            // Permission revoked between the check and the call.
        }
    }

    private fun ensureChannel() {
        val channel = NotificationChannel(
            CHANNEL_ID,
            "Alertas de riesgo alto",
            NotificationManager.IMPORTANCE_HIGH,
        ).apply { description = "Avisa cuando aparece una app o un permiso de riesgo alto." }
        context.getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }

    companion object {
        const val CHANNEL_ID = "alertas_riesgo_alto"
        const val NOTIFICATION_ID = 1
    }
}
