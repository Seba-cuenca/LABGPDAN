package com.chequeo.seguridad.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.chequeo.seguridad.SystemIntents
import com.chequeo.seguridad.risk.KNOWN_STORE_INSTALLERS
import com.chequeo.seguridad.risk.PLAY_STORE_INSTALLER
import com.chequeo.seguridad.risk.RiskAssessment
import com.chequeo.seguridad.risk.RiskFlag
import java.text.DateFormat
import java.util.Date

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AppDetailScreen(assessment: RiskAssessment, onBack: () -> Unit) {
    val context = LocalContext.current
    val s = assessment.signals
    val dateFormat = DateFormat.getDateInstance(DateFormat.MEDIUM)

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Detalle de la app") },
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
            Row(verticalAlignment = Alignment.CenterVertically) {
                AppIcon(s.packageName, 56.dp)
                Spacer(Modifier.width(12.dp))
                Column(Modifier.weight(1f)) {
                    Text(s.label, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                    Text(s.packageName, color = Color.Gray, style = MaterialTheme.typography.bodySmall)
                }
            }
            LevelChip(assessment.level, assessment.score)

            Text("Instalada desde: ${installerLabel(s.installerPackage)}")
            Text("Instalada el ${dateFormat.format(Date(s.firstInstallTime))} · actualizada el ${dateFormat.format(Date(s.lastUpdateTime))}")

            if (assessment.flags.isEmpty()) {
                Text("No hemos encontrado nada preocupante en esta app.")
            } else {
                Text("Por qué aparece:", fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
                assessment.flags.forEach { flag ->
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color(0xFFFFF8E1)),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Column(Modifier.padding(12.dp)) {
                            Text(flag.title, fontWeight = FontWeight.Bold)
                            Text(flag.explanation)
                        }
                    }
                }
            }

            Text("Qué puede hacer:", fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)

            Button(
                onClick = { SystemIntents.launch(context, SystemIntents.appInfo(s.packageName)) },
                modifier = Modifier.fillMaxWidth(),
            ) { Text("Abrir ajustes de la app (quitar permisos)") }

            if (RiskFlag.DEVICE_ADMIN in assessment.flags) {
                Text(
                    "Primero quítele el permiso de administrador; si no, el teléfono no dejará desinstalarla. " +
                        "Búsquelo en Ajustes › Seguridad › Apps de administración del dispositivo.",
                    style = MaterialTheme.typography.bodySmall,
                )
                OutlinedButton(
                    onClick = { SystemIntents.launch(context, SystemIntents.securitySettings()) },
                    modifier = Modifier.fillMaxWidth(),
                ) { Text("Abrir ajustes de seguridad") }
            }
            if (RiskFlag.ACCESSIBILITY in assessment.flags) {
                OutlinedButton(
                    onClick = { SystemIntents.launch(context, SystemIntents.accessibilitySettings()) },
                    modifier = Modifier.fillMaxWidth(),
                ) { Text("Desactivar en Accesibilidad") }
            }
            if (RiskFlag.NOTIFICATION_LISTENER in assessment.flags) {
                OutlinedButton(
                    onClick = { SystemIntents.launch(context, SystemIntents.notificationListenerSettings()) },
                    modifier = Modifier.fillMaxWidth(),
                ) { Text("Quitar acceso a notificaciones") }
            }

            Button(
                onClick = { SystemIntents.launch(context, SystemIntents.uninstall(s.packageName)) },
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFC62828)),
                modifier = Modifier.fillMaxWidth(),
            ) { Text("Desinstalar esta app") }

            Text(
                "Al pulsar «Desinstalar», Android le mostrará su propia ventana para confirmar. " +
                    "Nada se borra sin que usted lo acepte. Si no reconoce la app o no la necesita, lo más seguro es desinstalarla.",
                style = MaterialTheme.typography.bodySmall,
                color = Color.Gray,
            )
        }
    }
}

private fun installerLabel(installer: String?): String = when {
    installer == PLAY_STORE_INSTALLER -> "Google Play Store"
    installer in KNOWN_STORE_INSTALLERS -> "otra tienda ($installer)"
    installer == null -> "archivo APK u origen desconocido"
    else -> "archivo APK u otra app ($installer)"
}
