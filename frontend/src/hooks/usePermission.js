import { useAuth } from '../context/AuthContext'

/**
 * Hook to check if the current user has a given permission or role.
 *
 * Usage:
 *   const { can, hasRole, canAny, canAll } = usePermission()
 *   can('team.view')           → boolean
 *   hasRole('admin')           → boolean
 *   canAny(['team.view','team.create'])  → true if user has at least one
 *   canAll(['team.view','team.edit'])    → true only if user has all
 */
export function usePermission() {
  const { permissions, roles } = useAuth()

  const can = (permission) => {
    if (!permission) return true
    return permissions.includes(permission)
  }

  const hasRole = (role) => {
    return roles.includes(role)
  }

  const canAny = (permissionList = []) => {
    return permissionList.some((p) => permissions.includes(p))
  }

  const canAll = (permissionList = []) => {
    return permissionList.every((p) => permissions.includes(p))
  }

  return { can, hasRole, canAny, canAll }
}