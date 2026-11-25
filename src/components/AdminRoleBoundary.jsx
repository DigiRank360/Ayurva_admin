import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/useAuth';
import { getAdminLandingPath } from '@/lib/adminAccess';

export default function AdminRoleBoundary({ children }) {
    const { user } = useAuth();
    const location = useLocation();

    if (user?.isAdmin) return children;

    const roles = new Set(user?.roles || []);
    const path = location.pathname;
    const affiliateManager = roles.has('affiliate_manager') || roles.has('super_admin');
    const financeOperator = roles.has('finance_operator') || roles.has('super_admin');
    const hasAccess = (path.startsWith('/affiliate/commission-rules') && financeOperator)
        || (path.startsWith('/affiliate/operations') && (affiliateManager || financeOperator))
        || (['/affiliate/program', '/affiliate/packages', '/affiliate/reviews', '/affiliate/videos'].some((prefix) => path.startsWith(prefix)) && affiliateManager);

    if (hasAccess) return children;

    return <section className="mx-auto mt-12 max-w-xl rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-950" role="alert">
        <h1 className="text-xl font-semibold">This admin area is not available to your role</h1>
        <p className="mt-2 text-sm">Your account can use its assigned affiliate or finance workspace. Other admin areas require additional permissions.</p>
        <Link className="mt-4 inline-block font-semibold underline" to={getAdminLandingPath(user)}>Open your authorized workspace</Link>
    </section>;
}
