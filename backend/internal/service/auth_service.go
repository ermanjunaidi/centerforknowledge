package service

import (
	"errors"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"

	"backend/internal/models"
	"backend/internal/repository"
	jwtpkg "backend/pkg/jwt"
)

// DefaultRoleName is the role new users get on Register. Existing
// `seedDevelopmentUsers` keeps using this constant for fixture parity.
const DefaultRoleName = "user"

// AuthService handles authentication business logic.
type AuthService struct {
	userRepo  *repository.UserRepository
	roleRepo  *repository.RoleRepository
	jwtSecret string
}

// NewAuthService creates a new AuthService.
func NewAuthService(
	userRepo *repository.UserRepository,
	roleRepo *repository.RoleRepository,
	jwtSecret string,
) *AuthService {
	return &AuthService{
		userRepo:  userRepo,
		roleRepo:  roleRepo,
		jwtSecret: jwtSecret,
	}
}

// RegisterInput represents the expected payload for registration.
type RegisterInput struct {
	Name     string `json:"name"`
	Email    string `json:"email"`
	Password string `json:"password"`
}

// LoginInput represents the expected payload for login.
type LoginInput struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

// AuthResponse is returned after successful authentication. `User` carries
// the eager-loaded roles; the JWT carries the permission snapshot.
type AuthResponse struct {
	Token string       `json:"token"`
	User  *models.User `json:"user"`
}

// Register creates a new user account, attaches the default `user` role,
// and returns a JWT with the freshly flattened permission set.
func (s *AuthService) Register(input *RegisterInput) (*AuthResponse, error) {
	existing, err := s.userRepo.FindByEmail(input.Email)
	if err != nil {
		return nil, err
	}
	if existing != nil {
		return nil, ErrEmailTaken
	}

	// Soft-deleted accounts keep their row in the unique email index but
	// are invisible to FindByEmail — re-adding an address that a deleted
	// account once used would fail with a duplicate-key error (the old
	// "email already registered" trap on Add user / register / Excel
	// import). Drop the tombstone so the address becomes reusable.
	if _, err := s.userRepo.PurgeDeletedByEmail(input.Email); err != nil {
		return nil, errors.New("failed to create user")
	}

	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(input.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, errors.New("failed to hash password")
	}

	defaultRole, err := s.roleRepo.FindByName(DefaultRoleName)
	if err != nil {
		return nil, errors.New("default role lookup failed")
	}

	user := &models.User{
		Name:     input.Name,
		Email:    input.Email,
		Password: string(hashedPassword),
		IsActive: true,
	}
	var roleIDs []uint
	if defaultRole != nil {
		roleIDs = []uint{defaultRole.ID}
	}
	if err := s.userRepo.CreateWithRoles(user, roleIDs); err != nil {
		return nil, errors.New("failed to create user")
	}

	full, err := s.userRepo.FindByID(user.ID)
	if err != nil || full == nil {
		return nil, errors.New("failed to load created user")
	}

	token, err := jwtpkg.GenerateToken(full.ID, full.RoleNames(), full.PermissionKeys(), s.jwtSecret)
	if err != nil {
		return nil, errors.New("failed to generate token")
	}
	return &AuthResponse{Token: token, User: full}, nil
}

// Login authenticates a user and returns a JWT token + the user record.
func (s *AuthService) Login(input *LoginInput) (*AuthResponse, error) {
	user, err := s.userRepo.FindByEmail(input.Email)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("invalid email or password")
		}
		return nil, err
	}
	if user == nil {
		return nil, errors.New("invalid email or password")
	}
	if !user.IsActive {
		return nil, errors.New("account is inactive")
	}
	if err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(input.Password)); err != nil {
		return nil, errors.New("invalid email or password")
	}

	token, err := jwtpkg.GenerateToken(user.ID, user.RoleNames(), user.PermissionKeys(), s.jwtSecret)
	if err != nil {
		return nil, errors.New("failed to generate token")
	}
	return &AuthResponse{Token: token, User: user}, nil
}

// ChangePassword replaces the caller's own password after verifying the
// current one. JWT-only endpoint (no permission required); the caller must
// pass the id decoded from the token, never a client-supplied target user.
// Existing sessions stay valid: the JWT is stateless and carries no token
// version, so rotation does not force-logout other devices.
func (s *AuthService) ChangePassword(userID uint, currentPassword, newPassword string) error {
	if len(newPassword) < 6 {
		return errors.New("new password must be at least 6 characters")
	}
	user, err := s.userRepo.FindByID(userID)
	if err != nil {
		return err
	}
	if user == nil {
		return errors.New("user not found")
	}
	if err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(currentPassword)); err != nil {
		// Single generic message: do not leak whether the account exists
		// or which field was wrong beyond what the JWT already proves.
		return errors.New("current password is incorrect")
	}
	hashed, err := bcrypt.GenerateFromPassword([]byte(newPassword), bcrypt.DefaultCost)
	if err != nil {
		return errors.New("failed to hash password")
	}
	return s.userRepo.UpdatePassword(user.ID, string(hashed))
}
