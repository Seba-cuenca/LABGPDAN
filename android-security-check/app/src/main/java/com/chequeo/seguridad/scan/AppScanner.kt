package com.chequeo.seguridad.scan

import android.Manifest
import android.app.AppOpsManager
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.pm.ApplicationInfo
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.os.Build
import android.provider.Settings
import android.provider.Telephony
import android.view.accessibility.AccessibilityManager
import android.accessibilityservice.AccessibilityServiceInfo
import androidx.core.app.NotificationManagerCompat
import com.chequeo.seguridad.risk.AppSignals
import com.chequeo.seguridad.risk.RiskAssessment
import com.chequeo.seguridad.risk.RiskScorer

/** Reads installed-app state from the system. Everything stays on the device. */
class AppScanner(private val context: Context) {

    private val pm: PackageManager = context.packageManager

    fun scan(now: Long = System.currentTimeMillis()): List<RiskAssessment> {
        val accessibility = enabledAccessibilityPackages()
        val listeners = NotificationManagerCompat.getEnabledListenerPackages(context)
        val admins = activeAdminPackages()
        val defaultSms = runCatching { Telephony.Sms.getDefaultSmsPackage(context) }.getOrNull()

        @Suppress("DEPRECATION")
        val apps = pm.getInstalledApplications(0)
        return RiskScorer.sort(
            apps.asSequence()
                .filter { it.flags and ApplicationInfo.FLAG_SYSTEM == 0 }
                .filter { it.packageName != context.packageName }
                .mapNotNull { info ->
                    runCatching {
                        signalsFor(info, accessibility, listeners, admins, defaultSms)
                    }.getOrNull()
                }
                .map { RiskScorer.assess(it, now) }
                .toList(),
        )
    }

    @Suppress("DEPRECATION")
    private fun signalsFor(
        app: ApplicationInfo,
        accessibility: Set<String>,
        listeners: Set<String>,
        admins: Set<String>,
        defaultSms: String?,
    ): AppSignals {
        val pkg = app.packageName
        val info: PackageInfo = pm.getPackageInfo(pkg, PackageManager.GET_PERMISSIONS or PackageManager.GET_SERVICES)
        val granted = grantedPermissions(info)
        val requested = info.requestedPermissions?.toSet().orEmpty()

        return AppSignals(
            packageName = pkg,
            label = pm.getApplicationLabel(app).toString(),
            installerPackage = installerOf(pkg),
            firstInstallTime = info.firstInstallTime,
            lastUpdateTime = info.lastUpdateTime,
            accessibilityEnabled = pkg in accessibility,
            notificationListenerEnabled = pkg in listeners,
            deviceAdminActive = pkg in admins,
            isDefaultSmsApp = pkg == defaultSms,
            smsPermissionGranted = Manifest.permission.READ_SMS in granted ||
                Manifest.permission.RECEIVE_SMS in granted,
            overlayAllowed = Manifest.permission.SYSTEM_ALERT_WINDOW in requested &&
                appOpAllowed(AppOpsManager.OPSTR_SYSTEM_ALERT_WINDOW, app, Manifest.permission.SYSTEM_ALERT_WINDOW in granted),
            installPackagesAllowed = Manifest.permission.REQUEST_INSTALL_PACKAGES in requested &&
                appOpAllowed(OP_REQUEST_INSTALL_PACKAGES, app, false),
            hasVpnService = info.services.orEmpty().any { it.permission == Manifest.permission.BIND_VPN_SERVICE },
        )
    }

    private fun grantedPermissions(info: PackageInfo): Set<String> {
        val names = info.requestedPermissions ?: return emptySet()
        val flags = info.requestedPermissionsFlags ?: return emptySet()
        return names.indices
            .filter { flags[it] and PackageInfo.REQUESTED_PERMISSION_GRANTED != 0 }
            .map { names[it] }
            .toSet()
    }

    private fun appOpAllowed(op: String, app: ApplicationInfo, fallback: Boolean): Boolean {
        val appOps = context.getSystemService(AppOpsManager::class.java) ?: return fallback
        val mode = runCatching {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                appOps.unsafeCheckOpNoThrow(op, app.uid, app.packageName)
            } else {
                @Suppress("DEPRECATION")
                appOps.checkOpNoThrow(op, app.uid, app.packageName)
            }
        }.getOrNull() ?: return fallback
        return when (mode) {
            AppOpsManager.MODE_ALLOWED -> true
            AppOpsManager.MODE_DEFAULT -> fallback
            else -> false
        }
    }

    private fun installerOf(pkg: String): String? = runCatching {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            pm.getInstallSourceInfo(pkg).installingPackageName
        } else {
            @Suppress("DEPRECATION")
            pm.getInstallerPackageName(pkg)
        }
    }.getOrNull()

    private fun enabledAccessibilityPackages(): Set<String> {
        val fromSettings = Settings.Secure.getString(
            context.contentResolver,
            Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES,
        ).orEmpty()
            .split(':')
            .mapNotNull { ComponentName.unflattenFromString(it)?.packageName }
        val manager = context.getSystemService(AccessibilityManager::class.java)
        val fromManager = runCatching {
            manager?.getEnabledAccessibilityServiceList(AccessibilityServiceInfo.FEEDBACK_ALL_MASK)
                .orEmpty()
                .mapNotNull { it.resolveInfo?.serviceInfo?.packageName }
        }.getOrDefault(emptyList())
        return (fromSettings + fromManager).toSet()
    }

    private fun activeAdminPackages(): Set<String> {
        val dpm = context.getSystemService(DevicePolicyManager::class.java) ?: return emptySet()
        return dpm.activeAdmins.orEmpty().map { it.packageName }.toSet()
    }

    private companion object {
        const val OP_REQUEST_INSTALL_PACKAGES = "android:request_install_packages"
    }
}
