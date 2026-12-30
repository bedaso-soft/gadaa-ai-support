export const ROLE_PERMISSIONS = {
  owner: new Set([
    "dashboard.view",
    "leads.view",
    "leads.update",
    "conversations.view",
    "system.view",
    "settings.view",
    "settings.manage",
    "admins.view",
    "admins.manage",
    "account.manage",
  ]),
  admin: new Set([
    "dashboard.view",
    "leads.view",
    "leads.update",
    "conversations.view",
    "system.view",
    "settings.view",
    "account.manage",
  ]),
  support: new Set([
    "dashboard.view",
    "leads.view",
    "leads.update",
    "conversations.view",
    "account.manage",
  ]),
};

export function hasPermission(role, permission) {
  if (!role || !permission) return false;
  const set = ROLE_PERMISSIONS[role];
  if (!set) return false;
  return set.has(permission);
}

export function isValidRole(role) {
  return role === "owner" || role === "admin" || role === "support";
}

export const ROLE_DESCRIPTIONS = {
  owner:
    "Full access including settings, system status, administrator invitations, role updates, and account deactivation.",
  admin:
    "View dashboard, manage leads, inspect conversations, view system status, and view settings.",
  support:
    "View customer leads, inspect conversations, and update lead statuses. No settings or administrator management.",
};
