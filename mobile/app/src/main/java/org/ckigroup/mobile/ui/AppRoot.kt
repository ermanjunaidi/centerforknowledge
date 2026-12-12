package org.ckigroup.mobile.ui

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import org.ckigroup.mobile.data.ApiClient
import org.ckigroup.mobile.data.ApiException
import org.ckigroup.mobile.data.AuthStore
import org.ckigroup.mobile.data.AuthUser
import kotlinx.coroutines.launch

@Composable
fun AppRoot(store: AuthStore, api: ApiClient) {
    var user by remember { mutableStateOf(store.cachedUser()) }
    var restoring by remember { mutableStateOf(store.token != null) }
    val scope = rememberCoroutineScope()

    // Token tersimpan → verifikasi ke /api/auth/me. Kalau 401 (token
    // kedaluwarsa / user dihapus), sesi dibuang dan login ditampilkan lagi.
    LaunchedEffect(Unit) {
        val token = store.token
        if (token != null) {
            runCatching { api.me() }
                .onSuccess {
                    store.save(token, it)
                    user = it
                }
                .onFailure {
                    if (it is ApiException && it.status == 401) {
                        store.clear()
                        user = null
                    }
                }
        }
        restoring = false
    }

    val current = user
    when {
        restoring -> Splash()
        current == null -> LoginScreen(
            api = api,
            onLoggedIn = { response ->
                val loggedIn = response.user
                if (loggedIn != null) {
                    store.save(response.token, loggedIn)
                    user = loggedIn
                } else {
                    // Sebagian endpoint hanya mengembalikan token.
                    scope.launch {
                        runCatching { api.me() }.onSuccess {
                            store.save(response.token, it)
                            user = it
                        }
                    }
                }
            },
        )
        else -> HomeScreen(
            user = current,
            api = api,
            onLogout = {
                store.clear()
                user = null
            },
        )
    }
}

@Composable
private fun Splash() {
    Surface(modifier = Modifier.fillMaxSize()) {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            CircularProgressIndicator()
        }
    }
}
