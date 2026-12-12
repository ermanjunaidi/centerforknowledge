package org.ckigroup.mobile.data

import kotlinx.serialization.Serializable

// Bentuk JSON mengikuti backend Go (lihat master/backend/internal/handlers
// dan models). Nama field sengaja sama dengan JSON supaya tidak perlu
// @SerialName satu per satu.

@Serializable
data class LoginRequest(
    val email: String,
    val password: String,
)

/** Body POST /api/auth/google/token (mode: "login" atau "register"). */
@Serializable
data class GoogleLoginRequest(
    val id_token: String,
    val mode: String,
)

@Serializable
data class RoleDto(
    val id: Long = 0,
    val name: String = "",
)

@Serializable
data class AuthUser(
    val id: Long = 0,
    val name: String = "",
    val email: String = "",
    val phone: String = "",
    val is_active: Boolean = true,
    val roles: List<RoleDto> = emptyList(),
) {
    val roleNames: String
        get() = roles.joinToString(", ") { it.name }.ifBlank { "—" }
}

@Serializable
data class AuthResponse(
    val token: String,
    val user: AuthUser? = null,
)

/** Body PUT /api/auth/password (self-service). */
@Serializable
data class ChangePasswordRequest(
    val current_password: String,
    val new_password: String,
)

@Serializable
data class UsersResponse(
    val users: List<AuthUser> = emptyList(),
)

@Serializable
data class ApiErrorBody(
    val error: String = "",
    val message: String = "",
)
