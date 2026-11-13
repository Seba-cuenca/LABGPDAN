package com.chequeo.seguridad.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.chequeo.seguridad.risk.RiskAssessment
import com.chequeo.seguridad.risk.RiskFlag
import com.chequeo.seguridad.risk.RiskLevel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AppListScreen(
    results: List<RiskAssessment>?,
    onAppClick: (RiskAssessment) -> Unit,
    onTipsClick: () -> Unit,
    onRefresh: () -> Unit,
    watchEnabled: Boolean = false,
    onWatchClick: () -> Unit = {},
) {
    var showAll by rememberSaveable { mutableStateOf(false) }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Chequeo de Seguridad", fontWeight = FontWeight.Bold) },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.primary,
                    titleContentColor = MaterialTheme.colorScheme.onPrimary,
                ),
            )
        },
    ) { padding ->
        if (results == null) {
            Box(Modifier.fillMaxSize().padding(padding), contentAlignment = Alignment.Center) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    CircularProgressIndicator()
                    Spacer(Modifier.padding(8.dp))
                    Text("Revisando sus aplicaciones…")
                }
            }
            return@Scaffold
        }

        val visible = if (showAll) results else results.filter { it.level != RiskLevel.NONE }
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(padding),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            item { SummaryCard(results) }
            item { WatchStatusCard(watchEnabled, onWatchClick) }
            item { ScopeCard() }
            val impostors = results.filter { RiskFlag.GROK_IMPOSTOR in it.flags }
            if (impostors.isNotEmpty()) {
                item { GrokWarning(impostors, onAppClick) }
            }
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(onClick = onTipsClick, modifier = Modifier.weight(1f)) {
                        Text("Consejos WhatsApp")
                    }
                    OutlinedButton(onClick = onRefresh, modifier = Modifier.weight(1f)) {
                        Text("Volver a revisar")
                    }
                }
            }
            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Mostrar también apps sin avisos", modifier = Modifier.weight(1f))
                    Switch(checked = showAll, onCheckedChange = { showAll = it })
                }
            }
            if (visible.isEmpty()) {
                item {
                    Text(
                        "No se encontraron apps con avisos. ¡Buena señal!",
                        style = MaterialTheme.typography.bodyLarge,
                    )
                }
            }
            items(visible, key = { it.signals.packageName }) { AppRow(it, onAppClick) }
            item { PrivacyCard() }
        }
    }
}

@Composable
private fun WatchStatusCard(enabled: Boolean, onClick: () -> Unit) {
    Card(
        onClick = onClick,
        colors = CardDefaults.cardColors(
            containerColor = if (enabled) Color(0xFFE8F5E9) else MaterialTheme.colorScheme.surface,
        ),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(
                    if (enabled) "Vigilancia activada" else "Vigilancia desactivada",
                    fontWeight = FontWeight.Bold,
                    style = MaterialTheme.typography.titleMedium,
                )
                Text(
                    if (enabled) {
                        "Le avisaremos si aparece una app de riesgo alto."
                    } else {
                        "Actívela para recibir avisos de apps nuevas de riesgo alto."
                    },
                    style = MaterialTheme.typography.bodySmall,
                )
            }
            Text("›", style = MaterialTheme.typography.headlineMedium)
        }
    }
}

@Composable
private fun ScopeCard() {
    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text("Qué hace esta app", fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
            Text("✓ Busca en su teléfono apps sospechosas y permisos peligrosos.")
            Text("✓ Le lleva a los Ajustes de Android para que usted quite esos permisos.")
            Text("✓ Le ayuda a desinstalar una app; Android siempre le pedirá confirmar.")
            Text("✓ Si activa la vigilancia, le avisa cuando aparece una app o un permiso de riesgo alto.")
            Spacer(Modifier.padding(2.dp))
            Text("Qué NO puede hacer", fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
            Text("✗ No puede detener ni bloquear los códigos de WhatsApp que le llegan: los pide otra persona desde su propio teléfono.")
            Text("✗ No puede atacar, rastrear ni apagar bots o estafadores en Internet.")
            Text("✗ No borra nada por su cuenta y no es un antivirus.")
            Text(
                "Lo que sí le protege de verdad: no compartir nunca los códigos y activar la verificación en dos pasos (vea «Consejos WhatsApp»).",
                fontWeight = FontWeight.SemiBold,
                modifier = Modifier.padding(top = 4.dp),
            )
        }
    }
}

@Composable
private fun PrivacyCard() {
    Card(modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text("Su privacidad", fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
            Text(
                "Esta app funciona sin Internet: ni siquiera tiene permiso para conectarse. " +
                    "Solo mira qué apps tiene instaladas y qué permisos tienen, y se lo muestra en pantalla.",
            )
            Text("No lee sus mensajes, fotos ni contactos, no guarda nada y no envía ningún dato a nadie.")
        }
    }
}

@Composable
private fun SummaryCard(results: List<RiskAssessment>) {
    val high = results.count { it.level == RiskLevel.HIGH }
    val medium = results.count { it.level == RiskLevel.MEDIUM }
    val headline = when {
        high > 0 -> "Hay $high app${if (high == 1) "" else "s"} con riesgo alto"
        medium > 0 -> "Hay $medium app${if (medium == 1) "" else "s"} para revisar"
        else -> "No se ven apps peligrosas"
    }
    val color = when {
        high > 0 -> RiskLevel.HIGH.color()
        medium > 0 -> RiskLevel.MEDIUM.color()
        else -> RiskLevel.NONE.color()
    }
    Card(
        colors = CardDefaults.cardColors(containerColor = color),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(Modifier.padding(16.dp)) {
            Text(headline, color = Color.White, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            Text(
                "${results.size} apps instaladas revisadas · $high alto · $medium medio",
                color = Color.White,
            )
            if (high > 0 || medium > 0) {
                Text(
                    "Toque cada app para ver por qué aparece y cómo quitarle permisos o desinstalarla.",
                    color = Color.White,
                    modifier = Modifier.padding(top = 6.dp),
                )
            }
        }
    }
}

@Composable
private fun GrokWarning(impostors: List<RiskAssessment>, onAppClick: (RiskAssessment) -> Unit) {
    Card(
        colors = CardDefaults.cardColors(containerColor = Color(0xFFFFEBEE)),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(Modifier.padding(16.dp)) {
            Text(
                "Atención: posible app falsa de Grok",
                color = RiskLevel.HIGH.color(),
                fontWeight = FontWeight.Bold,
                style = MaterialTheme.typography.titleMedium,
            )
            Text("La app oficial de Grok es de xAI y se llama «ai.x.grok». Estas no lo son:")
            impostors.forEach {
                Text(
                    "• ${it.signals.label} (${it.signals.packageName})",
                    fontWeight = FontWeight.SemiBold,
                    modifier = Modifier.clickable { onAppClick(it) }.padding(vertical = 4.dp),
                )
            }
        }
    }
}

@Composable
private fun AppRow(item: RiskAssessment, onClick: (RiskAssessment) -> Unit) {
    val grok = item.mentionsGrok
    Card(
        onClick = { onClick(item) },
        colors = CardDefaults.cardColors(
            containerColor = if (grok) Color(0xFFFFF3E0) else MaterialTheme.colorScheme.surface,
        ),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
            AppIcon(item.signals.packageName, 44.dp)
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(
                    item.signals.label,
                    fontWeight = FontWeight.Bold,
                    style = MaterialTheme.typography.titleMedium,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Text(
                    item.signals.packageName,
                    style = MaterialTheme.typography.bodySmall,
                    color = Color.Gray,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                if (item.flags.isNotEmpty()) {
                    Text(
                        item.flags.take(2).joinToString(" · ") { it.title },
                        style = MaterialTheme.typography.bodySmall,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
            Spacer(Modifier.width(8.dp))
            LevelChip(item.level, item.score)
        }
    }
}
