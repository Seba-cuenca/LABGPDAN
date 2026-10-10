package com.chequeo.seguridad.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import com.chequeo.seguridad.risk.RiskLevel

private val colors = lightColorScheme(
    primary = Color(0xFF1565C0),
    onPrimary = Color.White,
    primaryContainer = Color(0xFFD6E4FF),
    secondary = Color(0xFF00897B),
    background = Color(0xFFF7F9FC),
    surface = Color.White,
)

@Composable
fun SecurityTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = colors, content = content)
}

fun RiskLevel.color(): Color = when (this) {
    RiskLevel.HIGH -> Color(0xFFC62828)
    RiskLevel.MEDIUM -> Color(0xFFEF6C00)
    RiskLevel.LOW -> Color(0xFF9E9D24)
    RiskLevel.NONE -> Color(0xFF2E7D32)
}
