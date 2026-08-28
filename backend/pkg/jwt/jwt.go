package jwt

import (
	"time"

	"github.com/golang-jwt/jwt/v5"
)

// Claims contains the JWT claims for authentication. Roles and the
// flattened permissions snapshot are embedded at login time, so the
// middleware layer can perform stateless permission checks against
// the in-memory slice without hitting the database.
//
// Trade-off: changes to a user's role bindings made by an admin become
// visible to the affected user only after they log in again. Acceptable
// for this template; production should pair with a recurring /api/auth/me
// poll (the frontend already does this on mount — see AuthContext.tsx).
type Claims struct {
	UserID      uint     `json:"user_id"`
	Roles       []string `json:"roles"`
	Permissions []string `json:"permissions"`
	jwt.RegisteredClaims
}

// GenerateToken creates a signed JWT token for the given user + flattened
// permission set. The slice arguments are not mutated.
func GenerateToken(userID uint, roles, permissions []string, secret string) (string, error) {
	rolesCopy := append([]string{}, roles...)
	permsCopy := append([]string{}, permissions...)
	claims := Claims{
		UserID:      userID,
		Roles:       rolesCopy,
		Permissions: permsCopy,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(24 * time.Hour)),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(secret))
}

// ValidateToken parses and validates a JWT token string and returns its
// Claims when signature and expiry checks pass. Caller is responsible
// for any domain-level authorization.
func ValidateToken(tokenString, secret string) (*Claims, error) {
	token, err := jwt.ParseWithClaims(tokenString, &Claims{}, func(token *jwt.Token) (interface{}, error) {
		return []byte(secret), nil
	})
	if err != nil {
		return nil, err
	}

	claims, ok := token.Claims.(*Claims)
	if !ok || !token.Valid {
		return nil, jwt.ErrSignatureInvalid
	}

	return claims, nil
}
