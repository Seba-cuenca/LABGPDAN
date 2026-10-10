package com.chequeo.seguridad.risk

const val OFFICIAL_GROK_PACKAGE = "ai.x.grok"
const val PLAY_STORE_INSTALLER = "com.android.vending"
const val RECENT_WINDOW_MS = 7L * 24 * 60 * 60 * 1000

/** Stores other than Play that ship preinstalled on common phones; less suspicious than a raw APK. */
val KNOWN_STORE_INSTALLERS = setOf(
    "com.sec.android.app.samsungapps",
    "com.huawei.appmarket",
    "com.xiaomi.market",
    "com.xiaomi.mipicks",
    "com.heytap.market",
    "com.oppo.market",
    "com.bbk.appstore",
    "com.amazon.venezia",
)

/** Raw facts collected from the device for one app. Kept free of Android types so it is unit-testable. */
data class AppSignals(
    val packageName: String,
    val label: String,
    val installerPackage: String?,
    val firstInstallTime: Long,
    val lastUpdateTime: Long,
    val accessibilityEnabled: Boolean = false,
    val notificationListenerEnabled: Boolean = false,
    val deviceAdminActive: Boolean = false,
    val isDefaultSmsApp: Boolean = false,
    val smsPermissionGranted: Boolean = false,
    val overlayAllowed: Boolean = false,
    val installPackagesAllowed: Boolean = false,
    val hasVpnService: Boolean = false,
)

enum class RiskFlag(val weight: Int, val title: String, val explanation: String) {
    GROK_IMPOSTOR(
        60,
        "Se hace pasar por Grok",
        "Su nombre contiene «Grok», pero no es la app oficial de xAI (ai.x.grok). " +
            "Las apps falsas de Grok se usan para robar cuentas. Lo más seguro es desinstalarla.",
    ),
    ACCESSIBILITY(
        40,
        "Servicio de accesibilidad activado",
        "Puede leer todo lo que aparece en pantalla (incluidos los códigos de WhatsApp) y pulsar botones por usted.",
    ),
    DEVICE_ADMIN(
        30,
        "Administrador del dispositivo",
        "Tiene control especial del teléfono y puede impedir que la desinstale. Quítele este permiso antes de desinstalarla.",
    ),
    DEFAULT_SMS(
        30,
        "Es la app de SMS predeterminada",
        "Recibe todos sus mensajes SMS, incluidos los códigos de verificación.",
    ),
    NOTIFICATION_LISTENER(
        25,
        "Lee sus notificaciones",
        "Puede ver el contenido de todas las notificaciones, incluidos los códigos que llegan por SMS o WhatsApp.",
    ),
    SMS_PERMISSION(
        25,
        "Puede leer o recibir SMS",
        "Tiene permiso para leer sus mensajes SMS, donde llegan los códigos de verificación.",
    ),
    SIDELOADED(
        20,
        "No se instaló desde Play Store",
        "Se instaló desde un archivo APK u otro origen desconocido. Google no la ha revisado.",
    ),
    OVERLAY(
        15,
        "Puede mostrarse sobre otras apps",
        "Puede dibujar ventanas encima de otras apps, por ejemplo pantallas falsas para pedirle datos.",
    ),
    VPN(
        15,
        "Incluye un servicio VPN",
        "Podría desviar o vigilar su tráfico de Internet si la activa como VPN.",
    ),
    INSTALL_PACKAGES(
        10,
        "Puede instalar otras apps",
        "Tiene permiso para instalar más aplicaciones en el teléfono.",
    ),
    RECENT(
        10,
        "Instalada o actualizada en los últimos 7 días",
        "Es reciente. Si los problemas empezaron hace poco, revísela con atención.",
    ),
    GROK_NAME(
        5,
        "Relacionada con Grok",
        "Es la app oficial de Grok (ai.x.grok). Compruebe aun así que la descargó de Play Store.",
    ),
    OTHER_STORE(
        5,
        "Instalada desde otra tienda",
        "No viene de Play Store, sino de otra tienda de aplicaciones del fabricante.",
    ),
}

enum class RiskLevel(val label: String) {
    HIGH("Riesgo alto"),
    MEDIUM("Riesgo medio"),
    LOW("Riesgo bajo"),
    NONE("Sin avisos"),
}

data class RiskAssessment(
    val signals: AppSignals,
    val flags: List<RiskFlag>,
    val score: Int,
    val level: RiskLevel,
) {
    val mentionsGrok: Boolean get() = RiskScorer.mentionsGrok(signals)
}

object RiskScorer {
    const val HIGH_THRESHOLD = 50
    const val MEDIUM_THRESHOLD = 20

    /**
     * Extra points when an app both comes from outside Play and holds a capability that can
     * capture verification codes; this is the typical account-takeover malware profile.
     */
    const val SIDELOADED_CODE_ACCESS_BONUS = 20

    fun mentionsGrok(signals: AppSignals): Boolean =
        signals.label.contains("grok", ignoreCase = true) ||
            signals.packageName.contains("grok", ignoreCase = true)

    fun isSideloaded(installer: String?): Boolean =
        installer != PLAY_STORE_INSTALLER && installer !in KNOWN_STORE_INSTALLERS

    fun flagsFor(signals: AppSignals, now: Long): List<RiskFlag> {
        val flags = mutableListOf<RiskFlag>()
        if (mentionsGrok(signals)) {
            flags += if (signals.packageName == OFFICIAL_GROK_PACKAGE) RiskFlag.GROK_NAME else RiskFlag.GROK_IMPOSTOR
        }
        if (signals.accessibilityEnabled) flags += RiskFlag.ACCESSIBILITY
        if (signals.deviceAdminActive) flags += RiskFlag.DEVICE_ADMIN
        if (signals.isDefaultSmsApp) flags += RiskFlag.DEFAULT_SMS
        if (signals.notificationListenerEnabled) flags += RiskFlag.NOTIFICATION_LISTENER
        if (signals.smsPermissionGranted) flags += RiskFlag.SMS_PERMISSION
        when {
            signals.installerPackage == PLAY_STORE_INSTALLER -> Unit
            signals.installerPackage in KNOWN_STORE_INSTALLERS -> flags += RiskFlag.OTHER_STORE
            else -> flags += RiskFlag.SIDELOADED
        }
        if (signals.overlayAllowed) flags += RiskFlag.OVERLAY
        if (signals.hasVpnService) flags += RiskFlag.VPN
        if (signals.installPackagesAllowed) flags += RiskFlag.INSTALL_PACKAGES
        val lastChange = maxOf(signals.firstInstallTime, signals.lastUpdateTime)
        if (now - lastChange in 0..RECENT_WINDOW_MS) flags += RiskFlag.RECENT
        return flags.sortedByDescending { it.weight }
    }

    fun assess(signals: AppSignals, now: Long): RiskAssessment {
        val flags = flagsFor(signals, now)
        var score = flags.sumOf { it.weight }
        val canCaptureCodes = flags.any {
            it == RiskFlag.ACCESSIBILITY || it == RiskFlag.NOTIFICATION_LISTENER ||
                it == RiskFlag.SMS_PERMISSION || it == RiskFlag.DEFAULT_SMS
        }
        if (RiskFlag.SIDELOADED in flags && canCaptureCodes) score += SIDELOADED_CODE_ACCESS_BONUS
        score = score.coerceAtMost(100)
        return RiskAssessment(signals, flags, score, levelFor(score))
    }

    fun levelFor(score: Int): RiskLevel = when {
        score >= HIGH_THRESHOLD -> RiskLevel.HIGH
        score >= MEDIUM_THRESHOLD -> RiskLevel.MEDIUM
        score > 0 -> RiskLevel.LOW
        else -> RiskLevel.NONE
    }

    /** Highest score first; Grok-related apps break ties so they surface near the top. */
    fun sort(assessments: List<RiskAssessment>): List<RiskAssessment> =
        assessments.sortedWith(
            compareByDescending<RiskAssessment> { it.score }
                .thenByDescending { it.mentionsGrok }
                .thenBy { it.signals.label.lowercase() },
        )
}
