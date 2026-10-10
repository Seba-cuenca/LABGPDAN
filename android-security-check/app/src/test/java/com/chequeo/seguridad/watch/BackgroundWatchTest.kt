package com.chequeo.seguridad.watch

import android.Manifest
import android.app.Application
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageInfo
import android.net.Uri
import androidx.test.core.app.ApplicationProvider
import androidx.work.ListenableWorker
import androidx.work.WorkManager
import androidx.work.testing.TestListenableWorkerBuilder
import androidx.work.testing.WorkManagerTestInitHelper
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class BackgroundWatchTest {

    private val context: Context = ApplicationProvider.getApplicationContext()
    private val notifications get() = shadowOf(context.getSystemService(NotificationManager::class.java))
    private val settings = WatchSettings(context)

    @Before
    fun setUp() {
        WorkManagerTestInitHelper.initializeTestWorkManager(context)
        shadowOf(context as Application).grantPermissions(Manifest.permission.POST_NOTIFICATIONS)
    }

    private fun installSideloadedFakeGrok() {
        val pkg = "com.grokbot.assistant"
        val info = PackageInfo().apply {
            packageName = pkg
            applicationInfo = ApplicationInfo().apply {
                packageName = pkg
                nonLocalizedLabel = "Grok Bot"
            }
        }
        shadowOf(context.packageManager).installPackage(info)
    }

    private fun runWorker(): ListenableWorker.Result = runBlocking {
        TestListenableWorkerBuilder<ScanWorker>(context).build().doWork()
    }

    @Test
    fun workerDoesNothingWhenWatchIsOff() {
        installSideloadedFakeGrok()
        settings.enabled = false
        assertEquals(ListenableWorker.Result.success(), runWorker())
        assertEquals(0, notifications.allNotifications.size)
        assertEquals(0L, settings.lastCheck)
    }

    @Test
    fun workerNotifiesNewHighRiskAppOnce() {
        settings.enabled = true
        settings.knownHighRisk = emptyMap()
        installSideloadedFakeGrok()

        assertEquals(ListenableWorker.Result.success(), runWorker())
        val posted = notifications.allNotifications
        assertEquals(1, posted.size)
        val extras = posted.single().extras
        assertEquals("Riesgo alto: Grok Bot", extras.getString("android.title"))
        assertEquals(3, posted.single().actions.size)
        assertTrue(settings.lastCheck > 0)
        assertTrue("com.grokbot.assistant" in settings.knownHighRisk)

        context.getSystemService(NotificationManager::class.java).cancelAll()
        runWorker()
        assertEquals(0, notifications.allNotifications.size)
    }

    @Test
    fun noNotificationWithoutPermission() {
        shadowOf(context as Application).denyPermissions(Manifest.permission.POST_NOTIFICATIONS)
        settings.enabled = true
        installSideloadedFakeGrok()
        runWorker()
        assertEquals(0, notifications.allNotifications.size)
        assertTrue("com.grokbot.assistant" in settings.knownHighRisk)
    }

    @Test
    fun packageBroadcastSchedulesCheckOnlyWhenEnabled() {
        val intent = Intent(Intent.ACTION_PACKAGE_ADDED, Uri.parse("package:com.otra.app"))
        val work = WorkManager.getInstance(context)

        settings.enabled = false
        PackageChangeReceiver().onReceive(context, intent)
        assertTrue(work.getWorkInfosForUniqueWork(WatchScheduler.ONE_SHOT_WORK).get().isEmpty())

        settings.enabled = true
        PackageChangeReceiver().onReceive(context, intent)
        assertEquals(1, work.getWorkInfosForUniqueWork(WatchScheduler.ONE_SHOT_WORK).get().size)
    }

    @Test
    fun ownPackageBroadcastIsIgnored() {
        settings.enabled = true
        val intent = Intent(Intent.ACTION_PACKAGE_REPLACED, Uri.parse("package:${context.packageName}"))
        PackageChangeReceiver().onReceive(context, intent)
        assertTrue(WorkManager.getInstance(context).getWorkInfosForUniqueWork(WatchScheduler.ONE_SHOT_WORK).get().isEmpty())
    }

    @Test
    fun enableBaselinesExistingAppsAndSchedulesPeriodicWork() {
        installSideloadedFakeGrok()
        WatchScheduler.enable(context)
        assertTrue(settings.enabled)
        assertTrue("com.grokbot.assistant" in settings.knownHighRisk)
        assertEquals(1, WorkManager.getInstance(context).getWorkInfosForUniqueWork(WatchScheduler.PERIODIC_WORK).get().size)

        runWorker()
        assertEquals(0, notifications.allNotifications.size)

        WatchScheduler.disable(context)
        assertTrue(!settings.enabled)
        val periodic = WorkManager.getInstance(context).getWorkInfosForUniqueWork(WatchScheduler.PERIODIC_WORK).get()
        assertTrue(periodic.all { it.state.isFinished })
    }
}
