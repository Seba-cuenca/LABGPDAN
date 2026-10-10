package com.chequeo.seguridad

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.Composable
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
import com.chequeo.seguridad.ui.WhatsAppTipsScreen
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            SecurityTheme {
                App()
            }
        }
    }
}

private const val SCREEN_LIST = "list"
private const val SCREEN_TIPS = "tips"

@Composable
private fun App() {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val scanner = remember { AppScanner(context.applicationContext) }
    var results by remember { mutableStateOf<List<RiskAssessment>?>(null) }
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
        onPauseOrDispose { }
    }

    val selected = selectedPackage?.let { pkg -> results?.firstOrNull { it.signals.packageName == pkg } }

    when {
        screen == SCREEN_TIPS -> {
            BackHandler { screen = SCREEN_LIST }
            WhatsAppTipsScreen(onBack = { screen = SCREEN_LIST })
        }
        selected != null -> {
            BackHandler { selectedPackage = null }
            AppDetailScreen(assessment = selected, onBack = { selectedPackage = null })
        }
        else -> AppListScreen(
            results = results,
            onAppClick = { selectedPackage = it.signals.packageName },
            onTipsClick = { screen = SCREEN_TIPS },
            onRefresh = ::rescan,
        )
    }
}
