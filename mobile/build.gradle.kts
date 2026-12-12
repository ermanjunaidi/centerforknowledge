// Root build file. Versi plugin ditulis di sini supaya app/module tidak
// mengulang versi (dipakai dengan `apply false`).
//
// Catatan AGP 9: plugin `org.jetbrains.kotlin.android` TIDAK dipakai lagi —
// AGP 9 sudah punya Kotlin bawaan. Yang tetap diperlukan hanya compose
// compiler plugin dan serialization plugin.
plugins {
    id("com.android.application") version "9.5.3" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.2.10" apply false
    id("org.jetbrains.kotlin.plugin.serialization") version "2.2.10" apply false
}
