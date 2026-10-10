package com.chequeo.seguridad.watch

import com.chequeo.seguridad.risk.AppSignals
import com.chequeo.seguridad.risk.PLAY_STORE_INSTALLER
import com.chequeo.seguridad.risk.RiskFlag
import com.chequeo.seguridad.risk.RiskScorer
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class AlertPolicyTest {

    private val now = 1_000_000_000_000L
    private val old = now - 90L * 24 * 60 * 60 * 1000

    private fun assess(signals: AppSignals) = RiskScorer.assess(signals, now)

    private val impostor = AppSignals("com.fake.grok", "Grok Bot", null, old, old, accessibilityEnabled = true)
    private val mediumApp = AppSignals("com.medium", "Medio", PLAY_STORE_INSTALLER, old, old, accessibilityEnabled = true)
    private val cleanApp = AppSignals("com.clean", "Limpia", PLAY_STORE_INSTALLER, old, old)

    @Test
    fun newHighRiskAppIsAlerted() {
        val outcome = AlertPolicy.evaluate(emptyMap(), listOf(assess(impostor), assess(mediumApp), assess(cleanApp)))
        assertEquals(listOf("com.fake.grok"), outcome.newAlerts.map { it.signals.packageName })
        assertEquals(setOf("com.fake.grok"), outcome.known.keys)
    }

    @Test
    fun mediumAndLowAreNeverAlerted() {
        val outcome = AlertPolicy.evaluate(emptyMap(), listOf(assess(mediumApp), assess(cleanApp)))
        assertTrue(outcome.newAlerts.isEmpty())
        assertTrue(outcome.known.isEmpty())
    }

    @Test
    fun sameAppSameFlagsIsNotAlertedTwice() {
        val first = AlertPolicy.evaluate(emptyMap(), listOf(assess(impostor)))
        val second = AlertPolicy.evaluate(first.known, listOf(assess(impostor)))
        assertTrue(second.newAlerts.isEmpty())
    }

    @Test
    fun newDangerousPermissionOnKnownAppAlertsAgain() {
        val first = AlertPolicy.evaluate(emptyMap(), listOf(assess(impostor)))
        val escalated = impostor.copy(deviceAdminActive = true)
        val second = AlertPolicy.evaluate(first.known, listOf(assess(escalated)))
        assertEquals(1, second.newAlerts.size)
        assertTrue(RiskFlag.DEVICE_ADMIN.name in second.known.getValue("com.fake.grok"))
    }

    @Test
    fun losingAPermissionDoesNotAlert() {
        val first = AlertPolicy.evaluate(emptyMap(), listOf(assess(impostor.copy(overlayAllowed = true))))
        val second = AlertPolicy.evaluate(first.known, listOf(assess(impostor)))
        assertTrue(second.newAlerts.isEmpty())
    }

    @Test
    fun appUpdateThatOnlyAddsRecentFlagDoesNotAlert() {
        val first = AlertPolicy.evaluate(emptyMap(), listOf(assess(impostor)))
        val updated = impostor.copy(lastUpdateTime = now - 1000)
        assertTrue(RiskFlag.RECENT in assess(updated).flags)
        assertTrue(AlertPolicy.evaluate(first.known, listOf(assess(updated))).newAlerts.isEmpty())
    }

    @Test
    fun appBecomingHighRiskLaterIsAlerted() {
        val first = AlertPolicy.evaluate(emptyMap(), listOf(assess(mediumApp)))
        val escalated = mediumApp.copy(notificationListenerEnabled = true)
        val second = AlertPolicy.evaluate(first.known, listOf(assess(escalated)))
        assertEquals(listOf("com.medium"), second.newAlerts.map { it.signals.packageName })
    }

    @Test
    fun uninstalledThenReinstalledAlertsAgain() {
        val first = AlertPolicy.evaluate(emptyMap(), listOf(assess(impostor)))
        val gone = AlertPolicy.evaluate(first.known, emptyList())
        assertTrue(gone.known.isEmpty())
        val back = AlertPolicy.evaluate(gone.known, listOf(assess(impostor)))
        assertEquals(1, back.newAlerts.size)
    }

    @Test
    fun encodeDecodeRoundTrip() {
        val known = mapOf(
            "com.a" to setOf("ACCESSIBILITY", "SIDELOADED"),
            "com.b.c" to emptySet(),
        )
        assertEquals(known, AlertPolicy.decode(AlertPolicy.encode(known)))
    }

    @Test
    fun decodeIgnoresMalformedEntries() {
        assertEquals(mapOf("ok" to setOf("A")), AlertPolicy.decode(setOf("ok|A", "|B", "sin-separador")))
    }
}
