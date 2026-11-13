package com.chequeo.seguridad.risk

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class RiskScorerTest {

    private val now = 1_000_000_000_000L
    private val longAgo = now - 90L * 24 * 60 * 60 * 1000

    private fun app(
        pkg: String = "com.example.app",
        label: String = "Ejemplo",
        installer: String? = PLAY_STORE_INSTALLER,
        installed: Long = longAgo,
        updated: Long = longAgo,
    ) = AppSignals(pkg, label, installer, installed, updated)

    @Test
    fun cleanPlayStoreAppHasNoFlags() {
        val result = RiskScorer.assess(app(), now)
        assertTrue(result.flags.isEmpty())
        assertEquals(0, result.score)
        assertEquals(RiskLevel.NONE, result.level)
    }

    @Test
    fun nullInstallerIsSideloaded() {
        val result = RiskScorer.assess(app(installer = null), now)
        assertEquals(listOf(RiskFlag.SIDELOADED), result.flags)
        assertEquals(RiskFlag.SIDELOADED.weight, result.score)
    }

    @Test
    fun packageInstallerIsSideloaded() {
        val result = RiskScorer.assess(app(installer = "com.google.android.packageinstaller"), now)
        assertTrue(RiskFlag.SIDELOADED in result.flags)
    }

    @Test
    fun knownStoreIsMildFlagNotSideloaded() {
        val result = RiskScorer.assess(app(installer = "com.sec.android.app.samsungapps"), now)
        assertEquals(listOf(RiskFlag.OTHER_STORE), result.flags)
        assertEquals(RiskLevel.LOW, result.level)
    }

    @Test
    fun recentInstallIsFlagged() {
        val result = RiskScorer.assess(app(installed = now - 2L * 24 * 60 * 60 * 1000), now)
        assertEquals(listOf(RiskFlag.RECENT), result.flags)
    }

    @Test
    fun recentUpdateIsFlagged() {
        val result = RiskScorer.assess(app(updated = now - 60_000), now)
        assertTrue(RiskFlag.RECENT in result.flags)
    }

    @Test
    fun eightDaysAgoIsNotRecent() {
        val eightDays = now - 8L * 24 * 60 * 60 * 1000
        val result = RiskScorer.assess(app(installed = eightDays, updated = eightDays), now)
        assertFalse(RiskFlag.RECENT in result.flags)
    }

    @Test
    fun officialGrokFromPlayIsOnlyInformational() {
        val result = RiskScorer.assess(app(pkg = OFFICIAL_GROK_PACKAGE, label = "Grok"), now)
        assertEquals(listOf(RiskFlag.GROK_NAME), result.flags)
        assertEquals(RiskLevel.LOW, result.level)
        assertTrue(result.mentionsGrok)
    }

    @Test
    fun grokLabelWithWrongPackageIsImpostor() {
        val result = RiskScorer.assess(app(pkg = "com.fake.aibot", label = "Grok Bot"), now)
        assertTrue(RiskFlag.GROK_IMPOSTOR in result.flags)
        assertFalse(RiskFlag.GROK_NAME in result.flags)
        assertEquals(RiskLevel.HIGH, result.level)
    }

    @Test
    fun grokInPackageNameIsCaseInsensitive() {
        val result = RiskScorer.assess(app(pkg = "com.GROKbot.chat", label = "AI Chat"), now)
        assertTrue(RiskFlag.GROK_IMPOSTOR in result.flags)
    }

    @Test
    fun sideloadedAccessibilityGetsBonusAndIsHigh() {
        val signals = app(installer = null).copy(accessibilityEnabled = true)
        val result = RiskScorer.assess(signals, now)
        val expected = RiskFlag.ACCESSIBILITY.weight + RiskFlag.SIDELOADED.weight +
            RiskScorer.SIDELOADED_CODE_ACCESS_BONUS
        assertEquals(expected, result.score)
        assertEquals(RiskLevel.HIGH, result.level)
    }

    @Test
    fun playStoreAccessibilityHasNoBonus() {
        val signals = app().copy(accessibilityEnabled = true)
        val result = RiskScorer.assess(signals, now)
        assertEquals(RiskFlag.ACCESSIBILITY.weight, result.score)
        assertEquals(RiskLevel.MEDIUM, result.level)
    }

    @Test
    fun overlayAloneDoesNotTriggerBonus() {
        val signals = app(installer = null).copy(overlayAllowed = true)
        val result = RiskScorer.assess(signals, now)
        assertEquals(RiskFlag.SIDELOADED.weight + RiskFlag.OVERLAY.weight, result.score)
    }

    @Test
    fun scoreIsCappedAt100() {
        val signals = app(pkg = "com.evil.grok", label = "Grok", installer = null, installed = now).copy(
            accessibilityEnabled = true,
            notificationListenerEnabled = true,
            deviceAdminActive = true,
            isDefaultSmsApp = true,
            smsPermissionGranted = true,
            overlayAllowed = true,
            installPackagesAllowed = true,
            hasVpnService = true,
        )
        val result = RiskScorer.assess(signals, now)
        assertEquals(100, result.score)
        assertEquals(RiskFlag.entries.size - 2, result.flags.size)
    }

    @Test
    fun flagsAreOrderedByWeight() {
        val signals = app(installer = null, installed = now).copy(
            overlayAllowed = true,
            accessibilityEnabled = true,
            installPackagesAllowed = true,
        )
        val weights = RiskScorer.flagsFor(signals, now).map { it.weight }
        assertEquals(weights.sortedDescending(), weights)
    }

    @Test
    fun levelThresholds() {
        assertEquals(RiskLevel.NONE, RiskScorer.levelFor(0))
        assertEquals(RiskLevel.LOW, RiskScorer.levelFor(1))
        assertEquals(RiskLevel.LOW, RiskScorer.levelFor(RiskScorer.MEDIUM_THRESHOLD - 1))
        assertEquals(RiskLevel.MEDIUM, RiskScorer.levelFor(RiskScorer.MEDIUM_THRESHOLD))
        assertEquals(RiskLevel.MEDIUM, RiskScorer.levelFor(RiskScorer.HIGH_THRESHOLD - 1))
        assertEquals(RiskLevel.HIGH, RiskScorer.levelFor(RiskScorer.HIGH_THRESHOLD))
    }

    @Test
    fun sortPutsHighestScoreFirstAndGrokBreaksTies() {
        val plain = RiskScorer.assess(app(pkg = "a.plain", label = "Alfa", installer = null), now)
        val accessibility = RiskScorer.assess(app(pkg = "b.acc", label = "Beta").copy(accessibilityEnabled = true), now)
        val clean = RiskScorer.assess(app(pkg = "c.clean", label = "Clean"), now)
        val tieA = RiskScorer.assess(app(pkg = "d.tie", label = "Delta", installer = null), now)
        val sorted = RiskScorer.sort(listOf(clean, tieA, plain, accessibility))
        assertEquals(listOf("b.acc", "a.plain", "d.tie", "c.clean"), sorted.map { it.signals.packageName })

        val official = RiskScorer.assess(app(pkg = OFFICIAL_GROK_PACKAGE, label = "Zzz Grok"), now)
        val otherStore = RiskScorer.assess(app(pkg = "e.store", label = "Aaa", installer = "com.huawei.appmarket"), now)
        assertEquals(official.score, otherStore.score)
        assertEquals(OFFICIAL_GROK_PACKAGE, RiskScorer.sort(listOf(otherStore, official)).first().signals.packageName)
    }
}
