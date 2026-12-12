# Model kotlinx.serialization dipakai lewat refleksi serializer yang
# di-generate compiler, jadi nama class tidak boleh di-obfuscate.
-keepclassmembers class **$$serializer { *; }
-keepclassmembers class * {
    @kotlinx.serialization.Serializable <fields>;
}
-keep,includedescriptorclasses class org.ckigroup.mobile.**$$serializer { *; }
