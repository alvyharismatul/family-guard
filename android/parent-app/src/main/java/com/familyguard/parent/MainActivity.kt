package com.familyguard.parent

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) { super.onCreate(savedInstanceState); setContent {
        MaterialTheme { Surface(Modifier.fillMaxSize()) { Column(Modifier.padding(24.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text("FAMILY GUARD", style = MaterialTheme.typography.headlineMedium)
            Text("Parent companion", style = MaterialTheme.typography.titleMedium)
            Text("Dashboard perangkat keluarga akan tampil setelah autentikasi dan pairing aman tersedia.")
            Text("Status: starter / belum terhubung")
        } } }
    } }
}
