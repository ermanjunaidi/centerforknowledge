package repository

import (
	"errors"

	"gorm.io/gorm"

	"backend/internal/models"
)

// UserRepository handles database operations for users.
//
// Most read paths preload Roles.Permissions so callers (services,
// handlers, JWT claim builder) can populate the flattened permission
// snapshot in a single query without N+1 fan-out.
type UserRepository struct {
	db *gorm.DB
}

// NewUserRepository creates a new UserRepository.
func NewUserRepository(db *gorm.DB) *UserRepository {
	return &UserRepository{db: db}
}

// Create inserts a brand new user. The Password field MUST already be
// bcrypt-hashed by the caller (AuthService.Register handles hashing).
func (r *UserRepository) Create(user *models.User) error {
	return r.db.Create(user).Error
}

// CreateWithRoles inserts a user and attaches the provided roles in a
// single transaction so a half-committed user+role pair cannot exist.
// Empty roleIDs is allowed — the user simply has no role bindings yet.
func (r *UserRepository) CreateWithRoles(user *models.User, roleIDs []uint) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(user).Error; err != nil {
			return err
		}
		if len(roleIDs) == 0 {
			return nil
		}
		var roles []models.Role
		if err := tx.Where("id IN ?", roleIDs).Find(&roles).Error; err != nil {
			return err
		}
		if err := tx.Model(user).Association("Roles").Replace(roles); err != nil {
			return err
		}
		user.Roles = roles
		return nil
	})
}

// FindByEmail looks up an active user by email, eager-loading roles.
// Returns (nil, nil) when not found so service layer distinguishes
// "missing" from "db error".
func (r *UserRepository) FindByEmail(email string) (*models.User, error) {
	var user models.User
	err := r.db.Preload("Roles.Permissions").Where("email = ?", email).First(&user).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &user, nil
}

// PurgeDeletedByEmail permanently removes soft-deleted rows that still
// hold `email` in the unique index. The idx_users_email UNIQUE index is
// NOT partial, so a tombstone (deleted_at set) keeps blocking that
// address forever: FindByEmail cannot see it (soft-delete scope) but the
// INSERT still collides with SQLSTATE 23505. Callers purge the tombstone
// right before creating/updating a user with a previously-used email.
// Returns the number of purged rows (0 when the address is free).
func (r *UserRepository) PurgeDeletedByEmail(email string) (int64, error) {
	res := r.db.Unscoped().Where("email = ? AND deleted_at IS NOT NULL", email).
		Delete(&models.User{})
	return res.RowsAffected, res.Error
}

// FindByID looks up a user by primary key with roles loaded.
func (r *UserRepository) FindByID(id uint) (*models.User, error) {
	var user models.User
	err := r.db.Preload("Roles.Permissions").First(&user, id).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &user, nil
}

// FindAll returns all active (non-deleted) users with roles loaded.
// Ordered by id ASC for deterministic pagination later.
func (r *UserRepository) FindAll() ([]models.User, error) {
	var users []models.User
	err := r.db.Preload("Roles.Permissions").Order("id ASC").Find(&users).Error
	return users, err
}

// CountAll returns the number of non-deleted users.
func (r *UserRepository) CountAll() (int64, error) {
	var count int64
	err := r.db.Model(&models.User{}).Count(&count).Error
	return count, err
}

// CountActive returns the number of non-deleted, active users.
func (r *UserRepository) CountActive() (int64, error) {
	var count int64
	err := r.db.Model(&models.User{}).Where("is_active = ?", true).Count(&count).Error
	return count, err
}

// RecentUsers returns the newest `limit` users with their role names
// loaded (used for the dashboard activity feed).
func (r *UserRepository) RecentUsers(limit int) ([]models.User, error) {
	var users []models.User
	err := r.db.Preload("Roles").Order("id DESC").Limit(limit).Find(&users).Error
	return users, err
}

// UpdateWithRoles applies field changes AND replaces the role set
// atomically. The caller passes nil/empty for password to keep the
// existing hash; otherwise the supplied plaintext MUST be bcrypt-hashed
// before reaching here.
func (r *UserRepository) UpdateWithRoles(user *models.User, roleIDs []uint) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Save(user).Error; err != nil {
			return err
		}
		var roles []models.Role
		if len(roleIDs) > 0 {
			if err := tx.Where("id IN ?", roleIDs).Find(&roles).Error; err != nil {
				return err
			}
		} else {
			roles = []models.Role{}
		}
		if err := tx.Model(user).Association("Roles").Replace(roles); err != nil {
			return err
		}
		user.Roles = roles
		return nil
	})
}

// UpdatePassword changes only the password column of an existing user —
// used by self-service change-password so the M2M role bindings are not
// touched (UpdateWithRoles would replace them from the passed slice).
func (r *UserRepository) UpdatePassword(id uint, hashedPassword string) error {
	return r.db.Model(&models.User{}).Where("id = ?", id).
		Update("password", hashedPassword).Error
}

// Delete soft-deletes the user by ID. The user_roles pivot rows are
// pruned automatically by gorm.DeletedAt + association replace semantics
// during Delete via the Registered foreign-key constraint, but to keep
// behavior explicit we clear associations explicitly as well.
func (r *UserRepository) Delete(id uint) error {
	user, err := r.FindByID(id)
	if err != nil {
		return err
	}
	if user == nil {
		return nil
	}
	return r.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Model(user).Association("Roles").Clear(); err != nil {
			return err
		}
		return tx.Delete(user).Error
	})
}
