import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, PackagePlus, Plus, Save, Trash2 } from 'lucide-react';
import { adminAPI } from '@/lib/adminAPI';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';

const initialForm = {
    code: '',
    name: '',
    durationMonths: '',
    mrp: '',
    offerPrice: '',
    stock: '',
    videoReward: '',
    dailyReferralCap: '',
    rewardWindowDays: '',
    doctorSessionsPerMonth: '',
    effectiveFrom: '',
    changeReason: '',
};

const newItem = () => ({ name: '', quantity: '', unitPrice: '' });
const generatePackageCode = () => {
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(12));
    return `PKG-${Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
};
const inr = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(value || 0));

const toDecimal = (value) => {
    if (!value) return 0;
    if (typeof value === 'number') return value;
    if (typeof value === 'string') return parseFloat(value);
    if (value?.$numberDecimal) return parseFloat(value.$numberDecimal);
    return 0;
};
export default function AffiliatePackages() {
    const queryClient = useQueryClient();
    const { toast } = useToast();
    const [form, setForm] = useState(initialForm);
    const [newPackageCode, setNewPackageCode] = useState(generatePackageCode);
    const [items, setItems] = useState([newItem()]);
    const [deactivation, setDeactivation] = useState({ packageId: '', reason: '' });
    const [stockAdjustment, setStockAdjustment] = useState({ packageId: '', quantity: '', reason: '' });
    const { data: packages = [], isLoading, error: packagesError } = useQuery({
        queryKey: ['affiliatePackages'],
        queryFn: adminAPI.getAffiliatePackages,
    });
    const packageCodes = [...new Set(packages.map((item) => item.code))];
    const allocatedPaise = items.reduce((total, item) => {
        const price = Number(item.unitPrice);
        const quantity = Number(item.quantity);
        return total + (item.unitPrice !== '' && Number.isFinite(price) && Number.isInteger(quantity) ? Math.round(price * 100) * quantity : 0);
    }, 0);
    const createDraft = useMutation({
        mutationFn: adminAPI.createAffiliatePackageDraft,
        onSuccess: (created) => {
            queryClient.invalidateQueries({ queryKey: ['affiliatePackages'] });
            toast({ title: 'Draft created', description: `Package ${created.code} is saved as a draft and is not publicly available.` });
            setForm(initialForm);
            setItems([newItem()]);
            setNewPackageCode(generatePackageCode());
        },
        onError: (error) => toast({
            title: 'Could not create package draft',
            description: error.response?.data?.message || error.message || 'Please try again.',
            variant: 'destructive',
        }),
    });
    const activatePackage = useMutation({
        mutationFn: adminAPI.activateAffiliatePackage,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['affiliatePackages'] });
            toast({ title: 'Package activated', description: 'This version is now available to approved applicants.' });
        },
        onError: (error) => toast({
            title: 'Could not activate package',
            description: error.response?.data?.message || error.message || 'Please try again.',
            variant: 'destructive',
        }),
    });
    const deactivatePackage = useMutation({
        mutationFn: ({ packageId, reason }) => adminAPI.deactivateAffiliatePackage(packageId, reason),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['affiliatePackages'] });
            setDeactivation({ packageId: '', reason: '' });
            toast({ title: 'Package deactivated', description: 'It is no longer available for new purchases.' });
        },
        onError: (error) => toast({
            title: 'Could not deactivate package',
            description: error.response?.data?.message || error.message || 'Please try again.',
            variant: 'destructive',
        }),
    });
    const adjustStock = useMutation({
        mutationFn: ({ packageId, quantity, reason }) => adminAPI.adjustAffiliatePackageStock(packageId, Number(quantity), reason),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['affiliatePackages'] });
            setStockAdjustment({ packageId: '', quantity: '', reason: '' });
            toast({ title: 'Package stock updated' });
        },
        onError: (error) => toast({
            title: 'Could not update package stock',
            description: error.response?.data?.message || error.message || 'Please try again.',
            variant: 'destructive',
        }),
    });

    const updateForm = (field, value) => setForm((current) => ({ ...current, [field]: value }));

    const submit = (event) => {
        event.preventDefault();
        const names = items.map((item) => item.name.trim().toLowerCase());
        if (!items.length || names.some((name) => !name)) {
            toast({ title: 'Package contents required', description: 'Enter the name of each product.', variant: 'destructive' });
            return;
        }
        if (new Set(names).size !== names.length) {
            toast({ title: 'Duplicate product', description: 'Each product may appear only once; update its quantity instead.', variant: 'destructive' });
            return;
        }
        if (allocatedPaise !== Math.round(Number(form.offerPrice) * 100)) {
            toast({ title: 'Price allocation does not match', description: 'Product unit prices multiplied by quantities must equal the package offer price.', variant: 'destructive' });
            return;
        }
        createDraft.mutate({
            ...form,
            code: form.code || newPackageCode,
            newPackage: !form.code,
            durationMonths: Number(form.durationMonths),
            mrp: form.mrp,
            videoReward: form.videoReward,
            dailyReferralCap: Number(form.dailyReferralCap),
            rewardWindowDays: Number(form.rewardWindowDays),
            doctorSessionsPerMonth: Number(form.doctorSessionsPerMonth),
            effectiveFrom: form.effectiveFrom ? new Date(form.effectiveFrom).toISOString() : undefined,
            stock: Number(form.stock),
            items: items.map((item) => ({ name: item.name.trim(), quantity: Number(item.quantity), unitPrice: item.unitPrice })),
        });
    };

    return (
        <div className="mx-auto min-w-0 max-w-7xl space-y-6">
            <header>
                <h1 className="text-2xl font-bold text-gray-900">Affiliate Packages</h1>
                <p className="mt-1 text-sm text-gray-500">Create affiliate packages with your own products and quantities.</p>
            </header>

            <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                <p>Packages start as drafts. Activate a version when it is ready; approved applicants will then see it in their Affiliate dashboard. Deactivation stops new purchases without changing existing orders.</p>
            </div>

            <section className="min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-7">
                <div className="mb-5 flex items-center gap-3">
                    <span className="rounded-lg bg-emerald-50 p-2 text-emerald-700"><PackagePlus size={19} /></span>
                    <div><h2 className="font-semibold text-gray-900">Create package draft</h2><p className="text-xs text-gray-500">Enter your package details and allocate its price across the included products.</p></div>
                </div>
                <form className="space-y-5" onSubmit={submit}>
                    <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <div className="grid min-w-0 gap-1 text-sm font-medium text-gray-700">
                            <label className="grid min-w-0 gap-1">Package ID (code)
                                <select className="h-10 w-full min-w-0 rounded-md border border-gray-300 bg-white px-3 text-sm" value={form.code || newPackageCode} onChange={(event) => updateForm('code', event.target.value === newPackageCode ? '' : event.target.value)}>
                                    <option value={newPackageCode}>New: {newPackageCode}</option>
                                    {packageCodes.map((code) => <option key={code} value={code}>New version of {code}</option>)}
                                </select>
                            </label>
                            <span className="break-all text-xs font-normal text-gray-500">New ID: {newPackageCode}. Select an existing code only to create a new version.</span>
                            <Button type="button" variant="outline" size="sm" className="w-full sm:w-fit" onClick={() => { setNewPackageCode(generatePackageCode()); updateForm('code', ''); }}>Generate another ID</Button>
                        </div>
                        <label className="grid min-w-0 gap-1 text-sm font-medium text-gray-700">Display name
                            <Input required maxLength={80} placeholder="Enter package name" value={form.name} onChange={(event) => updateForm('name', event.target.value)} />
                        </label>
                        <label className="grid min-w-0 gap-1 text-sm font-medium text-gray-700">Duration (months)
                            <Input required type="number" min="1" max="36" step="1" placeholder="Enter duration" value={form.durationMonths} onChange={(event) => updateForm('durationMonths', event.target.value)} />
                        </label>
                        <label className="grid min-w-0 gap-1 text-sm font-medium text-gray-700">Displayed MRP (INR)
                            <Input required type="number" min={form.offerPrice || '0.01'} step="0.01" placeholder="Enter MRP" value={form.mrp} onChange={(event) => updateForm('mrp', event.target.value)} />
                        </label>
                        <label className="grid min-w-0 gap-1 text-sm font-medium text-gray-700">Package offer price (INR)
                            <Input required type="number" min="0.01" step="0.01" placeholder="Enter offer price" value={form.offerPrice} onChange={(event) => updateForm('offerPrice', event.target.value)} />
                        </label>
                        <label className="grid min-w-0 gap-1 text-sm font-medium text-gray-700">Available package stock
                            <Input required type="number" min="0" step="1" placeholder="Enter available stock" value={form.stock} onChange={(event) => updateForm('stock', event.target.value)} />
                        </label>
                        <label className="grid min-w-0 gap-1 text-sm font-medium text-gray-700">Video reward setting (INR)
                            <Input required type="number" min="0" step="0.01" placeholder="Enter video reward" value={form.videoReward} onChange={(event) => updateForm('videoReward', event.target.value)} />
                        </label>
                        <label className="grid min-w-0 gap-1 text-sm font-medium text-gray-700">Daily referral cap
                            <Input required type="number" min="0" max="1000" step="1" placeholder="Enter daily limit" value={form.dailyReferralCap} onChange={(event) => updateForm('dailyReferralCap', event.target.value)} />
                        </label>
                        <label className="grid min-w-0 gap-1 text-sm font-medium text-gray-700">Reward window (days)
                            <Input required type="number" min="1" max="3650" step="1" placeholder="Enter number of days" value={form.rewardWindowDays} onChange={(event) => updateForm('rewardWindowDays', event.target.value)} />
                        </label>
                        <label className="grid min-w-0 gap-1 text-sm font-medium text-gray-700">Doctor sessions per month
                            <Input required type="number" min="0" max="100" step="1" placeholder="Enter sessions per month" value={form.doctorSessionsPerMonth} onChange={(event) => updateForm('doctorSessionsPerMonth', event.target.value)} />
                        </label>
                    </div>

                    <div className="min-w-0 space-y-3 rounded-lg border border-gray-200 p-3 sm:p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div><h3 className="font-semibold text-gray-900">Included products</h3><p className="text-xs text-gray-500">Enter names and package-specific unit prices. Prices multiplied by quantities must equal the offer price.</p><p className="text-xs text-amber-700">Returns for manual package products are not supported by the current refund workflow.</p></div>
                            <Button type="button" variant="outline" size="sm" className="w-full sm:w-auto" disabled={items.length >= 50} onClick={() => setItems((current) => [...current, newItem()])}><Plus size={15} className="mr-1" /> Add product</Button>
                        </div>
                        {items.map((item, index) => (
                            <div className="grid min-w-0 gap-3 rounded-md border border-gray-100 p-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,120px)_minmax(0,160px)_auto] lg:items-end lg:border-0 lg:p-0" key={index}>
                                <label className="grid min-w-0 gap-1 text-sm font-medium text-gray-700 sm:col-span-2 lg:col-span-1">Product name
                                    <Input required maxLength={160} placeholder="Enter product name" value={item.name} onChange={(event) => setItems((current) => current.map((entry, row) => row === index ? { ...entry, name: event.target.value } : entry))} />
                                </label>
                                <label className="grid min-w-0 gap-1 text-sm font-medium text-gray-700">Quantity
                                    <Input required type="number" min="1" max="100" step="1" placeholder="Enter quantity" value={item.quantity} onChange={(event) => setItems((current) => current.map((entry, row) => row === index ? { ...entry, quantity: event.target.value } : entry))} />
                                </label>
                                <label className="grid min-w-0 gap-1 text-sm font-medium text-gray-700">Price per unit (INR)
                                    <Input required type="number" min="0" step="0.01" placeholder="Enter unit price" value={item.unitPrice} onChange={(event) => setItems((current) => current.map((entry, row) => row === index ? { ...entry, unitPrice: event.target.value } : entry))} />
                                </label>
                                <Button type="button" variant="ghost" aria-label={`Remove product ${index + 1}`} disabled={items.length === 1} className="w-full text-red-600 sm:col-span-2 lg:col-span-1 lg:w-auto" onClick={() => setItems((current) => current.filter((_, row) => row !== index))}><Trash2 size={16} /><span className="ml-2 lg:hidden">Remove product</span></Button>
                            </div>
                        ))}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 text-sm"><span className="text-gray-600">Total allocated to products</span><strong className="text-gray-900">{inr(allocatedPaise / 100)}</strong></div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <label className="grid min-w-0 gap-1 text-sm font-medium text-gray-700">Effective start (optional)
                            <Input className="min-w-0" type="datetime-local" placeholder="Select date and time" value={form.effectiveFrom} onChange={(event) => updateForm('effectiveFrom', event.target.value)} />
                        </label>
                        <label className="grid min-w-0 gap-1 text-sm font-medium text-gray-700">Change reason (min 5 characters)
                            <Input required minLength={5} maxLength={500} placeholder="Enter reason for creating this draft" value={form.changeReason} onChange={(event) => updateForm('changeReason', event.target.value)} />
                        </label>
                    </div>
                    <Button type="submit" className="w-full sm:w-auto" disabled={createDraft.isPending}><Save size={16} className="mr-2" />{createDraft.isPending ? 'Saving draft…' : 'Save draft'}</Button>
                </form>
            </section>

            <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
                <div className="border-b border-gray-100 px-5 py-4"><h2 className="font-semibold text-gray-900">Package versions</h2></div>
                {packagesError ? <p className="p-5 text-sm text-red-700" role="alert">{packagesError.response?.data?.message || packagesError.message}</p>
                    : isLoading ? <p className="p-5 text-sm text-gray-500">Loading package versions…</p>
                        : packages.length ? <div className="divide-y divide-gray-100">
                            {packages.map((item) => (
                                <article key={item._id} className="flex min-w-0 flex-col items-stretch justify-between gap-4 p-4 sm:flex-row sm:items-start sm:p-5">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <strong className="break-words text-gray-900">{item.name}</strong>
                                            <span className={`rounded-full px-2 py-1 text-xs font-semibold ${item.active ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-700'}`}>{item.active ? '✓ ACTIVE' : item.effectiveTo ? '✗ INACTIVE' : '📋 DRAFT'}</span>
                                            <span className="break-all rounded bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-800">{item.code} · v{item.version}</span>
                                        </div>
                                        <p className="mt-2 text-sm text-gray-600">
                                            <strong>{inr(toDecimal(item.offerPrice))}</strong> offer (MRP: {inr(toDecimal(item.mrp))}) · <strong>{item.durationMonths}</strong> month{item.durationMonths > 1 ? 's' : ''} · Available from {item.effectiveFrom ? new Date(item.effectiveFrom).toLocaleDateString('en-IN') : '—'}
                                        </p>
                                        {item.stock != null && <div className="mt-1 text-sm text-gray-600">
                                            <p>Available package stock: {item.stock}</p>
                                            {stockAdjustment.packageId === item._id ? <form className="mt-2 grid min-w-0 gap-2 sm:flex sm:flex-wrap sm:items-end" onSubmit={(event) => {
                                                event.preventDefault();
                                                adjustStock.mutate({ ...stockAdjustment, reason: stockAdjustment.reason.trim() });
                                            }}>
                                                <label className="grid min-w-0 gap-1 text-xs">Stock change (+/-)
                                                    <Input required type="number" step="1" placeholder="Enter stock change" value={stockAdjustment.quantity} onChange={(event) => setStockAdjustment((current) => ({ ...current, quantity: event.target.value }))} />
                                                </label>
                                                <label className="grid min-w-0 gap-1 text-xs">Reason
                                                    <Input required minLength={5} maxLength={500} placeholder="Enter stock change reason" value={stockAdjustment.reason} onChange={(event) => setStockAdjustment((current) => ({ ...current, reason: event.target.value }))} />
                                                </label>
                                                <Button type="submit" size="sm" disabled={adjustStock.isPending || !Number(stockAdjustment.quantity) || stockAdjustment.reason.trim().length < 5}>Update stock</Button>
                                                <Button type="button" size="sm" variant="outline" onClick={() => setStockAdjustment({ packageId: '', quantity: '', reason: '' })}>Cancel</Button>
                                            </form> : <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => setStockAdjustment({ packageId: item._id, quantity: '', reason: '' })}>Adjust stock</Button>}
                                        </div>}
                                        <div className="mt-3 rounded-lg bg-gray-50 p-3">
                                            <p className="text-xs font-semibold text-gray-700 mb-2">📦 Package Contents (Slot Configuration):</p>
                                            <div className="grid gap-2">
                                                {item.items?.map((entry, idx) => (
                                                    <div key={idx} className="flex items-center justify-between text-xs text-gray-600">
                                                        <span className="min-w-0 break-words">{entry.nameSnapshot}</span>
                                                        <span className="shrink-0 rounded bg-white px-2 py-1 font-semibold text-gray-900">× {entry.quantity}</span>
                                                    </div>
                                                )) || <p className="text-xs text-gray-500">No product details</p>}
                                            </div>
                                        </div>
                                        <div className="mt-2 flex flex-wrap gap-4 text-xs text-gray-500">
                                            <span>🎯 Daily Referrals: {item.dailyReferralCap}</span>
                                            <span>🎥 Video Reward: ₹{toDecimal(item.videoReward).toFixed(0)}</span>
                                            <span>👨‍⚕️ Doctor Sessions/Month: {item.doctorSessionsPerMonth}</span>
                                        </div>
                                        <p className="mt-2 break-words text-xs text-gray-500">Change reason: <em>{item.changeReason}</em></p>
                                    </div>
                                    {item.active ? <div className="grid min-w-0 gap-2 sm:w-56 sm:shrink-0">
                                        {deactivation.packageId === item._id ? <>
                                            <label className="grid gap-1 text-xs font-medium text-gray-700">Reason for deactivation
                                                <textarea className="min-h-20 min-w-0 rounded-md border border-gray-300 p-2 text-sm" required minLength={5} maxLength={500} placeholder="Enter reason for deactivation" value={deactivation.reason} onChange={(event) => setDeactivation((current) => ({ ...current, reason: event.target.value }))} />
                                            </label>
                                            <div className="flex gap-2">
                                                <Button type="button" variant="destructive" disabled={deactivatePackage.isPending || deactivation.reason.trim().length < 5} onClick={() => deactivatePackage.mutate({ packageId: item._id, reason: deactivation.reason.trim() })}>{deactivatePackage.isPending ? 'Deactivating…' : 'Confirm'}</Button>
                                                <Button type="button" variant="outline" onClick={() => setDeactivation({ packageId: '', reason: '' })}>Cancel</Button>
                                            </div>
                                        </> : <Button type="button" variant="outline" onClick={() => setDeactivation({ packageId: item._id, reason: '' })}>Deactivate</Button>}
                                    </div> : <Button type="button" variant="outline" disabled={activatePackage.isPending || (item.effectiveFrom && new Date(item.effectiveFrom) > new Date())} onClick={() => {
                                        if (window.confirm(`Activate ${item.name} v${item.version}? This replaces the currently active version for ${item.code}.`)) activatePackage.mutate(item._id);
                                    }}>Activate version</Button>}
                                </article>
                            ))}
                        </div> : <p className="p-5 text-sm text-gray-500">No affiliate package versions are configured.</p>}
            </section>
        </div>
    );
}
