const ADMIN_ROLES = ['affiliate_manager', 'finance_operator', 'super_admin'];

export function hasAdminAccess(userData) {
    return Boolean(userData?.isAdmin) || (userData?.roles || []).some((role) => ADMIN_ROLES.includes(role));
}

export function getAdminLandingPath(userData) {
    if (userData?.isAdmin) return '/dashboard';
    const roles = new Set(userData?.roles || []);
    if (roles.has('affiliate_manager') || roles.has('super_admin')) return '/affiliate/program';
    if (roles.has('finance_operator')) return '/affiliate/commission-rules';
    return '/login';
}
