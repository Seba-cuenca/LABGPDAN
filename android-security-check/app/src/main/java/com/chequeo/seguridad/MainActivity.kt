package com.chequeo.seguridad

import android.content.Context
import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.MutableState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.compose.LifecycleResumeEffect
import com.chequeo.seguridad.risk.RiskAssessment
import com.chequeo.seguridad.scan.AppScanner
import com.chequeo.seguridad.ui.AppDetailScreen
import com.chequeo.seguridad.ui.AppListScreen
import com.chequeo.seguridad.ui.SecurityTheme
import com.chequeo.seguridad.ui.WatchRoute
import com.chequeo.seguridad.ui.WhatsAppTipsScreen
import com.chequeo.seguridad.watch.WatchSettings
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class MainActivity : ComponentActivity() {

    private val packageFromNotification = mutableStateOf<String?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        if (savedInstanceState == null) packageFromNotification.value = intent.getStringExtra(EXTRA_PACKAGE)
        setContent {
            SecurityTheme {
                App(packageFromNotification)
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        intent.getStringExtra(EXTRA_PACKAGE)?.let { packageFromNotification.value = it }
    }

    companion object {
        private const val EXTRA_PACKAGE = "paquete"

        fun detailIntent(context: Context, pkg: String) =
            Intent(context, MainActivity::class.java)
                .putExtra(EXTRA_PACKAGE, pkg)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    }
}

private const val SCREEN_LIST = "list"
private const val SCREEN_TIPS = "tips"
private const val SCREEN_WATCH = "watch"

@Composable
private fun App(packageFromNotification: MutableState<String?>) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val scanner = remember { AppScanner(context.applicationContext) }
    val watchSettings = remember { WatchSettings(context) }
    var results by remember { mutableStateOf<List<RiskAssessment>?>(null) }
    var watchEnabled by remember { mutableStateOf(watchSettings.enabled) }
    var screen by rememberSaveable { mutableStateOf(SCREEN_LIST) }
    var selectedPackage by rememberSaveable { mutableStateOf<String?>(null) }

    fun rescan() {
        scope.launch {
            results = withContext(Dispatchers.Default) { scanner.scan() }
        }
    }

    // Rescan on every resume so the list reflects permissions revoked or apps uninstalled in Settings.
    LifecycleResumeEffect(Unit) {
        rescan()
        watchEnabled = watchSettings.enabled
        onPauseOrDispose { }
    }

    LaunchedEffect(packageFromNotification.value) {
        packageFromNotification.value?.let {
            selectedPackage = it
            screen = SCREEN_LIST
            packageFromNotification.value = null
        }
    }

    val selected = selectedPackage?.let { pkg -> results?.firstOrNull { it.signals.packageName == pkg } }

    when {
        screen == SCREEN_TIPS -> {
            BackHandler { screen = SCREEN_LIST }
            WhatsAppTipsScreen(onBack = { screen = SCREEN_LIST })
        }
        screen == SCREEN_WATCH -> {
            BackHandler { screen = SCREEN_LIST }
            WatchRoute(onBack = {
                watchEnabled = watchSettings.enabled
                screen = SCREEN_LIST
            })
        }
        selected != null -> {
            BackHandler { selectedPackage = null }
            AppDetailScreen(assessment = selected, onBack = { selectedPackage = null })
        }
        else -> AppListScreen(
            results = results,
            watchEnabled = watchEnabled,
            onAppClick = { selectedPackage = it.signals.packageName },
            onTipsClick = { screen = SCREEN_TIPS },
            onWatchClick = { screen = SCREEN_WATCH },
            onRefresh = ::rescan,
        )
    }
}
