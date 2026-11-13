package com.chequeo.seguridad.ui

import android.Manifest
import android.content.Intent
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.LifecycleResumeEffect
import com.chequeo.seguridad.SystemIntents
import com.chequeo.seguridad.watch.AlertNotifier
import com.chequeo.seguridad.watch.WatchScheduler
import com.chequeo.seguridad.watch.WatchSettings
import java.text.DateFormat
import java.util.Date
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@Composable
fun WatchRoute(onBack: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val settings = remember { WatchSettings(context) }
    val notifier = remember { AlertNotifier(context) }
    var enabled by remember { mutableStateOf(settings.enabled) }
    var lastCheck by remember { mutableStateOf(settings.lastCheck) }
    var canNotify by remember { mutableStateOf(notifier.canNotify()) }
    var busy by remember { mutableStateOf(false) }

    LifecycleResumeEffect(Unit) {
        canNotify = notifier.canNotify()
        lastCheck = settings.lastCheck
        onPauseOrDispose { }
    }

    fun turnOn() {
        busy = true
        scope.launch {
            withContext(Dispatchers.Default) { WatchScheduler.enable(context) }
            enabled = true
            lastCheck = settings.lastCheck
            busy = false
        }
    }

    val permissionLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        canNotify = granted && notifier.canNotify()
        turnOn()
    }

    WatchScreen(
        enabled = enabled,
        busy = busy,
        lastCheck = lastCheck,
        canNotify = canNotify,
        onToggle = { on ->
            if (!on) {
                WatchScheduler.disable(context)
                enabled = false
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && !notifier.canNotify()) {
                permissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            } else {
                turnOn()
            }
        },
        onCheckNow = { WatchScheduler.checkSoon(context) },
        onOpenNotificationSettings = {
            SystemIntents.launch(
                context,
                Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName),
            )
        },
        onBack = onBack,
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun WatchScreen(
    enabled: Boolean,
    busy: Boolean,
    lastCheck: Long,
    canNotify: Boolean,
    onToggle: (Boolean) -> Unit,
    onCheckNow: () -> Unit,
    onOpenNotificationSettings: () -> Unit,
    onBack: () -> Unit,
) {
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Vigilancia") },
                navigationIcon = {
                    TextButton(onClick = onBack) { Text("‹ Volver", color = Color.White) }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.primary,
                    titleContentColor = MaterialTheme.colorScheme.onPrimary,
                ),
            )
        },
    ) { padding ->
        Column(
            Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Card(Modifier.fillMaxWidth()) {
                Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(
                            if (enabled) "Vigilancia activada" else "Vigilancia desactivada",
                            fontWeight = FontWeight.Bold,
                            style = MaterialTheme.typography.titleMedium,
                        )
                        Text(
                            if (lastCheck > 0) {
                                "Última revisión: " +
                                    DateFormat.getDateTimeInstance(DateFormat.MEDIUM, DateFormat.SHORT).format(Date(lastCheck))
                            } else {
                                "Todavía no se ha hecho ninguna revisión"
                            },
                            style = MaterialTheme.typography.bodySmall,
                        )
                    }
                    Switch(checked = enabled, enabled = !busy, onCheckedChange = onToggle)
                }
            }

            if (enabled && !canNotify) {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color(0xFFFFEBEE)),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(Modifier.padding(16.dp)) {
                        Text("Las notificaciones están desactivadas", fontWeight = FontWeight.Bold)
                        Text("La vigilancia seguirá revisando, pero no podrá avisarle. Actívelas para recibir alertas.")
                        OutlinedButton(onClick = onOpenNotificationSettings, modifier = Modifier.padding(top = 8.dp)) {
                            Text("Activar notificaciones")
                        }
                    }
                }
            }

            if (enabled) {
                OutlinedButton(onClick = onCheckNow, modifier = Modifier.fillMaxWidth()) {
                    Text("Revisar ahora en segundo plano")
                }
            }

            InfoCard(
                "Cómo funciona",
                listOf(
                    "Revisa sus apps más o menos cada ${WatchScheduler.PERIOD_MINUTES} minutos y, si la app sigue abierta en memoria, también justo al instalarse o actualizarse una app.",
                    "Solo le avisa cuando aparece una app nueva de riesgo alto o una app de riesgo alto consigue un permiso peligroso nuevo. No le avisa dos veces de lo mismo.",
                    "Al tocar el aviso puede ver los detalles, quitar permisos o desinstalar. Android siempre le pedirá confirmar: esta app no borra nada por su cuenta.",
                    "Al activarla, las apps de riesgo que ya tenga no generan aviso; revíselas en la lista principal.",
                ),
            )
            InfoCard(
                "Límites importantes",
                listOf(
                    "No garantiza detectar todo el malware. Solo mira permisos y origen de instalación; una app dañina puede no pedir nada sospechoso.",
                    "Android puede retrasar las revisiones para ahorrar batería, sobre todo si el teléfono está en reposo o en modo ahorro.",
                    "No puede impedir que alguien pida códigos de WhatsApp con su número ni bloquear bots en Internet.",
                ),
            )
            InfoCard(
                "Privacidad",
                listOf(
                    "Todo se hace dentro de su teléfono. La app no tiene permiso de Internet, no envía datos ni estadísticas a nadie.",
                    "Solo guarda en el teléfono si la vigilancia está activada, la hora de la última revisión y qué apps ya le avisó.",
                ),
            )
        }
    }
}

@Composable
private fun InfoCard(title: String, lines: List<String>) {
    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text(title, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
            lines.forEach { Text("• $it") }
        }
    }
}
