package com.chequeo.seguridad.ui

import com.chequeo.seguridad.risk.AppSignals
import com.chequeo.seguridad.risk.OFFICIAL_GROK_PACKAGE
import com.chequeo.seguridad.risk.PLAY_STORE_INSTALLER
import com.chequeo.seguridad.risk.RiskScorer
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import org.robolectric.RobolectricTestRunner

/** Renders the main screen with sample data. Run `./gradlew recordRoborazziDebug` to write the PNG. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "es-rES-w411dp-h1400dp-xxhdpi")
class MainScreenScreenshotTest {

    @Test
    fun mainScreen() {
        val now = System.currentTimeMillis()
        val day = 24L * 60 * 60 * 1000
        val samples = listOf(
            AppSignals("com.grokbot.assistant", "Grok Bot", null, now - day, now - day,
                accessibilityEnabled = true, notificationListenerEnabled = true, overlayAllowed = true),
            AppSignals("com.cleaner.fast", "Limpiador Rápido", null, now - 40 * day, now - 40 * day,
                deviceAdminActive = true, installPackagesAllowed = true),
            AppSignals("com.sms.plus", "SMS Plus", PLAY_STORE_INSTALLER, now - 100 * day, now - 100 * day,
                isDefaultSmsApp = true, smsPermissionGranted = true),
            AppSignals(OFFICIAL_GROK_PACKAGE, "Grok", PLAY_STORE_INSTALLER, now - 90 * day, now - 90 * day),
            AppSignals("com.vpn.free", "VPN Gratis", PLAY_STORE_INSTALLER, now - 3 * day, now - 3 * day,
                hasVpnService = true),
        )
        val results = RiskScorer.sort(samples.map { RiskScorer.assess(it, now) })

        captureRoboImage("build/screenshots/main-screen.png") {
            SecurityTheme {
                AppListScreen(
                    results = results,
                    onAppClick = {},
                    onTipsClick = {},
                    onRefresh = {},
                    watchEnabled = true,
                )
            }
        }
    }

    @Test
    fun watchScreen() {
        captureRoboImage("build/screenshots/watch-screen.png") {
            SecurityTheme {
                WatchScreen(
                    enabled = true,
                    busy = false,
                    lastCheck = 1_791_633_000_000L,
                    canNotify = true,
                    onToggle = {},
                    onCheckNow = {},
                    onOpenNotificationSettings = {},
                    onBack = {},
                )
            }
        }
    }
}
