import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, RefreshCw, ShieldAlert } from 'lucide-react';
import { adminAPI } from '@/lib/adminAPI';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const decisions = [
    { value: 'CLEAR', label: 'Approve applicant' },
    { value: 'REVIEW', label: 'Keep under review' },
    { value: 'BLOCKED', label: 'Block affiliate' },
];

export default function AffiliateRiskReview() {
    const queryClient = useQueryClient();
    const [reasons, setReasons] = useState({});
    const queueQuery = useQuery({
        queryKey: ['affiliateRiskQueue'],
        queryFn: adminAPI.getAffiliateRiskQueue,
        refetchInterval: 15000,
    });
    const reviewMutation = useMutation({
        mutationFn: adminAPI.reviewAffiliateRisk,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['affiliateRiskQueue'] }),
    });
    const profiles = queueQuery.data || [];

    return <div className="mx-auto max-w-7xl space-y-6 pb-10">
        <header className="flex flex-wrap items-start justify-between gap-4">
            <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Affiliate operations</p>
                <h1 className="mt-1 text-3xl font-bold text-gray-900">Affiliate applications</h1>
                <p className="mt-2 max-w-3xl text-sm text-gray-600">Approve an application to show active packages in the applicant’s dashboard. They must still purchase a package to activate referrals.</p>
            </div>
            <Button type="button" variant="outline" disabled={queueQuery.isFetching} onClick={() => queueQuery.refetch()}>
                <RefreshCw className={`mr-2 h-4 w-4 ${queueQuery.isFetching ? 'animate-spin' : ''}`} />
                Refresh
            </Button>
        </header>

        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            Review the applicant details and enter a reason for each decision. Applicants who are kept under review or blocked cannot purchase a package.
        </div>
        {(queueQuery.error || reviewMutation.error) && <p role="alert" className="text-sm font-medium text-red-700">{queueQuery.error?.response?.data?.message || reviewMutation.error?.response?.data?.message || 'Affiliate review failed.'}</p>}
        {queueQuery.isLoading ? <p className="py-12 text-center text-sm text-gray-500">Loading affiliate review queue…</p>
            : profiles.length === 0 ? <Card><CardContent className="py-12 text-center text-sm text-gray-500">No affiliate profiles currently require risk review.</CardContent></Card>
                : <div className="grid gap-4">{profiles.map((profile) => {
                    const reason = reasons[profile._id] || '';
                const needsResubmission = profile.status === 'DRAFT'
                    || !profile.affiliateId
                    || !profile.referralCode
                    || !profile.phoneVerifiedAt
                    || ['legalName', 'dateOfBirth'].some((field) => !profile.profile?.[field]);
                    return <Card key={profile._id} className="border-gray-200 shadow-sm">
                        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4 border-b bg-white">
                            <div><CardTitle className="flex items-center gap-2 text-base"><ShieldAlert className="h-5 w-5 text-amber-700" />{profile.profile?.legalName || profile.user?.name || 'Affiliate applicant'}</CardTitle>
                                <p className="mt-1 text-sm text-gray-500">{profile.user?.email || 'No email'} · Affiliate ID {profile.affiliateId} · {profile.packageTier || 'Package not selected'}</p>
                            </div>
                            <Badge variant={profile.riskStatus === 'CLEAR' ? 'success' : profile.riskStatus === 'BLOCKED' ? 'destructive' : 'warning'}>{profile.riskStatus.replaceAll('_', ' ')}</Badge>
                        </CardHeader>
                        <CardContent className="space-y-4 pt-4">
                            {needsResubmission && <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">This saved application is incomplete. Ask the applicant to resubmit their details before making a decision.</p>}
                            <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                                <div><span className="text-gray-500">Phone</span><p className="font-medium">{profile.user?.phone || '—'}</p></div>
                                <div><span className="text-gray-500">Date of birth</span><p className="font-medium">{profile.profile?.dateOfBirth ? new Date(profile.profile.dateOfBirth).toLocaleDateString() : '—'}</p></div>
                                <div><span className="text-gray-500">Shipping address</span><p className="font-medium">Collected at package purchase</p></div>
                                <div><span className="text-gray-500">Affiliate status</span><p className="font-medium">{profile.status?.replaceAll('_', ' ') || '—'}</p></div>
                                <div><span className="text-gray-500">Submitted</span><p className="font-medium">{profile.createdAt ? new Date(profile.createdAt).toLocaleString() : '—'}</p></div>
                                <div><span className="text-gray-500">Current review note</span><p className="font-medium">{profile.statusReason || 'No note'}</p></div>
                            </div>
                            <div className="grid gap-3 border-t pt-4 lg:grid-cols-[1fr_auto_auto_auto] lg:items-end">
                                <label className="grid gap-1 text-sm font-medium text-gray-700">Decision reason
                                    <input className="h-10 rounded-md border border-gray-300 px-3 text-sm" required minLength={5} maxLength={500} value={reason} onChange={(event) => setReasons((current) => ({ ...current, [profile._id]: event.target.value }))} placeholder="Record the basis for this decision" />
                                </label>
                                {decisions.map(({ value, label }) => <Button key={value} type="button" variant={value === 'BLOCKED' ? 'destructive' : 'outline'} disabled={needsResubmission || reviewMutation.isPending || reason.trim().length < 5} onClick={() => reviewMutation.mutate({ profileId: profile._id, payload: { decision: value, reason: reason.trim() } })}>
                                    {value === 'CLEAR' && <CheckCircle2 className="mr-2 h-4 w-4" />}{label}
                                </Button>)}
                            </div>
                        </CardContent>
                    </Card>;
                })}</div>}
    </div>;
}
