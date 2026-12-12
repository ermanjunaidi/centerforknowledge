package org.ckigroup.mobile.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import org.ckigroup.mobile.BuildConfig
import org.ckigroup.mobile.R
import org.ckigroup.mobile.data.ApiClient
import org.ckigroup.mobile.data.AuthUser
import kotlinx.coroutines.launch

/**
 * Kerangka layar utama. Tiga tab di bawah adalah padanan sidebar web
 * (AdminSidebar) dalam versi ringkas — tambah tab di [tabs] dan cabang
 * `when` di bawah mengikuti menu yang ada di web app Anda.
 *
 * Tab yang sudah tersedia di template:
 *  - Beranda : sapaan, jumlah pengguna, status API
 *  - Data    : daftar pengguna + pencarian
 *  - Profil  : data akun, ubah password, info server, keluar
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    user: AuthUser,
    api: ApiClient,
    onLogout: () -> Unit,
) {
    val appName = stringResource(R.string.app_name)
    var selectedTab by remember { mutableStateOf(0) }
    var users by remember { mutableStateOf<List<AuthUser>?>(null) }
    var usersError by remember { mutableStateOf("") }
    var reloadKey by remember { mutableIntStateOf(0) }
    var confirmLogout by remember { mutableStateOf(false) }

    // Muat ulang juga saat tombol "Coba lagi" ditekan (reloadKey bertambah).
    LaunchedEffect(reloadKey) {
        usersError = ""
        runCatching { api.users() }
            .onSuccess { users = it }
            .onFailure {
                usersError = it.message ?: "Gagal memuat data"
            }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Text(text = appName, fontWeight = FontWeight.Bold)
                },
                actions = {
                    TextButton(onClick = { confirmLogout = true }) { Text("Keluar") }
                },
            )
        },
        bottomBar = {
            NavigationBar {
                tabs.forEachIndexed { index, tab ->
                    NavigationBarItem(
                        selected = selectedTab == index,
                        onClick = { selectedTab = index },
                        icon = { Text(tab.icon) },
                        label = { Text(tab.label) },
                    )
                }
            }
        },
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding),
        ) {
            when (selectedTab) {
                0 -> DashboardTab(user = user, userCount = users?.size, error = usersError)
                1 -> UsersTab(users = users, error = usersError, onRetry = { reloadKey++ })
                else -> ProfileTab(user = user, api = api, onLogout = { confirmLogout = true })
            }
        }
    }

    if (confirmLogout) {
        AlertDialog(
            onDismissRequest = { confirmLogout = false },
            title = { Text("Keluar dari akun?") },
            text = { Text("Anda perlu masuk kembali untuk memakai aplikasi.") },
            confirmButton = {
                TextButton(
                    onClick = {
                        confirmLogout = false
                        onLogout()
                    },
                ) { Text("Keluar") }
            },
            dismissButton = {
                TextButton(onClick = { confirmLogout = false }) { Text("Batal") }
            },
        )
    }
}

private data class HomeTab(val icon: String, val label: String)

private val tabs = listOf(
    HomeTab("🏠", "Beranda"),
    HomeTab("👥", "Data"),
    HomeTab("👤", "Profil"),
)

@Composable
private fun DashboardTab(user: AuthUser, userCount: Int?, error: String) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            AppCard {
                Text(
                    text = "Halo, ${user.name.ifBlank { user.email }}",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold,
                )
                Text(
                    text = "Masuk sebagai ${user.roleNames}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                StatCard(
                    label = "Pengguna",
                    value = userCount?.toString() ?: "—",
                    modifier = Modifier.weight(1f),
                )
                StatCard(
                    label = "Status API",
                    value = if (error.isBlank()) "Online" else "Gangguan",
                    modifier = Modifier.weight(1f),
                )
            }
        }
        item {
            AppCard {
                Text(
                    text = "Pintasan",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.SemiBold,
                )
                Text(
                    text = "Layar ini mengikuti struktur web. Tambahkan kartu pintasan " +
                        "untuk menu yang paling sering dipakai tim Anda.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
    }
}

@Composable
private fun StatCard(label: String, value: String, modifier: Modifier = Modifier) {
    AppCard(modifier = modifier) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Text(
            text = value,
            style = MaterialTheme.typography.headlineSmall,
            fontWeight = FontWeight.Bold,
        )
    }
}

@Composable
private fun UsersTab(users: List<AuthUser>?, error: String, onRetry: () -> Unit) {
    when {
        error.isNotBlank() -> CenterBox {
            Text(error, color = MaterialTheme.colorScheme.error)
            TextButton(onClick = onRetry) { Text("Coba lagi") }
        }
        users == null -> CenterBox { CircularProgressIndicator() }
        else -> {
            var query by remember { mutableStateOf("") }
            val filtered = remember(users, query) {
                val q = query.trim()
                if (q.isBlank()) users
                else users.filter {
                    it.name.contains(q, ignoreCase = true) ||
                        it.email.contains(q, ignoreCase = true) ||
                        it.phone.contains(q, ignoreCase = true)
                }
            }

            Column(modifier = Modifier.fillMaxSize()) {
                OutlinedTextField(
                    value = query,
                    onValueChange = { query = it },
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 8.dp),
                    placeholder = { Text("Cari nama, email, atau telepon") },
                    singleLine = true,
                    shape = MaterialTheme.shapes.medium,
                    keyboardOptions = KeyboardOptions(
                        keyboardType = KeyboardType.Text,
                        imeAction = ImeAction.Search,
                    ),
                )
                when {
                    users.isEmpty() -> CenterBox { Text("Belum ada data pengguna") }
                    filtered.isEmpty() -> CenterBox {
                        Text(
                            text = "Tidak ada hasil untuk \"$query\"",
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    else -> LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        items(filtered, key = { it.id }) { item ->
                            AppCard {
                                Text(text = item.name.ifBlank { item.email }, fontWeight = FontWeight.Medium)
                                Text(
                                    text = item.email,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                                if (item.phone.isNotBlank()) {
                                    Text(
                                        text = item.phone,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    )
                                }
                                HorizontalDivider(color = MaterialTheme.colorScheme.outline)
                                Text(
                                    text = item.roleNames,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ProfileTab(user: AuthUser, api: ApiClient, onLogout: () -> Unit) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            AppCard {
                Text(text = user.name.ifBlank { "Tanpa nama" }, fontWeight = FontWeight.SemiBold)
                Text(
                    text = user.email,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                if (user.phone.isNotBlank()) {
                    Text(
                        text = user.phone,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                Text(
                    text = "Role: ${user.roleNames}",
                    style = MaterialTheme.typography.bodySmall,
                )
            }
        }
        item {
            ChangePasswordCard(api = api)
        }
        item {
            AppCard {
                Text("Server", style = MaterialTheme.typography.labelMedium)
                Text(
                    text = BuildConfig.API_BASE_URL,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Text("Web", style = MaterialTheme.typography.labelMedium)
                Text(
                    text = BuildConfig.WEB_URL,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Text("Aplikasi", style = MaterialTheme.typography.labelMedium)
                Text(
                    text = "Versi ${BuildConfig.VERSION_NAME} (${BuildConfig.APPLICATION_ID})",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
        item {
            PrimaryButton(text = "Keluar", onClick = onLogout)
        }
    }
}

/**
 * Ubah password sendiri lewat PUT /api/auth/password. Akun yang dibuat lewat
 * Google / undangan belum punya password — backend akan meminta memakai
 * "lupa password", pesannya ditampilkan apa adanya.
 */
@Composable
private fun ChangePasswordCard(api: ApiClient) {
    var expanded by remember { mutableStateOf(false) }
    var current by remember { mutableStateOf("") }
    var newPassword by remember { mutableStateOf("") }
    var confirm by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf("") }
    var success by remember { mutableStateOf("") }
    val scope = rememberCoroutineScope()

    fun resetFields() {
        current = ""
        newPassword = ""
        confirm = ""
    }

    fun submit() {
        if (busy) return
        error = ""
        success = ""
        when {
            current.isBlank() || newPassword.isBlank() || confirm.isBlank() ->
                error = "Mohon isi semua kolom password"
            newPassword.length < 6 ->
                error = "Password baru minimal 6 karakter"
            newPassword != confirm ->
                error = "Konfirmasi password tidak sama"
            else -> {
                busy = true
                scope.launch {
                    try {
                        api.changePassword(current, newPassword)
                        resetFields()
                        success = "Password berhasil diubah."
                    } catch (e: Exception) {
                        error = e.message ?: "Gagal mengubah password"
                    } finally {
                        busy = false
                    }
                }
            }
        }
    }

    AppCard {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "Ubah Password",
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.SemiBold,
            )
            TextButton(onClick = {
                expanded = !expanded
                error = ""
                success = ""
            }) {
                Text(if (expanded) "Tutup" else "Ubah")
            }
        }

        if (expanded) {
            LabeledField(
                label = "Password saat ini",
                value = current,
                onValueChange = { current = it },
                isPassword = true,
                keyboardType = KeyboardType.Password,
            )
            LabeledField(
                label = "Password baru",
                value = newPassword,
                onValueChange = { newPassword = it },
                placeholder = "Minimal 6 karakter",
                isPassword = true,
                keyboardType = KeyboardType.Password,
            )
            LabeledField(
                label = "Ulangi password baru",
                value = confirm,
                onValueChange = { confirm = it },
                isPassword = true,
                keyboardType = KeyboardType.Password,
                imeAction = ImeAction.Done,
            )
            ErrorBanner(error)
            if (success.isNotBlank()) {
                Text(
                    text = success,
                    color = MaterialTheme.colorScheme.primary,
                    style = MaterialTheme.typography.bodySmall,
                )
            }
            PrimaryButton(
                text = "Simpan Password",
                onClick = { submit() },
                loading = busy,
            )
        } else if (success.isNotBlank()) {
            Text(
                text = success,
                color = MaterialTheme.colorScheme.primary,
                style = MaterialTheme.typography.bodySmall,
            )
        }
    }
}

@Composable
private fun CenterBox(content: @Composable () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        content()
    }
}
