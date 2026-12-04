import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BadgeIndianRupee, CheckCircle2 } from 'lucide-react';
import { adminAPI } from '@/lib/adminAPI';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

const initialForm = {
    packageCode: '',
    ratePercent: '',
    commissionBase: '',
    settlementDays: '',
    effectiveFrom: '',
    changeReason: '',
};

export default function AffiliateCommissionRules() {
    const queryClient = useQueryClient();
    const [form, setForm] = useState(initialForm);
    const rulesQuery = useQuery({ queryKey: ['affiliateCommissionRules'], queryFn: adminAPI.getAffiliateCommissionRules });
    const packagesQuery = useQuery({ queryKey: ['affiliatePackages'], queryFn: adminAPI.getAffiliatePackages });
    const createRule = useMutation({
        mutationFn: adminAPI.createAffiliateCommissionRule,
        onSuccess: async () => {
            setForm(initialForm);
            await queryClient.invalidateQueries({ queryKey: ['affiliateCommissionRules'] });
        },
    });
    const activateRule = useMutation({
        mutationFn: adminAPI.activateAffiliateCommissionRule,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['affiliateCommissionRules'] }),
    });
    const error = rulesQuery.error || packagesQuery.error || createRule.error || activateRule.error;

    const submit = (event) => {
        event.preventDefault();
        createRule.mutate({
            ...form,
            settlementDays: Number(form.settlementDays),
            effectiveFrom: form.effectiveFrom ? new Date(form.effectiveFrom).toISOString() : undefined,
        });
    };

    const rules = rulesQuery.data || [];
    const packageCodes = [...new Set((packagesQuery.data || []).map((item) => item.code))].sort();

    return <div className="mx-auto max-w-7xl space-y-6 pb-10">
        <header>
            <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Affiliate finance operations</p>
            <h1 className="mt-1 text-3xl font-bold text-gray-900">Commission rules</h1>
            <p className="mt-2 max-w-3xl text-sm text-gray-600">Create an inactive version using the formally approved commission rate and settlement period. The server requires the commission base to match the active programme policy. No rate is prefilled.</p>
        </header>

        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            <strong>Finance approval required.</strong> Enter only approved rates. Cite the approval/decision reference in the change reason; the system records the reason but does not independently verify external approval documents. Commission rules require an active affiliate policy configuration.
        </div>
        {error && <p role="alert" className="text-sm font-medium text-red-700">{error.response?.data?.message || error.message || 'Commission rule operation failed.'}</p>}

        <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-base"><BadgeIndianRupee className="h-5 w-5 text-emerald-700" />Create commission rule draft</CardTitle></CardHeader>
            <CardContent>
                <form className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" onSubmit={submit}>
                    <label className="grid gap-1 text-sm font-medium text-gray-700">Package tier
                        <select required className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm" value={form.packageCode} onChange={(event) => setForm({ ...form, packageCode: event.target.value })}><option value="">Select a package code</option>{packageCodes.map((code) => <option key={code} value={code}>{code}</option>)}</select>
                    </label>
                    <label className="grid gap-1 text-sm font-medium text-gray-700">Approved commission rate (%)
                        <Input required type="number" min="0" max="100" step="0.0001" value={form.ratePercent} onChange={(event) => setForm({ ...form, ratePercent: event.target.value })} placeholder="Enter approved rate" />
                    </label>
                    <label className="grid gap-1 text-sm font-medium text-gray-700">Commission base
                        <select required className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm" value={form.commissionBase} onChange={(event) => setForm({ ...form, commissionBase: event.target.value })}><option value="">Select base from approved policy</option><option value="NET_COLLECTED">Net collected</option><option value="OFFER_PRICE">Offer price</option><option value="CUSTOM">Custom</option></select>
                    </label>
                    <label className="grid gap-1 text-sm font-medium text-gray-700">Settlement delay (days)
                        <Input required type="number" min="0" max="365" step="1" value={form.settlementDays} onChange={(event) => setForm({ ...form, settlementDays: event.target.value })} />
                    </label>
                    <label className="grid gap-1 text-sm font-medium text-gray-700">Effective start (optional)
                        <Input type="datetime-local" value={form.effectiveFrom} onChange={(event) => setForm({ ...form, effectiveFrom: event.target.value })} />
                    </label>
                    <label className="grid gap-1 text-sm font-medium text-gray-700 sm:col-span-2 lg:col-span-1">Approved change reason/reference
                        <Input required minLength={5} maxLength={500} value={form.changeReason} onChange={(event) => setForm({ ...form, changeReason: event.target.value })} placeholder="Decision reference and reason" />
                    </label>
                    <div className="sm:col-span-2 lg:col-span-3"><Button type="submit" disabled={createRule.isPending}>{createRule.isPending ? 'Saving draft…' : 'Save inactive rule'}</Button></div>
                </form>
            </CardContent>
        </Card>

        <Card>
            <CardHeader><CardTitle className="text-base">Version history</CardTitle></CardHeader>
            <CardContent className="divide-y">
                {rulesQuery.isLoading ? <p className="py-4 text-sm text-gray-500">Loading commission rules…</p>
                    : rules.length ? rules.map((rule) => <article key={rule._id} className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
                        <div>
                            <div className="flex flex-wrap items-center gap-2"><strong className="text-gray-900">{rule.packageCode} · Version {rule.version}</strong><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${rule.active ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-700'}`}>{rule.active ? 'ACTIVE' : 'INACTIVE'}</span></div>
                            <p className="mt-1 text-sm text-gray-600">{rule.ratePercent?.$numberDecimal || rule.ratePercent}% · {rule.commissionBase.replaceAll('_', ' ')} · {rule.settlementDays} settlement day(s)</p>
                            <p className="mt-1 text-xs text-gray-500">Effective {rule.effectiveFrom ? new Date(rule.effectiveFrom).toLocaleString() : '—'} · {rule.changeReason}</p>
                        </div>
                        {!rule.active && <Button type="button" variant="outline" disabled={activateRule.isPending || (rule.effectiveFrom && new Date(rule.effectiveFrom) > new Date())} onClick={() => {
                            if (window.confirm(`Activate ${rule.packageCode} commission rule v${rule.version}? It will replace the active rule for this package tier.`)) activateRule.mutate(rule._id);
                        }}><CheckCircle2 className="mr-2 h-4 w-4" />Activate approved rule</Button>}
                    </article>) : <p className="py-4 text-sm text-gray-500">No commission rules configured. Commission calculation will remain unavailable until approved rules are activated.</p>}
            </CardContent>
        </Card>
    </div>;
}
