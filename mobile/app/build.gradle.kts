import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.plugin.compose")
    id("org.jetbrains.kotlin.plugin.serialization")
}

android {
    namespace = "org.ckigroup.mobile"
    compileSdk = 37

    defaultConfig {
        applicationId = "org.ckigroup.mobile"
        minSdk = 26
        targetSdk = 37
        versionCode = 1
        versionName = "1.0.0"

        // Diisi oleh `run.sh` menu 16 dari domain app (mode ROOT/SUBDOMAIN).
        buildConfigField("String", "API_BASE_URL", "\"https://api.ckigroup.org\"")
        buildConfigField("String", "WEB_URL", "\"https://ckigroup.org\"")
        // OAuth Web Client ID app ini (GOOGLE_CLIENT_ID backend). Kosong =
        // login Google disembunyikan. Diisi otomatis oleh menu 16.
        buildConfigField("String", "GOOGLE_CLIENT_ID", "\"\"")
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    packaging {
        resources.excludes += "/META-INF/{AL2.0,LGPL2.1}"
    }

    // AGP 9: Kotlin compiler bawaan AGP, jadi konfigurasi jvmTarget pindah
    // ke dalam blok android {} (bukan blok kotlin {} level proyek).
    kotlin {
        compilerOptions {
            jvmTarget.set(JvmTarget.JVM_17)
        }
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2025.12.00")
    implementation(composeBom)

    implementation("androidx.core:core-ktx:1.17.0")
    implementation("androidx.activity:activity-compose:1.11.0")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.9.4")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")

    implementation("androidx.security:security-crypto:1.1.0")
    // Google Sign-In native: Credential Manager + Google ID helper.
    implementation("androidx.credentials:credentials:1.6.0")
    implementation("androidx.credentials:credentials-play-services-auth:1.6.0")
    // 1.1.1, bukan 1.2.x: 1.2.1 dikompilasi dengan metadata Kotlin 2.4,
    // sedangkan compiler Kotlin bawaan AGP 9.5 hanya membaca sampai 2.3.
    implementation("com.google.android.libraries.identity.googleid:googleid:1.1.1")
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.9.0")

    debugImplementation("androidx.compose.ui:ui-tooling")
}
