import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, PackagePlus, Plus, Save, Trash2 } from 'lucide-react';
import { adminAPI } from '@/lib/adminAPI';
import { productAPI } from '@/lib/productAPI';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';

const initialForm = {
    code: 'SILVER',
    name: '',
    durationMonths: '',
    mrp: '',
    videoReward: '',
    dailyReferralCap: '',
    rewardWindowDays: '',
    doctorSessionsPerMonth: '',
    effectiveFrom: '',
    changeReason: '',
};

const newItem = () => ({ product: '', quantity: '1' });
const inr = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(value || 0));
const EMPTY_PRODUCTS = [];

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
    const [items, setItems] = useState([newItem()]);
    const [deactivation, setDeactivation] = useState({ packageId: '', reason: '' });
    const { data: packages = [], isLoading, error: packagesError } = useQuery({
        queryKey: ['affiliatePackages'],
        queryFn: adminAPI.getAffiliatePackages,
    });
    const { data: productsData, isLoading: productsLoading, error: productsError } = useQuery({
        queryKey: ['affiliatePackageProducts'],
        queryFn: () => productAPI.getAll({ page: 1, limit: 100, active: 'true' }),
    });
    const products = productsData?.products ?? EMPTY_PRODUCTS;
    const productMap = useMemo(() => new Map(products.map((product) => [product._id, product])), [products]);
    const allocatedPaise = items.reduce((total, item) => {
        const price = Number(productMap.get(item.product)?.price);
        const quantity = Number(item.quantity);
        return total + (Number.isFinite(price) && Number.isInteger(quantity) ? Math.round(price * 100) * quantity : 0);
    }, 0);
    const offerPrice = (allocatedPaise / 100).toFixed(2);
    const createDraft = useMutation({
        mutationFn: adminAPI.createAffiliatePackageDraft,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['affiliatePackages'] });
            toast({ title: 'Draft created', description: 'Package is saved as a draft and is not publicly available.' });
            setForm(initialForm);
            setItems([newItem()]);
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

    const updateForm = (field, value) => setForm((current) => ({ ...current, [field]: value }));

    const submit = (event) => {
        event.preventDefault();
        const productIds = items.map((item) => item.product);
        if (new Set(productIds).size !== productIds.length) {
            toast({ title: 'Duplicate product', description: 'Each product may appear only once; update its quantity instead.', variant: 'destructive' });
            return;
        }
        if (!items.length || items.some((item) => !item.product)) {
            toast({ title: 'Package contents required', description: 'Select at least one active product.', variant: 'destructive' });
            return;
        }
        createDraft.mutate({
            ...form,
            durationMonths: Number(form.durationMonths),
            mrp: form.mrp,
            offerPrice,
            videoReward: form.videoReward,
            dailyReferralCap: Number(form.dailyReferralCap),
            rewardWindowDays: Number(form.rewardWindowDays),
            doctorSessionsPerMonth: Number(form.doctorSessionsPerMonth),
            effectiveFrom: form.effectiveFrom ? new Date(form.effectiveFrom).toISOString() : undefined,
            items: items.map((item) => ({ product: item.product, quantity: Number(item.quantity) })),
        });
    };

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <header>
                <h1 className="text-2xl font-bold text-gray-900">Affiliate Packages</h1>
                <p className="mt-1 text-sm text-gray-500">Configure versioned package drafts from the active product catalogue.</p>
            </header>

            <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                <p>Packages start as drafts. Activate a version when it is ready; approved applicants will then see it in their Affiliate dashboard. Deactivation stops new purchases without changing existing orders.</p>
            </div>

            <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
                <div className="mb-5 flex items-center gap-3">
                    <span className="rounded-lg bg-emerald-50 p-2 text-emerald-700"><PackagePlus size={19} /></span>
                    <div><h2 className="font-semibold text-gray-900">Create package draft</h2><p className="text-xs text-gray-500">Offer price is calculated from selected product-master prices and quantities.</p></div>
                </div>
                {productsError && <p className="mb-4 text-sm text-red-700" role="alert">{productsError.response?.data?.message || productsError.message}</p>}
                
                <div className="mb-5 grid gap-3 rounded-lg bg-gradient-to-r from-blue-50 to-indigo-50 p-4">
                    <div>
                        <h3 className="text-sm font-semibold text-gray-900">Package Tier Guidelines</h3>
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                            <div className="rounded-lg border border-blue-200 bg-white p-3">
                                <p className="text-xs font-semibold text-blue-700">🥈 SILVER PACKAGE</p>
                                <p className="mt-1 text-xs text-gray-600">1-Month Wellness Starter</p>
                                <p className="mt-2 text-xs text-gray-700"><strong>Slot Configuration:</strong> 1×1×1</p>
                                <p className="text-xs text-gray-500 mt-1">• 1× Ayuva Fiber</p>
                                <p className="text-xs text-gray-500">• 1× Nabhi Oil</p>
                                <p className="text-xs text-gray-500">• 1× Ayuva Shots</p>
                            </div>
                            <div className="rounded-lg border border-amber-200 bg-white p-3">
                                <p className="text-xs font-semibold text-amber-700">🏆 GOLD PACKAGE</p>
                                <p className="mt-1 text-xs text-gray-600">3-Month Wellness Combo</p>
                                <p className="mt-2 text-xs text-gray-700"><strong>Slot Configuration:</strong> 3×3×3</p>
                                <p className="text-xs text-gray-500 mt-1">• 3× Ayuva Fiber</p>
                                <p className="text-xs text-gray-500">• 3× Nabhi Oil</p>
                                <p className="text-xs text-gray-500">• 3× Ayuva Shots</p>
                            </div>
                        </div>
                    </div>
                </div>

                <form className="space-y-5" onSubmit={submit}>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <label className="grid gap-1 text-sm font-medium text-gray-700">Package tier
                            <select className="h-10 rounded-md border border-gray-300 bg-white px-3" value={form.code} onChange={(event) => updateForm('code', event.target.value)}>
                                <option value="SILVER">🥈 Silver (1-Month)</option><option value="GOLD">🏆 Gold (3-Month)</option>
                            </select>
                        </label>
                        <label className="grid gap-1 text-sm font-medium text-gray-700">Display name
                            <Input required maxLength={80} value={form.name} onChange={(event) => updateForm('name', event.target.value)} />
                        </label>
                        <label className="grid gap-1 text-sm font-medium text-gray-700">Duration (months)
                            <Input required type="number" min="1" max="36" step="1" value={form.durationMonths} onChange={(event) => updateForm('durationMonths', event.target.value)} />
                        </label>
                        <label className="grid gap-1 text-sm font-medium text-gray-700">Displayed MRP (INR)
                            <Input required type="number" min={offerPrice} step="0.01" value={form.mrp} onChange={(event) => updateForm('mrp', event.target.value)} />
                        </label>
                        <label className="grid gap-1 text-sm font-medium text-gray-700">Video reward setting (INR)
                            <Input required type="number" min="0" step="0.01" value={form.videoReward} onChange={(event) => updateForm('videoReward', event.target.value)} />
                        </label>
                        <label className="grid gap-1 text-sm font-medium text-gray-700">Daily referral cap
                            <Input required type="number" min="0" max="1000" step="1" value={form.dailyReferralCap} onChange={(event) => updateForm('dailyReferralCap', event.target.value)} />
                        </label>
                        <label className="grid gap-1 text-sm font-medium text-gray-700">Reward window (days)
                            <Input required type="number" min="1" max="3650" step="1" value={form.rewardWindowDays} onChange={(event) => updateForm('rewardWindowDays', event.target.value)} />
                        </label>
                        <label className="grid gap-1 text-sm font-medium text-gray-700">Doctor sessions per month
                            <Input required type="number" min="0" max="100" step="1" value={form.doctorSessionsPerMonth} onChange={(event) => updateForm('doctorSessionsPerMonth', event.target.value)} />
                        </label>
                    </div>

                    <div className="space-y-3 rounded-lg border border-gray-200 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div><h3 className="font-semibold text-gray-900">Included products</h3><p className="text-xs text-gray-500">Only active products are selectable.</p></div>
                            <Button type="button" variant="outline" size="sm" onClick={() => setItems((current) => [...current, newItem()])}><Plus size={15} className="mr-1" /> Add product</Button>
                        </div>
                        {productsLoading ? <p className="text-sm text-gray-500">Loading active products…</p> : items.map((item, index) => (
                            <div className="grid gap-3 sm:grid-cols-[1fr_150px_auto]" key={index}>
                                <label className="grid gap-1 text-sm font-medium text-gray-700">Product
                                    <select required className="h-10 rounded-md border border-gray-300 bg-white px-3" value={item.product} onChange={(event) => setItems((current) => current.map((entry, row) => row === index ? { ...entry, product: event.target.value } : entry))}>
                                        <option value="">Select a product</option>
                                        {products.map((product) => <option value={product._id} key={product._id}>{product.name} · {inr(product.price)}</option>)}
                                    </select>
                                </label>
                                <label className="grid gap-1 text-sm font-medium text-gray-700">Quantity
                                    <Input required type="number" min="1" max="100" step="1" value={item.quantity} onChange={(event) => setItems((current) => current.map((entry, row) => row === index ? { ...entry, quantity: event.target.value } : entry))} />
                                </label>
                                <Button type="button" variant="ghost" aria-label="Remove product line" disabled={items.length === 1} className="self-end text-red-600" onClick={() => setItems((current) => current.filter((_, row) => row !== index))}><Trash2 size={16} /></Button>
                            </div>
                        ))}
                        <div className="flex items-center justify-between border-t border-gray-100 pt-3 text-sm"><span className="text-gray-600">Calculated offer price</span><strong className="text-gray-900">{inr(offerPrice)}</strong></div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <label className="grid gap-1 text-sm font-medium text-gray-700">Effective start (optional)
                            <Input type="datetime-local" value={form.effectiveFrom} onChange={(event) => updateForm('effectiveFrom', event.target.value)} />
                        </label>
                        <label className="grid gap-1 text-sm font-medium text-gray-700">Change reason (min 5 characters)
                            <Input required minLength={5} maxLength={500} value={form.changeReason} onChange={(event) => updateForm('changeReason', event.target.value)} />
                        </label>
                    </div>
                    <Button type="submit" disabled={createDraft.isPending || productsLoading || !products.length}><Save size={16} className="mr-2" />{createDraft.isPending ? 'Saving draft…' : 'Save draft'}</Button>
                </form>
            </section>

            <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
                <div className="border-b border-gray-100 px-5 py-4"><h2 className="font-semibold text-gray-900">Package versions</h2></div>
                {packagesError ? <p className="p-5 text-sm text-red-700" role="alert">{packagesError.response?.data?.message || packagesError.message}</p>
                    : isLoading ? <p className="p-5 text-sm text-gray-500">Loading package versions…</p>
                        : packages.length ? <div className="divide-y divide-gray-100">
                            {packages.map((item) => (
                                <article key={item._id} className="flex flex-wrap items-start justify-between gap-4 p-5">
                                    <div className="flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <strong className="text-gray-900">{item.name}</strong>
                                            <span className={`rounded-full px-2 py-1 text-xs font-semibold ${item.active ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-700'}`}>{item.active ? '✓ ACTIVE' : item.effectiveTo ? '✗ INACTIVE' : '📋 DRAFT'}</span>
                                            <span className={`rounded px-2 py-1 text-xs font-semibold ${item.code === 'SILVER' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'}`}>{item.code === 'SILVER' ? '🥈 Silver' : '🏆 Gold'} · v{item.version}</span>
                                        </div>
                                        <p className="mt-2 text-sm text-gray-600">
                                            <strong>{inr(toDecimal(item.offerPrice))}</strong> offer (MRP: {inr(toDecimal(item.mrp))}) · <strong>{item.durationMonths}</strong> month{item.durationMonths > 1 ? 's' : ''} · Available from {item.effectiveFrom ? new Date(item.effectiveFrom).toLocaleDateString('en-IN') : '—'}
                                        </p>
                                        <div className="mt-3 rounded-lg bg-gray-50 p-3">
                                            <p className="text-xs font-semibold text-gray-700 mb-2">📦 Package Contents (Slot Configuration):</p>
                                            <div className="grid gap-2">
                                                {item.items?.map((entry, idx) => (
                                                    <div key={idx} className="flex items-center justify-between text-xs text-gray-600">
                                                        <span>{entry.nameSnapshot}</span>
                                                        <span className="font-semibold text-gray-900 bg-white px-2 py-1 rounded">× {entry.quantity}</span>
                                                    </div>
                                                )) || <p className="text-xs text-gray-500">No product details</p>}
                                            </div>
                                        </div>
                                        <div className="mt-2 flex flex-wrap gap-4 text-xs text-gray-500">
                                            <span>🎯 Daily Referrals: {item.dailyReferralCap}</span>
                                            <span>🎥 Video Reward: ₹{toDecimal(item.videoReward).toFixed(0)}</span>
                                            <span>👨‍⚕️ Doctor Sessions/Month: {item.doctorSessionsPerMonth}</span>
                                        </div>
                                        <p className="mt-2 text-xs text-gray-500">Change reason: <em>{item.changeReason}</em></p>
                                    </div>
                                    {item.active ? <div className="grid min-w-56 gap-2">
                                        {deactivation.packageId === item._id ? <>
                                            <label className="grid gap-1 text-xs font-medium text-gray-700">Reason for deactivation
                                                <textarea className="min-h-20 rounded-md border border-gray-300 p-2 text-sm" required minLength={5} maxLength={500} value={deactivation.reason} onChange={(event) => setDeactivation((current) => ({ ...current, reason: event.target.value }))} />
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
