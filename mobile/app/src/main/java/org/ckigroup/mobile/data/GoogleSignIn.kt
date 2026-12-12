package org.ckigroup.mobile.data

import android.app.Activity
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.NoCredentialException
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import org.ckigroup.mobile.BuildConfig

/** User menutup dialog pemilih akun Google — bukan error. */
class GoogleSignInCancelled : Exception()

/**
 * Minta ID token Google lewat Credential Manager (native, bukan WebView).
 *
 * ServerClientId = GOOGLE_CLIENT_ID (OAuth Web Client app ini), sehingga
 * backend bisa memverifikasi `aud` token lewat POST /api/auth/google/token.
 * Di Google Cloud Console harus ada OAuth client Android dengan package name
 * app + SHA-1 keystore yang dipakai build (lihat README mobile).
 */
suspend fun requestGoogleIdToken(activity: Activity): String {
    val clientId = BuildConfig.GOOGLE_CLIENT_ID
    if (clientId.isBlank()) {
        throw IllegalStateException("Login Google belum dikonfigurasi untuk app ini.")
    }

    val request = GetCredentialRequest.Builder()
        .addCredentialOption(
            GetGoogleIdOption.Builder()
                .setServerClientId(clientId)
                // false: tampilkan juga "Tambah akun lain" dan akun yang belum
                // pernah dipakai app — dibutuhkan untuk Daftar dengan Google.
                .setFilterByAuthorizedAccounts(false)
                .setAutoSelectEnabled(false)
                .build()
        )
        .build()

    val result = try {
        CredentialManager.create(activity).getCredential(activity, request)
    } catch (e: GetCredentialCancellationException) {
        throw GoogleSignInCancelled()
    } catch (e: NoCredentialException) {
        throw IllegalStateException(
            "Tidak ada akun Google di HP ini. Tambahkan akun lewat Pengaturan → Akun, lalu coba lagi.",
            e,
        )
    } catch (e: GetCredentialException) {
        throw IllegalStateException(
            "Gagal membuka pemilih akun Google. Pastikan Google Play Services aktif.",
            e,
        )
    }

    val credential = result.credential
    if (credential is CustomCredential &&
        credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
    ) {
        return GoogleIdTokenCredential.createFrom(credential.data).idToken
    }
    throw IllegalStateException("Google tidak mengembalikan ID token. Coba lagi.")
}
