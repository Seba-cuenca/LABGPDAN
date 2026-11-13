package com.chequeo.seguridad.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Card
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

private val tips = listOf(
    "¿Por qué me llegan códigos que no pedí?" to
        "Alguien está escribiendo su número en su propio teléfono para intentar quedarse con su WhatsApp. " +
        "Ninguna app (tampoco esta) puede impedir que esa persona pida códigos ni puede atacarla. " +
        "Pero sin el código, y con la verificación en dos pasos activada, no puede entrar.",
    "Nunca comparta sus códigos" to
        "WhatsApp nunca le pedirá su código de 6 dígitos por mensaje ni por llamada. " +
        "Si alguien se lo pide, aunque sea un amigo o «soporte de WhatsApp», es una estafa. " +
        "Si le llegan códigos que usted no pidió, alguien está intentando entrar en su cuenta: no los comparta y no pasa nada.",
    "Active la verificación en dos pasos" to
        "WhatsApp › Ajustes › Cuenta › Verificación en dos pasos › Activar. " +
        "Elija un PIN de 6 dígitos que no sea su fecha de nacimiento y añada su correo electrónico. " +
        "Así, aunque alguien consiga un código, no podrá entrar sin su PIN.",
    "Revise los dispositivos vinculados" to
        "WhatsApp › Ajustes › Dispositivos vinculados. " +
        "Si ve un ordenador, navegador o tablet que no reconoce, tóquelo y pulse «Cerrar sesión».",
    "Si perdió el acceso" to
        "Abra WhatsApp y vuelva a registrar su número; recibirá un código nuevo por SMS. " +
        "Esto expulsa a quien haya entrado. Avise a sus contactos de que no hagan caso a mensajes raros pidiendo dinero o códigos.",
    "Desinstale apps sospechosas" to
        "Si instaló una app como «Grok bot» desde fuera de Play Store, desinstálela desde la lista anterior. " +
        "La app oficial de Grok solo se descarga de Play Store y es de xAI (ai.x.grok).",
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun WhatsAppTipsScreen(onBack: () -> Unit) {
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Consejos WhatsApp") },
                navigationIcon = {
                    TextButton(onClick = onBack) { Text("‹ Volver", color = Color.White) }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.secondary,
                    titleContentColor = Color.White,
                ),
            )
        },
    ) { padding ->
        Column(
            Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            tips.forEach { (title, body) ->
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(16.dp)) {
                        Text(title, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
                        Text(body, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.padding(top = 4.dp))
                    }
                }
            }
        }
    }
}
