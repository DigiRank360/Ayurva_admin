import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BadgeIndianRupee, CheckCircle2, FileText, RefreshCw, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/useAuth';
import { adminAPI } from '@/lib/adminAPI';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const money = (amount) => new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
}).format(Number(amount?.$numberDecimal ?? amount) || 0);

const date = (value) => value ? new Date(value).toLocaleString() : '—';
const errorMessage = (error) => error?.response?.data?.message || error?.message || 'The requested operation failed.';

function QueuePager({ page, total, onChange }) {
    const pages = Math.max(1, Math.ceil((total || 0) / 25));
    return <div className="flex items-center justify-between border-t px-4 py-3 text-sm text-gray-600">
        <span>Page {page} of {pages} · {total || 0} records</span>
        <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</Button>
        </div>
    </div>;
}

function QueueMessage({ query, empty }) {
    if (query.isLoading) return <p className="p-6 text-sm text-gray-500">Loading queue…</p>;
    if (query.error) return <p role="alert" className="p-6 text-sm text-red-700">{errorMessage(query.error)}</p>;
    if (!(query.data?.items || []).length) return <p className="p-6 text-sm text-gray-500">{empty}</p>;
    return null;
}

export default function AffiliateOperations() {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const roles = new Set(user?.roles || []);
    const isAdmin = Boolean(user?.isAdmin);
    const canManage = isAdmin || roles.has('affiliate_manager') || roles.has('super_admin');
    const canFinance = isAdmin || roles.has('finance_operator') || roles.has('super_admin');
    const [kycPage, setKycPage] = useState(1);
    const [commissionPage, setCommissionPage] = useState(1);
    const [videoRewardPage, setVideoRewardPage] = useState(1);
    const [payoutPage, setPayoutPage] = useState(1);
    const [methodPage, setMethodPage] = useState(1);
    const [selectedKyc, setSelectedKyc] = useState('');
    const [reasons, setReasons] = useState({});
    const [references, setReferences] = useState({});
    const [downloadError, setDownloadError] = useState('');

    const kycQuery = useQuery({
        queryKey: ['affiliateKycQueue', kycPage],
        queryFn: () => adminAPI.getAffiliateKycQueue({ page: kycPage }),
        enabled: canFinance,
    });
    const kycDetailsQuery = useQuery({
        queryKey: ['affiliateKycApplication', selectedKyc],
        queryFn: () => adminAPI.getAffiliateKycApplication(selectedKyc),
        enabled: Boolean(selectedKyc) && canFinance,
    });
    const commissionQuery = useQuery({
        queryKey: ['affiliateCommissionQueue', commissionPage],
        queryFn: () => adminAPI.getAffiliateCommissionQueue({ page: commissionPage }),
        enabled: canManage || canFinance,
    });
    const videoRewardQuery = useQuery({
        queryKey: ['affiliateVideoRewardQueue', videoRewardPage],
        queryFn: () => adminAPI.getAffiliateVideoRewardQueue({ page: videoRewardPage }),
        enabled: canManage,
    });
    const payoutQuery = useQuery({
        queryKey: ['affiliatePayoutQueue', payoutPage],
        queryFn: () => adminAPI.getAffiliatePayoutQueue({ page: payoutPage }),
        enabled: canFinance,
    });
    const methodQuery = useQuery({
        queryKey: ['affiliatePayoutMethodQueue', methodPage],
        queryFn: () => adminAPI.getAffiliatePayoutMethodQueue({ page: methodPage }),
        enabled: canFinance,
    });

    const actionMutation = useMutation({
        mutationFn: async ({ action, ...params }) => {
            if (action === 'kyc') return adminAPI.reviewAffiliateKyc(params);
            if (action === 'commission') return adminAPI.reviewAffiliateCommission(params);
            if (action === 'video-reward') return adminAPI.reviewAffiliateVideoReward(params);
            if (action === 'payout-review') return adminAPI.reviewAffiliatePayout(params);
            if (action === 'payout-process') return adminAPI.processAffiliatePayout(params.payoutId);
            if (action === 'payout-settle') return adminAPI.settleAffiliatePayout(params);
            return adminAPI.reviewAffiliatePayoutMethod(params);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['affiliateKycQueue'] });
            queryClient.invalidateQueries({ queryKey: ['affiliateKycApplication'] });
            queryClient.invalidateQueries({ queryKey: ['affiliateCommissionQueue'] });
            queryClient.invalidateQueries({ queryKey: ['affiliateVideoRewardQueue'] });
            queryClient.invalidateQueries({ queryKey: ['affiliatePayoutQueue'] });
            queryClient.invalidateQueries({ queryKey: ['affiliatePayoutMethodQueue'] });
        },
    });

    const downloadDocument = async (document) => {
        try {
            const content = await adminAPI.downloadAffiliateKycDocument(document._id);
            const url = URL.createObjectURL(content);
            const link = window.document.createElement('a');
            link.href = url;
            link.download = document.originalName || 'affiliate-kyc-document';
            link.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            setDownloadError('');
        } catch (error) {
            setDownloadError(errorMessage(error));
        }
    };

    const setReason = (id, value) => setReasons((current) => ({ ...current, [id]: value }));
    const reasonInput = (id, placeholder = 'Decision reason (required for rejection/hold)') => (
        <input
            className="h-10 min-w-48 rounded-md border border-gray-300 px-3 text-sm"
            value={reasons[id] || ''}
            maxLength={500}
            onChange={(event) => setReason(id, event.target.value)}
            placeholder={placeholder}
            aria-label={`Decision reason for ${id}`}
        />
    );

    return <div className="mx-auto max-w-7xl space-y-6 pb-10">
        <header className="flex flex-wrap items-start justify-between gap-4">
            <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Affiliate operations</p>
                <h1 className="mt-1 text-3xl font-bold text-gray-900">Compliance &amp; finance queues</h1>
                <p className="mt-2 max-w-3xl text-sm text-gray-600">Review identity checks, eligible commissions, payout destinations and payout requests. Decisions are recorded through the existing audited backend workflows.</p>
            </div>
            <Button variant="outline" onClick={() => queryClient.invalidateQueries({ queryKey: ['affiliate'] })}>
                <RefreshCw className="mr-2 h-4 w-4" /> Refresh
            </Button>
        </header>

        {actionMutation.error && <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">{errorMessage(actionMutation.error)}</p>}
        {downloadError && <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">{downloadError}</p>}
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            <strong>Act only on reviewed evidence.</strong> A commission cannot be approved before its paid order is delivered and the configured settlement period has passed. A payout marked paid must have a verified bank/provider reference; this screen does not initiate a bank transfer.
        </div>

        {(canManage || canFinance) && <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-3 border-b">
                <CardTitle className="flex items-center gap-2 text-lg"><BadgeIndianRupee className="h-5 w-5 text-emerald-700" />Commission review</CardTitle>
                <Button variant="outline" size="sm" onClick={() => commissionQuery.refetch()}>Refresh queue</Button>
            </CardHeader>
            <CardContent className="p-0">
                <QueueMessage query={commissionQuery} empty="No commissions are waiting for review." />
                {(commissionQuery.data?.items || []).map((item) => {
                    const reason = (reasons[`commission-${item._id}`] || '').trim();
                    return <div key={item._id} className="grid gap-3 border-b p-4 lg:grid-cols-[1fr_auto] lg:items-center">
                        <div className="text-sm">
                            <p className="font-semibold">{item.affiliate?.affiliateId || 'Affiliate'} · {money(item.amount)}</p>
                            <p className="mt-1 text-gray-500">Status {item.status?.replaceAll('_', ' ')} · Order {item.order || '—'} · Created {date(item.createdAt)}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            {reasonInput(`commission-${item._id}`)}
                            {item.status === 'PENDING' && <>
                                <Button size="sm" disabled={actionMutation.isPending} onClick={() => actionMutation.mutate({ action: 'commission', commissionId: item._id, payload: { decision: 'APPROVED' } })}>Approve</Button>
                                <Button size="sm" variant="outline" disabled={reason.length < 5 || actionMutation.isPending} onClick={() => actionMutation.mutate({ action: 'commission', commissionId: item._id, payload: { decision: 'ON_HOLD', reason } })}>Hold</Button>
                            </>}
                            {item.status === 'APPROVED' && <Button size="sm" disabled={actionMutation.isPending} onClick={() => actionMutation.mutate({ action: 'commission', commissionId: item._id, payload: { decision: 'PAYABLE' } })}>Mark payable</Button>}
                        </div>
                    </div>;
                })}
                {!commissionQuery.isLoading && !commissionQuery.error && <QueuePager page={commissionPage} total={commissionQuery.data?.total} onChange={setCommissionPage} />}
            </CardContent>
        </Card>}

        {canManage && <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-3 border-b">
                <CardTitle className="flex items-center gap-2 text-lg"><BadgeIndianRupee className="h-5 w-5 text-emerald-700" />Video campaign rewards</CardTitle>
                <Button variant="outline" size="sm" onClick={() => videoRewardQuery.refetch()}>Refresh queue</Button>
            </CardHeader>
            <CardContent className="p-0">
                <QueueMessage query={videoRewardQuery} empty="No new-video campaign rewards are waiting for review." />
                {(videoRewardQuery.data?.items || []).map((item) => {
                    const reason = (reasons[`video-reward-${item._id}`] || '').trim();
                    return <div key={item._id} className="grid gap-3 border-b p-4 lg:grid-cols-[1fr_auto] lg:items-center">
                        <div className="text-sm">
                            <p className="font-semibold">{item.affiliate?.affiliateId || 'Affiliate'} · {item.videoCampaign?.name || 'Video campaign'} · {money(item.rewardAmount)}</p>
                            <p className="mt-1 text-gray-500">Watch {item.watchSeconds || 0}s · Submitted {date(item.eventAt)}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            {reasonInput(`video-reward-${item._id}`, 'Rejection reason (required)')}
                            <Button size="sm" disabled={actionMutation.isPending} onClick={() => actionMutation.mutate({ action: 'video-reward', eventId: item._id, payload: { decision: 'APPROVED' } })}>Approve reward</Button>
                            <Button size="sm" variant="destructive" disabled={reason.length < 5 || actionMutation.isPending} onClick={() => actionMutation.mutate({ action: 'video-reward', eventId: item._id, payload: { decision: 'REJECTED', reason } })}>Reject</Button>
                        </div>
                    </div>;
                })}
                {!videoRewardQuery.isLoading && !videoRewardQuery.error && <QueuePager page={videoRewardPage} total={videoRewardQuery.data?.total} onChange={setVideoRewardPage} />}
            </CardContent>
        </Card>}

        {canFinance && <>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-3 border-b">
                    <CardTitle className="flex items-center gap-2 text-lg"><ShieldCheck className="h-5 w-5 text-emerald-700" />Affiliate KYC</CardTitle>
                    <Button variant="outline" size="sm" onClick={() => kycQuery.refetch()}>Refresh queue</Button>
                </CardHeader>
                <CardContent className="p-0">
                    <QueueMessage query={kycQuery} empty="No submitted affiliate KYC applications need review." />
                    {(kycQuery.data?.items || []).map((item) => {
                        const reason = (reasons[`kyc-${item._id}`] || '').trim();
                        const details = kycDetailsQuery.data?._id === item._id ? kycDetailsQuery.data : null;
                        return <div key={item._id} className="border-b p-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="text-sm">
                                    <p className="font-semibold">Affiliate {item.affiliate?.affiliateId || item.affiliate?._id || '—'} · KYC v{item.version || '—'}</p>
                                    <p className="mt-1 text-gray-500">Status {item.status} · Submitted {date(item.submittedAt)}</p>
                                </div>
                                <Button variant="outline" size="sm" onClick={() => setSelectedKyc(selectedKyc === item._id ? '' : item._id)}>
                                    <FileText className="mr-2 h-4 w-4" />{selectedKyc === item._id ? 'Hide documents' : 'Review documents'}
                                </Button>
                            </div>
                            {selectedKyc === item._id && <div className="mt-3 rounded-md bg-gray-50 p-3 text-sm">
                                {kycDetailsQuery.isLoading && <p>Loading document list…</p>}
                                {kycDetailsQuery.error && <p role="alert" className="text-red-700">{errorMessage(kycDetailsQuery.error)}</p>}
                                {details && (details.documents || []).length === 0 && <p className="text-gray-500">No documents are attached to this application.</p>}
                                {details?.documents?.map((document) => <div key={document._id} className="flex flex-wrap items-center justify-between gap-2 border-b py-2 last:border-b-0">
                                    <span>{document.type} · {document.originalName} · {document.mimeType}</span>
                                    <Button size="sm" variant="outline" onClick={() => downloadDocument(document)}>Download securely</Button>
                                </div>)}
                            </div>}
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                                {reasonInput(`kyc-${item._id}`)}
                                <Button size="sm" disabled={actionMutation.isPending} onClick={() => actionMutation.mutate({ action: 'kyc', applicationId: item._id, payload: { decision: 'APPROVED' } })}>
                                    <CheckCircle2 className="mr-2 h-4 w-4" />Approve KYC
                                </Button>
                                <Button size="sm" variant="destructive" disabled={reason.length < 5 || actionMutation.isPending} onClick={() => actionMutation.mutate({ action: 'kyc', applicationId: item._id, payload: { decision: 'REJECTED', reason } })}>Reject with reason</Button>
                            </div>
                        </div>;
                    })}
                    {!kycQuery.isLoading && !kycQuery.error && <QueuePager page={kycPage} total={kycQuery.data?.total} onChange={setKycPage} />}
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-3 border-b">
                    <CardTitle className="flex items-center gap-2 text-lg"><BadgeIndianRupee className="h-5 w-5 text-emerald-700" />Payout destinations</CardTitle>
                    <Button variant="outline" size="sm" onClick={() => methodQuery.refetch()}>Refresh queue</Button>
                </CardHeader>
                <CardContent className="p-0">
                    <QueueMessage query={methodQuery} empty="No payout destinations are awaiting verification." />
                    {(methodQuery.data?.items || []).map((item) => {
                        const reason = (reasons[`method-${item._id}`] || '').trim();
                        return <div key={item._id} className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
                            <div className="text-sm">
                                <p className="font-semibold">{item.affiliate?.affiliateId || 'Affiliate'} · {item.method} · {item.holderName}</p>
                                <p className="mt-1 text-gray-500">Destination ending {item.destinationLastFour || '—'} · Submitted {date(item.createdAt)}</p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {reasonInput(`method-${item._id}`)}
                                <Button size="sm" disabled={actionMutation.isPending} onClick={() => actionMutation.mutate({ action: 'method', methodId: item._id, payload: { decision: 'VERIFIED' } })}>Verify</Button>
                                <Button size="sm" variant="destructive" disabled={reason.length < 5 || actionMutation.isPending} onClick={() => actionMutation.mutate({ action: 'method', methodId: item._id, payload: { decision: 'REJECTED', reason } })}>Reject</Button>
                            </div>
                        </div>;
                    })}
                    {!methodQuery.isLoading && !methodQuery.error && <QueuePager page={methodPage} total={methodQuery.data?.total} onChange={setMethodPage} />}
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-3 border-b">
                    <CardTitle className="flex items-center gap-2 text-lg"><BadgeIndianRupee className="h-5 w-5 text-emerald-700" />Payout requests</CardTitle>
                    <Button variant="outline" size="sm" onClick={() => payoutQuery.refetch()}>Refresh queue</Button>
                </CardHeader>
                <CardContent className="p-0">
                    <QueueMessage query={payoutQuery} empty="No affiliate payout requests are awaiting processing." />
                    {(payoutQuery.data?.items || []).map((item) => {
                        const reason = (reasons[`payout-${item._id}`] || '').trim();
                        const reference = (references[item._id] || '').trim();
                        return <div key={item._id} className="grid gap-3 border-b p-4 xl:grid-cols-[1fr_auto] xl:items-center">
                            <div className="text-sm">
                                <p className="font-semibold">{item.affiliate?.affiliateId || 'Affiliate'} · {money(item.amount)} · {item.status}</p>
                                <p className="mt-1 text-gray-500">{item.method?.method || item.methodSnapshot?.method || 'Destination'} ending {item.method?.destinationLastFour || '—'} · Requested {date(item.requestedAt)}</p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                {item.status === 'REQUESTED' && <>
                                    {reasonInput(`payout-${item._id}`)}
                                    <Button size="sm" disabled={actionMutation.isPending} onClick={() => actionMutation.mutate({ action: 'payout-review', payoutId: item._id, payload: { decision: 'APPROVED' } })}>Approve request</Button>
                                    <Button size="sm" variant="destructive" disabled={reason.length < 5 || actionMutation.isPending} onClick={() => actionMutation.mutate({ action: 'payout-review', payoutId: item._id, payload: { decision: 'REJECTED', reason } })}>Reject</Button>
                                </>}
                                {item.status === 'APPROVED' && <Button size="sm" disabled={actionMutation.isPending} onClick={() => actionMutation.mutate({ action: 'payout-process', payoutId: item._id })}>Mark processing</Button>}
                                {item.status === 'PROCESSING' && <>
                                    <input className="h-10 min-w-44 rounded-md border border-gray-300 px-3 text-sm" value={references[item._id] || ''} maxLength={120} onChange={(event) => setReferences((current) => ({ ...current, [item._id]: event.target.value }))} placeholder="Bank UTR / provider reference" aria-label="Bank UTR or provider reference" />
                                    {reasonInput(`payout-${item._id}`, 'Failure reason if transfer failed')}
                                    <Button size="sm" disabled={reference.length < 4 || actionMutation.isPending} onClick={() => actionMutation.mutate({ action: 'payout-settle', payoutId: item._id, payload: { decision: 'PAID', providerReference: reference } })}>Confirm paid</Button>
                                    <Button size="sm" variant="destructive" disabled={reason.length < 5 || actionMutation.isPending} onClick={() => actionMutation.mutate({ action: 'payout-settle', payoutId: item._id, payload: { decision: 'FAILED', reason } })}>Mark failed</Button>
                                </>}
                            </div>
                        </div>;
                    })}
                    {!payoutQuery.isLoading && !payoutQuery.error && <QueuePager page={payoutPage} total={payoutQuery.data?.total} onChange={setPayoutPage} />}
                </CardContent>
            </Card>
        </>}
    </div>;
}
