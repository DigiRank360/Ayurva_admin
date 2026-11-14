import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, FileCheck2, Plus, Save, ShieldCheck } from 'lucide-react';
import { adminAPI } from '@/lib/adminAPI';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

const ENUM_FIELDS = {
    attributionMode: ['FIRST_CLICK', 'LAST_CLICK', 'LOCKED'],
    dailyCapMode: ['RESERVE_ON_RECEIPT', 'COUNT_ON_APPROVAL'],
    renewalMode: ['EXTEND_ACTIVE', 'RESTART_EXPIRED'],
    qualifyingRenewalTier: ['ANY', 'SAME_TIER'],
    rewardWindowStartConvention: ['ACTIVATION_INSTANT', 'IST_DAY_START'],
    commissionBasePolicy: ['NET_COLLECTED', 'OFFER_PRICE', 'CUSTOM'],
    partialRefundMode: ['PRO_RATA', 'FULL_REVERSAL_ONLY'],
    selfReferralPolicy: ['REJECT_OWN_ACCOUNT', 'HOLD_RISK'],
};

const NUMBER_FIELDS = {
    attributionWindowDays: { label: 'Attribution window (days)', min: 1, max: 365, step: 1 },
    visitorUniquenessDays: { label: 'Visitor uniqueness window (days)', min: 1, max: 365, step: 1 },
    watchThresholdSeconds: { label: 'Video watch threshold (seconds)', min: 1, max: 86400, step: 1 },
    payoutMinimum: { label: 'Minimum payout amount', min: 0.01, step: 0.01 },
};

const TEXT_FIELDS = {
    payoutCurrency: 'Payout currency',
    affiliateAgreementVersion: 'Affiliate agreement version',
    termsVersion: 'Terms of service version',
    privacyVersion: 'Privacy notice version',
    supportConsentVersion: 'Support consent version',
    referralConsentVersion: 'Referral consent version',
    kycConsentVersion: 'KYC consent version',
};

const BOOLEAN_FIELDS = {
    featureEnabled: 'Open the affiliate programme after activation',
    requiresKycForPayout: 'Require approved KYC before payouts',
    requiresMakerChecker: 'Require maker-checker for payout operations',
};

const REQUIRED_FIELDS = [
    ...Object.keys(ENUM_FIELDS),
    ...Object.keys(NUMBER_FIELDS),
    ...Object.keys(TEXT_FIELDS).filter((field) => field !== 'payoutCurrency'),
];
const EMPTY_VERSIONS = [];

const EMPTY_VALUES = {
    featureEnabled: false,
    attributionWindowDays: '',
    attributionMode: '',
    visitorUniquenessDays: '',
    watchThresholdSeconds: '',
    dailyCapMode: '',
    renewalMode: '',
    qualifyingRenewalTier: '',
    rewardWindowStartConvention: '',
    commissionBasePolicy: '',
    partialRefundMode: '',
    payoutMinimum: '',
    payoutCurrency: 'INR',
    requiresKycForPayout: true,
    requiresMakerChecker: true,
    selfReferralPolicy: '',
    affiliateAgreementVersion: '',
    termsVersion: '',
    privacyVersion: '',
    supportConsentVersion: '',
    referralConsentVersion: '',
    kycConsentVersion: '',
    legalApprovalReferences: [],
};

const displayValue = (value) => value === null || value === undefined ? '' : String(value);

function mapConfig(config) {
    return Object.fromEntries(Object.keys(EMPTY_VALUES).map((field) => [
        field,
        field === 'legalApprovalReferences'
            ? (config?.[field] || []).join('\n')
            : field in BOOLEAN_FIELDS
                ? Boolean(config?.[field])
                : displayValue(config?.[field] ?? EMPTY_VALUES[field]),
    ]));
}

function missingFields(values) {
    return REQUIRED_FIELDS.filter((field) => !String(values[field] ?? '').trim());
}

const selectClass = 'h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm';

function Field({ label, children, help }) {
    return <label className="grid gap-1.5 text-sm font-medium text-gray-700">
        {label}
        {children}
        {help && <span className="text-xs font-normal text-gray-500">{help}</span>}
    </label>;
}

export default function AffiliateProgram() {
    const queryClient = useQueryClient();
    const [selectedId, setSelectedId] = useState('');
    const [draftForm, setDraftForm] = useState({ configId: '', values: EMPTY_VALUES, reason: '' });
    const [newDraftReason, setNewDraftReason] = useState('');
    const activeQuery = useQuery({ queryKey: ['affiliateActiveConfig'], queryFn: adminAPI.getAffiliateConfig });
    const versionsQuery = useQuery({ queryKey: ['affiliateConfigVersions'], queryFn: adminAPI.getAffiliateConfigVersions });
    const versions = versionsQuery.data ?? EMPTY_VERSIONS;
    const drafts = versions.filter((config) => config.status === 'DRAFT');
    const selectedDraft = drafts.find((config) => config._id === selectedId) || drafts[0] || null;
    const values = draftForm.configId === selectedDraft?._id ? draftForm.values : mapConfig(selectedDraft);
    const reason = draftForm.configId === selectedDraft?._id ? draftForm.reason : selectedDraft?.changeReason || '';
    const missing = missingFields(values);
    const references = values.legalApprovalReferences.split(/\r?\n|,/).map((value) => value.trim()).filter(Boolean);

    const invalidate = async () => {
        await Promise.all([
            queryClient.invalidateQueries({ queryKey: ['affiliateActiveConfig'] }),
            queryClient.invalidateQueries({ queryKey: ['affiliateConfigVersions'] }),
        ]);
    };

    const createDraft = useMutation({
        mutationFn: adminAPI.createAffiliateConfigDraft,
        onSuccess: async (created) => {
            setSelectedId(created._id);
            await invalidate();
        },
    });
    const saveDraft = useMutation({
        mutationFn: adminAPI.updateAffiliateConfigDraft,
        onSuccess: invalidate,
    });
    const activate = useMutation({
        mutationFn: adminAPI.activateAffiliateConfig,
        onSuccess: invalidate,
    });

    const setValue = (field, value) => setDraftForm({
        configId: selectedDraft?._id || '',
        values: { ...values, [field]: value },
        reason,
    });
    const setReason = (value) => setDraftForm({
        configId: selectedDraft?._id || '',
        values,
        reason: value,
    });
    const errors = [activeQuery.error, versionsQuery.error, createDraft.error, saveDraft.error, activate.error].filter(Boolean);
    const toPayload = () => Object.fromEntries(Object.entries(values)
        .filter(([field]) => field !== 'legalApprovalReferences')
        .map(([field, value]) => {
            if (field in ENUM_FIELDS) return [field, value || null];
            if (field in NUMBER_FIELDS) return [field, value === '' ? null : Number(value)];
            if (field in BOOLEAN_FIELDS) return [field, Boolean(value)];
            return [field, typeof value === 'string' ? value.trim() || null : value];
        }).concat([['legalApprovalReferences', references]]));

    const save = (event) => {
        event.preventDefault();
        if (!selectedDraft) return;
        saveDraft.mutate({
            id: selectedDraft._id,
            payload: { reason: reason.trim(), values: toPayload() },
        });
    };

    const activateDraft = () => {
        if (!selectedDraft || missing.length || !reason.trim() || references.length === 0) return;
        const opening = values.featureEnabled
            ? ' This will make affiliate enrollment available to customers after activation.'
            : ' This policy version will remain closed to new customer enrollment.';
        if (window.confirm(`Activate policy version ${selectedDraft.version}?${opening}`)) {
            activate.mutate(selectedDraft._id);
        }
    };

    return <div className="mx-auto max-w-7xl space-y-6 pb-10">
        <header>
            <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Affiliate programme operations</p>
            <h1 className="mt-1 text-3xl font-bold text-gray-900">Programme policy &amp; approval</h1>
            <p className="mt-2 max-w-3xl text-sm text-gray-600">Create a versioned policy draft, record the real approval references, review it, then activate it. Activation is the switch that enables or keeps closed customer enrollment.</p>
        </header>

        <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
                <CardHeader><CardTitle className="flex items-center gap-2 text-base"><ShieldCheck className="h-5 w-5 text-emerald-700" />Current active policy</CardTitle></CardHeader>
                <CardContent>
                    {activeQuery.isLoading ? <p className="text-sm text-gray-500">Checking active policy…</p>
                        : activeQuery.data ? <div className="flex flex-wrap items-center justify-between gap-3">
                            <div><p className="font-semibold text-gray-900">Version {activeQuery.data.version}</p><p className="mt-1 text-sm text-gray-600">Enrollment is {activeQuery.data.featureEnabled ? 'enabled' : 'closed'} · activated {activeQuery.data.activatedAt ? new Date(activeQuery.data.activatedAt).toLocaleString() : 'date unavailable'}</p></div>
                            <span className={`rounded-full px-3 py-1 text-xs font-bold ${activeQuery.data.featureEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{activeQuery.data.featureEnabled ? 'ACTIVE · OPEN' : 'ACTIVE · CLOSED'}</span>
                        </div>
                            : <p className="text-sm text-amber-800">No active policy exists. Affiliate applications remain closed until a complete, approved draft is activated.</p>}
                </CardContent>
            </Card>
            <Card>
                <CardHeader><CardTitle className="flex items-center gap-2 text-base"><FileCheck2 className="h-5 w-5 text-amber-700" />Approval sequence</CardTitle></CardHeader>
                <CardContent className="space-y-2 text-sm text-gray-600">
                    <p>1. Confirm business and legal policy decisions outside this screen.</p>
                    <p>2. Enter the approved values and actual approval references.</p>
                    <p>3. Save, review the draft, then activate with an MFA-verified admin account.</p>
                    <p className="border-t pt-2 text-xs text-amber-800">The server requires at least one approval reference, but cannot independently validate external approval documents. Never enter placeholder references.</p>
                </CardContent>
            </Card>
        </div>

        <Card>
            <CardHeader className="flex flex-wrap items-center justify-between gap-3">
                <div><CardTitle className="text-base">Versioned configuration drafts</CardTitle><p className="mt-1 text-sm text-gray-500">Only a complete draft can be activated. Creating or editing a draft does not change current enrollment.</p></div>
                <form className="flex flex-wrap gap-2" onSubmit={(event) => {
                    event.preventDefault();
                    if (newDraftReason.trim().length < 5) return;
                    createDraft.mutate({ reason: newDraftReason.trim() }, { onSuccess: () => setNewDraftReason('') });
                }}>
                    <Input required minLength={5} maxLength={500} className="w-64" value={newDraftReason} onChange={(event) => setNewDraftReason(event.target.value)} placeholder="Reason for new policy draft" aria-label="Reason for new policy draft" />
                    <Button type="submit" variant="outline" disabled={createDraft.isPending || newDraftReason.trim().length < 5}><Plus className="mr-2 h-4 w-4" />New draft</Button>
                </form>
            </CardHeader>
            <CardContent className="space-y-6">
                {versionsQuery.isLoading ? <p className="text-sm text-gray-500">Loading policy versions…</p> : drafts.length > 0 && <Field label="Select draft to edit">
                    <select className={selectClass} value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>
                        {drafts.map((draft) => <option value={draft._id} key={draft._id}>Version {draft.version} · {draft.changeReason || 'Draft'}</option>)}
                    </select>
                </Field>}

                {selectedDraft ? <form className="space-y-6" onSubmit={save}>
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                        <strong>Draft v{selectedDraft.version} is not live.</strong> Update all fields using formally approved rules. Confirm that agreement/terms/privacy versions identify the official customer-facing documents.
                    </div>
                    <section className="space-y-4">
                        <h2 className="font-semibold text-gray-900">Enrollment &amp; customer lifecycle</h2>
                        <label className="flex items-start gap-3 rounded-lg border border-gray-200 p-4 text-sm">
                            <input className="mt-1" type="checkbox" checked={Boolean(values.featureEnabled)} onChange={(event) => setValue('featureEnabled', event.target.checked)} />
                            <span><strong className="block text-gray-900">{BOOLEAN_FIELDS.featureEnabled}</strong><span className="text-gray-500">Keep this off while policies, approved packages, legal documents, or operations are not ready.</span></span>
                        </label>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {Object.entries(ENUM_FIELDS).map(([field, options]) => <Field label={field.replaceAll(/([A-Z])/g, ' $1').replace(/^./, (letter) => letter.toUpperCase())} key={field}>
                                <select required className={selectClass} value={values[field]} onChange={(event) => setValue(field, event.target.value)}>
                                    <option value="">Select an approved rule</option>
                                    {options.map((option) => <option value={option} key={option}>{option.replaceAll('_', ' ')}</option>)}
                                </select>
                            </Field>)}
                            {Object.entries(NUMBER_FIELDS).map(([field, spec]) => <Field label={spec.label} key={field}>
                                <Input required type="number" min={spec.min} max={spec.max} step={spec.step} value={values[field]} onChange={(event) => setValue(field, event.target.value)} />
                            </Field>)}
                            {Object.entries(TEXT_FIELDS).map(([field, label]) => <Field label={label} key={field}>
                                <Input required={field !== 'payoutCurrency'} maxLength={field === 'payoutCurrency' ? 3 : 80} value={values[field]} onChange={(event) => setValue(field, event.target.value)} />
                            </Field>)}
                        </div>
                    </section>

                    <section className="space-y-4">
                        <h2 className="font-semibold text-gray-900">Payout safeguards &amp; approval evidence</h2>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {Object.entries(BOOLEAN_FIELDS).filter(([field]) => field !== 'featureEnabled').map(([field, label]) => <label className="flex items-start gap-3 rounded-lg border border-gray-200 p-4 text-sm" key={field}>
                                <input className="mt-1" type="checkbox" checked={Boolean(values[field])} onChange={(event) => setValue(field, event.target.checked)} />
                                <span className="font-medium text-gray-800">{label}</span>
                            </label>)}
                        </div>
                        <Field label="Legal/finance approval reference(s)" help="Use genuine reference IDs or document references, one per line. The backend checks that this list is non-empty; it does not verify the external approvals.">
                            <textarea required minLength={5} rows={3} className="rounded-md border border-gray-300 p-3 text-sm" value={values.legalApprovalReferences} onChange={(event) => setValue('legalApprovalReferences', event.target.value)} placeholder="Enter approved ticket, signed document, or decision reference" />
                        </Field>
                        <Field label="Change reason" help="This reason is written to the audit log.">
                            <Input required minLength={5} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Describe the approved policy change" />
                        </Field>
                    </section>

                    {missing.length > 0 && <p className="text-sm text-amber-800" role="status">{missing.length} required setting(s) still need values before activation.</p>}
                    <div className="flex flex-wrap gap-3 border-t pt-4">
                        <Button type="submit" disabled={saveDraft.isPending || reason.trim().length < 5}><Save className="mr-2 h-4 w-4" />{saveDraft.isPending ? 'Saving…' : 'Save draft'}</Button>
                        <Button type="button" variant="outline" disabled={activate.isPending || saveDraft.isPending || missing.length > 0 || !reason.trim() || references.length === 0} onClick={activateDraft}><CheckCircle2 className="mr-2 h-4 w-4" />{activate.isPending ? 'Activating…' : 'Activate approved version'}</Button>
                    </div>
                </form> : !versionsQuery.isLoading && <div className="rounded-lg border border-dashed p-8 text-center">
                    <AlertTriangle className="mx-auto h-8 w-8 text-amber-600" />
                    <p className="mt-3 font-medium text-gray-900">No editable policy draft</p>
                    <p className="mt-1 text-sm text-gray-500">Create a draft to start. Existing active policy remains unchanged until activation.</p>
                </div>}
                {errors.map((error, index) => <p className="text-sm text-red-700" role="alert" key={`${error.message}-${index}`}>{error.response?.data?.message || error.message || 'Policy workflow failed.'}</p>)}
            </CardContent>
        </Card>

        <Card>
            <CardHeader><CardTitle className="text-base">Recent policy versions</CardTitle></CardHeader>
            <CardContent className="divide-y">
                {versions.length ? versions.map((config) => <div key={config._id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div><p className="font-medium text-gray-900">Version {config.version} · {config.changeReason}</p><p className="text-xs text-gray-500">{config.createdAt ? new Date(config.createdAt).toLocaleString() : ''}</p></div>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${config.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : config.status === 'DRAFT' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-700'}`}>{config.status}{config.status === 'ACTIVE' ? ` · ${config.featureEnabled ? 'OPEN' : 'CLOSED'}` : ''}</span>
                </div>) : <p className="text-sm text-gray-500">No configuration versions yet.</p>}
            </CardContent>
        </Card>
    </div>;
}
