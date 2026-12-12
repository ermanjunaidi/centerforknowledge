package org.ckigroup.mobile.data

import org.ckigroup.mobile.BuildConfig
import java.io.IOException
import java.net.ConnectException
import java.net.NoRouteToHostException
import java.net.SocketTimeoutException
import java.net.UnknownHostException
import java.util.concurrent.TimeUnit
import javax.net.ssl.SSLException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody
import okhttp3.RequestBody.Companion.toRequestBody

/** Server menjawab, tapi status HTTP-nya bukan 2xx. */
class ApiException(val status: Int, message: String) : IOException(message)

/** Tidak sampai ke server (sinyal putus, DNS gagal, timeout) — [message] sudah ramah dibaca user. */
class NetworkException(message: String, cause: Throwable? = null) : IOException(message, cause)

/**
 * Client HTTP tipis di atas OkHttp + kotlinx.serialization.
 *
 * Base URL diisi saat scaffold (`BuildConfig.API_BASE_URL`, mis.
 * https://api.kobber.id). Endpoint yang dipakai di sini sama dengan web:
 *   POST /api/auth/login  → { token, user }
 *   POST /api/auth/google/token → { token, user }
 *   GET  /api/auth/me     → user
 *   PUT  /api/auth/password → { message }
 *   GET  /api/users       → { users: [...] }
 *
 * Jaringan seluler sering lambat/tidak stabil, jadi:
 *  - semua panggilan jalan di Dispatchers.IO (bukan main thread);
 *  - timeout eksplisit: connect 15s, read/write 20s, total 40s per panggilan;
 *  - GET dicoba ulang maksimal 3x, POST/PUT/DELETE maksimal 2x, jeda 600ms
 *    lalu 1200ms — hanya untuk kegagalan sebelum server menjawab;
 *  - kegagalan koneksi dilempar sebagai [NetworkException] dengan pesan
 *    Indonesia, bukan "Failed to connect to /10.0.2.2:8081".
 */
class ApiClient(
    private val store: AuthStore,
    private val baseUrl: String = BuildConfig.API_BASE_URL,
) {
    private val http = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(20, TimeUnit.SECONDS)
        .writeTimeout(20, TimeUnit.SECONDS)
        .callTimeout(40, TimeUnit.SECONDS)
        .retryOnConnectionFailure(true)
        .build()

    private val json = Json {
        ignoreUnknownKeys = true
        explicitNulls = false
    }
    private val jsonMedia = "application/json; charset=utf-8".toMediaType()

    suspend fun login(email: String, password: String): AuthResponse {
        val payload = json.encodeToString(LoginRequest.serializer(), LoginRequest(email, password))
        val raw = execute("/api/auth/login", "POST", payload.toRequestBody(jsonMedia))
        return json.decodeFromString(AuthResponse.serializer(), raw)
    }

    /** Login/Daftar dengan Google: ID token diverifikasi backend, balik JWT. */
    suspend fun googleLogin(idToken: String, register: Boolean): AuthResponse {
        val payload = json.encodeToString(
            GoogleLoginRequest.serializer(),
            GoogleLoginRequest(idToken, if (register) "register" else "login"),
        )
        val raw = execute("/api/auth/google/token", "POST", payload.toRequestBody(jsonMedia))
        return json.decodeFromString(AuthResponse.serializer(), raw)
    }

    /** Ubah password sendiri; backend membalas pesan sukses/error biasa. */
    suspend fun changePassword(currentPassword: String, newPassword: String) {
        val payload = json.encodeToString(
            ChangePasswordRequest.serializer(),
            ChangePasswordRequest(currentPassword, newPassword),
        )
        execute("/api/auth/password", "PUT", payload.toRequestBody(jsonMedia))
    }

    suspend fun me(): AuthUser {
        val raw = execute("/api/auth/me", "GET", null)
        return json.decodeFromString(AuthUser.serializer(), raw)
    }

    suspend fun users(): List<AuthUser> {
        val raw = execute("/api/users", "GET", null)
        return json.decodeFromString(UsersResponse.serializer(), raw).users
    }

    private suspend fun execute(path: String, method: String, body: RequestBody?): String =
        withContext<String>(Dispatchers.IO) {
            val maxAttempts = if (method == "GET") 3 else 2
            for (attempt in 1..maxAttempts) {
                try {
                    return@withContext executeOnce(path, method, body)
                } catch (e: ApiException) {
                    // Server sudah menjawab (401/404/500/...): ulangi tidak membantu.
                    throw e
                } catch (e: IOException) {
                    val canRetry = attempt < maxAttempts && isRetryable(e, method)
                    if (!canRetry) throw NetworkException(friendlyMessage(e), e)
                    delay(RETRY_DELAY_MS * attempt)
                }
            }
            // Percobaan terakhir selalu melempar; baris ini hanya untuk tipe.
            throw NetworkException("Koneksi terputus. Periksa jaringan lalu coba lagi.")
        }

    private fun executeOnce(path: String, method: String, body: RequestBody?): String {
        val builder = Request.Builder()
            .url(baseUrl.trimEnd('/') + path)
            .method(method, body)
        store.token?.let { builder.header("Authorization", "Bearer $it") }

        http.newCall(builder.build()).execute().use { response ->
            val text = response.body?.string().orEmpty()
            if (!response.isSuccessful) {
                val serverMessage = runCatching {
                    json.parseToJsonElement(text).jsonObject["error"]?.jsonPrimitive?.content
                }.getOrNull()
                throw ApiException(response.code, httpErrorMessage(response.code, serverMessage))
            }
            return text
        }
    }

    /** Kegagalan sebelum server menjawab aman diulang; timeout baca hanya untuk GET. */
    private fun isRetryable(e: IOException, method: String): Boolean = when (e) {
        is SSLException -> false
        is UnknownHostException, is ConnectException, is NoRouteToHostException -> true
        is SocketTimeoutException -> method == "GET"
        else -> method == "GET"
    }

    private fun friendlyMessage(e: IOException): String = when (e) {
        is UnknownHostException ->
            "Tidak ada koneksi internet. Periksa jaringan HP lalu coba lagi."
        is SocketTimeoutException ->
            "Server terlalu lama merespons. Periksa sinyal lalu coba lagi."
        is ConnectException, is NoRouteToHostException ->
            "Tidak bisa terhubung ke server. Coba beberapa saat lagi."
        is SSLException ->
            "Koneksi ke server gagal diamankan. Periksa tanggal & jam HP, lalu coba lagi."
        else ->
            "Koneksi terputus. Periksa jaringan lalu coba lagi."
    }

    /** Pesan error HTTP: pakai teks server, tapi jangan tampilkan HTML/stack trace. */
    private fun httpErrorMessage(status: Int, serverMessage: String?): String {
        val clean = serverMessage?.trim()?.takeIf { it.isNotEmpty() && !it.contains('<') && it.length <= 160 }
        if (clean != null) return clean
        return when (status) {
            401 -> "Email atau password salah."
            403 -> "Anda tidak punya akses ke data ini."
            404 -> "Data tidak ditemukan di server."
            429 -> "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi."
            in 500..599 -> "Server sedang bermasalah (HTTP $status). Coba lagi beberapa saat lagi."
            else -> "Permintaan gagal (HTTP $status)."
        }
    }

    private companion object {
        const val RETRY_DELAY_MS = 600L
    }
}
