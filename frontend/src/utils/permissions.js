/**
 * Check if the given permissions array includes the requested permission.
 * @param {string[]} permissions  - permissions from AuthContext
 * @param {string}   permission   - permission to check e.g. 'users.create'
 */
export function hasPermission(permissions, permission) {
  return permissions.includes(permission)
}

/**
 * Check if any of the requested permissions exist.
 */
export function hasAnyPermission(permissions, list) {
  return list.some((p) => permissions.includes(p))
}

/**
 * Check if the user has a specific role.
 * @param {string[]} roles
 * @param {string}   role
 */
export function hasRole(roles, role) {
  return roles.includes(role)
}
