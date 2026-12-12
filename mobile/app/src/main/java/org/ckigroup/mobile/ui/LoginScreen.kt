package org.ckigroup.mobile.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.activity.compose.LocalActivity
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.TextButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import org.ckigroup.mobile.BuildConfig
import org.ckigroup.mobile.R
import org.ckigroup.mobile.data.ApiClient
import org.ckigroup.mobile.data.ApiException
import org.ckigroup.mobile.data.AuthResponse
import org.ckigroup.mobile.data.GoogleSignInCancelled
import org.ckigroup.mobile.data.requestGoogleIdToken
import kotlinx.coroutines.launch

/**
 * Padanan LoginPage.tsx: brand di atas, kartu form di tengah, error
 * banner di dalam kartu, tombol utama lebar penuh.
 */
@Composable
fun LoginScreen(
    api: ApiClient,
    onLoggedIn: (AuthResponse) -> Unit,
) {
    val appName = stringResource(R.string.app_name)
    var email by rememberSaveable { mutableStateOf("") }
    var password by rememberSaveable { mutableStateOf("") }
    var error by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    var googleLoading by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val activity = LocalActivity.current
    val googleReady = BuildConfig.GOOGLE_CLIENT_ID.isNotBlank()

    fun submit() {
        if (loading) return
        if (email.isBlank() || password.isBlank()) {
            error = "Mohon isi email dan password"
            return
        }
        loading = true
        error = ""
        scope.launch {
            try {
                onLoggedIn(api.login(email.trim(), password))
            } catch (e: ApiException) {
                error = e.message ?: "Login gagal"
            } catch (e: Exception) {
                error = e.message ?: "Tidak bisa terhubung ke server"
            } finally {
                loading = false
            }
        }
    }

    // Login/Daftar dengan Google native (Credential Manager). Backend yang
    // memverifikasi ID token — app tidak pernah melihat password Google.
    fun googleSignIn(register: Boolean) {
        if (loading || googleLoading) return
        if (activity == null) {
            error = "Login Google tidak tersedia di perangkat ini"
            return
        }
        googleLoading = true
        error = ""
        scope.launch {
            try {
                val idToken = requestGoogleIdToken(activity)
                onLoggedIn(api.googleLogin(idToken, register))
            } catch (_: GoogleSignInCancelled) {
                // Pengguna menutup dialog pemilih akun: bukan error.
            } catch (e: Exception) {
                error = e.message ?: "Login Google gagal, coba lagi"
            } finally {
                googleLoading = false
            }
        }
    }

    Surface(
        modifier = Modifier.fillMaxSize(),
        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.35f),
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .safeDrawingPadding()
                .verticalScroll(rememberScrollState())
                .imePadding()
                .padding(horizontal = 24.dp, vertical = 32.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
        ) {
            BrandMark(title = appName, subtitle = "Versi Android")
            Spacer(Modifier.height(24.dp))

            AppCard {
                Column(
                    modifier = Modifier.padding(bottom = 4.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text(
                        text = "Masuk",
                        style = MaterialTheme.typography.titleLarge,
                    )
                    Text(
                        text = "Kelola $appName dari mana saja",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        textAlign = TextAlign.Center,
                    )
                }

                ErrorBanner(error)

                LabeledField(
                    label = "Email",
                    value = email,
                    onValueChange = { email = it },
                    placeholder = "admin@example.com",
                    keyboardType = KeyboardType.Email,
                )
                LabeledField(
                    label = "Password",
                    value = password,
                    onValueChange = { password = it },
                    placeholder = "••••••••",
                    isPassword = true,
                    keyboardType = KeyboardType.Password,
                    imeAction = ImeAction.Done,
                )

                PrimaryButton(
                    text = "Masuk",
                    onClick = { submit() },
                    loading = loading,
                )

                if (googleReady) {
                    Spacer(Modifier.height(12.dp))
                    Text(
                        text = "atau",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Spacer(Modifier.height(8.dp))
                    OutlinedButton(
                        onClick = { googleSignIn(register = false) },
                        modifier = Modifier.fillMaxWidth(),
                        enabled = !loading && !googleLoading,
                        shape = MaterialTheme.shapes.medium,
                    ) {
                        if (googleLoading) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(18.dp),
                                strokeWidth = 2.dp,
                            )
                        } else {
                            Text("Masuk dengan Google")
                        }
                    }
                    TextButton(
                        onClick = { googleSignIn(register = true) },
                        enabled = !loading && !googleLoading,
                    ) {
                        Text("Belum punya akun? Daftar dengan Google")
                    }
                }
            }

            Spacer(Modifier.height(16.dp))
            Text(
                text = "Lupa password? Buka ${BuildConfig.WEB_URL}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center,
            )
        }
    }
}
