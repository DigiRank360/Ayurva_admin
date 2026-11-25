import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminAPI } from '@/lib/adminAPI';
import { uploadAffiliateVideoChunks } from '@/lib/affiliateVideoUpload';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

const emptyCampaign = { name: '', video: '', startsAt: '', endsAt: '', rewardAmount: '',
    minimumCompletionPercent: '90', maximumEligibleViews: '', budget: '', status: 'INACTIVE', changeReason: '' };
const text = (value) => String(value?.$numberDecimal ?? value ?? '');
const localDate = (value) => {
    if (!value) return '';
    const date = new Date(value);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const errorText = (error) => error?.response?.data?.message || error?.message || 'Operation failed.';
const fieldClass = 'grid gap-1 text-sm font-medium text-gray-700';
const selectClass = 'h-10 rounded-md border border-gray-300 bg-white px-3 text-sm';

export default function AffiliateVideos() {
    const client = useQueryClient();
    const videos = useQuery({ queryKey: ['affiliateVideos'], queryFn: adminAPI.getAffiliateVideos });
    const campaigns = useQuery({ queryKey: ['affiliateVideoCampaigns'], queryFn: adminAPI.getAffiliateVideoCampaigns });
    const [file, setFile] = useState(null);
    const [title, setTitle] = useState('');
    const [reason, setReason] = useState('');
    const [ticket, setTicket] = useState('');
    const [progress, setProgress] = useState(0);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [campaign, setCampaign] = useState(emptyCampaign);
    const [editing, setEditing] = useState('');
    const refresh = () => Promise.all([
        client.invalidateQueries({ queryKey: ['affiliateVideos'] }),
        client.invalidateQueries({ queryKey: ['affiliateVideoCampaigns'] }),
    ]);
    const saveCampaign = useMutation({
        mutationFn: (payload) => editing
            ? adminAPI.updateAffiliateVideoCampaign(editing, payload)
            : adminAPI.createAffiliateVideoCampaign(payload),
        onSuccess: async () => {
            setCampaign(emptyCampaign);
            setEditing('');
            setMessage('Campaign saved. Tracking and rewards are not enabled in Phase 2.');
            await refresh();
        },
        onError: (err) => setError(errorText(err)),
    });

    const upload = async (event) => {
        event.preventDefault();
        setError('');
        setMessage('');
        setUploading(true);
        try {
            let uploadTicket = ticket;
            if (!uploadTicket) {
                if (!file) throw new Error('Select a video file.');
                const signed = await adminAPI.getAffiliateVideoUploadSignature();
                const extension = file.name.split('.').pop().toLowerCase();
                if (!signed.allowedFormats.includes(extension)) throw new Error('Choose an MP4, MOV or WebM file.');
                if (file.size < 1 || file.size > signed.maxBytes) throw new Error('Video must be no larger than 500 MiB.');
                await uploadAffiliateVideoChunks(file, signed, setProgress);
                uploadTicket = signed.uploadTicket;
                setTicket(uploadTicket);
            }
            await adminAPI.createAffiliateVideo({ title, changeReason: reason, uploadTicket });
            setFile(null);
            setTitle('');
            setReason('');
            setTicket('');
            setProgress(0);
            event.target.reset();
            setMessage('Video uploaded and verified.');
            await refresh();
        } catch (err) {
            setError(errorText(err));
        } finally {
            setUploading(false);
        }
    };

    const updateVideo = async (video, action) => {
        const changeReason = window.prompt('Enter a reason for this change (at least 5 characters):');
        if (changeReason === null) return;
        try {
            setError('');
            if (action === 'title') {
                const nextTitle = window.prompt('Video title:', video.title);
                if (nextTitle === null) return;
                await adminAPI.updateAffiliateVideo(video._id, { title: nextTitle, changeReason });
            } else if (video.active) {
                await adminAPI.deactivateAffiliateVideo(video._id, changeReason);
            } else {
                await adminAPI.updateAffiliateVideo(video._id, { active: true, changeReason });
            }
            setMessage('Video updated.');
            await refresh();
        } catch (err) {
            setError(errorText(err));
        }
    };

    const editCampaign = (item) => {
        setEditing(item._id);
        setCampaign({ name: item.name, video: item.video?._id || item.video,
            startsAt: localDate(item.startsAt), endsAt: localDate(item.endsAt),
            rewardAmount: text(item.rewardAmount), minimumCompletionPercent: String(item.minimumCompletionPercent),
            maximumEligibleViews: String(item.maximumEligibleViews), budget: text(item.budget),
            status: item.status, changeReason: '' });
    };
    const submitCampaign = (event) => {
        event.preventDefault();
        setError('');
        setMessage('');
        saveCampaign.mutate({ ...campaign, startsAt: new Date(campaign.startsAt).toISOString(),
            endsAt: new Date(campaign.endsAt).toISOString(),
            minimumCompletionPercent: Number(campaign.minimumCompletionPercent),
            maximumEligibleViews: Number(campaign.maximumEligibleViews) });
    };
    const set = (key, value) => setCampaign((current) => ({ ...current, [key]: value }));
    const queryError = videos.error || campaigns.error;

    return <div className="mx-auto max-w-7xl space-y-6 pb-10">
        <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Affiliate management</p>
            <h1 className="mt-1 text-3xl font-bold text-gray-900">Videos &amp; campaigns</h1>
            <p className="mt-2 text-sm text-gray-600">Upload directly to Cloudinary and configure campaign terms. Video tracking, email verification and reward payments are not enabled by this screen.</p>
        </header>
        {(error || queryError) && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">{error || errorText(queryError)}</p>}
        {message && <p role="status" className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
        <Card><CardHeader><CardTitle>Upload video</CardTitle></CardHeader><CardContent>
            <form onSubmit={upload} className="grid gap-4 md:grid-cols-2">
                <label className={fieldClass}>Title<Input required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
                <label className={fieldClass}>Change reason<Input required minLength={5} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} /></label>
                <label className={fieldClass}>Video file (MP4, MOV, WebM; max 500 MiB / 60 minutes)
                    <Input type="file" accept=".mp4,.mov,.webm,video/mp4,video/quicktime,video/webm" required={!ticket} disabled={Boolean(ticket)} onChange={(e) => setFile(e.target.files[0] || null)} />
                </label>
                <div className="flex items-end gap-3"><Button disabled={uploading}>{uploading ? `Uploading ${progress}%` : ticket ? 'Retry registration' : 'Upload and verify'}</Button>
                    {ticket && <Button type="button" variant="outline" onClick={() => { setTicket(''); setProgress(0); }}>Start over</Button>}</div>
                {ticket && <p className="text-sm text-amber-800 md:col-span-2">Upload finished; registration failed. Retry before the upload ticket expires. Starting over may leave an unused Cloudinary asset.</p>}
            </form>
        </CardContent></Card>
        <Card><CardHeader><CardTitle>Uploaded videos</CardTitle></CardHeader><CardContent className="space-y-3">
            {videos.isLoading && <p>Loading videos…</p>}
            {!videos.isLoading && !videos.data?.length && <p className="text-sm text-gray-500">No videos uploaded yet.</p>}
            {videos.data?.map((video) => <div key={video._id} className="flex flex-wrap items-center justify-between gap-3 rounded border p-3">
                <div><strong>{video.title}</strong><p className="text-sm text-gray-600">{video.active ? 'Active' : 'Inactive'} · {video.format.toUpperCase()} · {Math.ceil(video.durationSeconds)} seconds</p>
                    <a className="text-sm text-emerald-700 underline" href={video.secureUrl} target="_blank" rel="noreferrer">Open video</a></div>
                <div className="flex gap-2"><Button variant="outline" onClick={() => updateVideo(video, 'title')}>Rename</Button>
                    <Button variant="outline" onClick={() => updateVideo(video, 'status')}>{video.active ? 'Deactivate' : 'Reactivate'}</Button></div>
            </div>)}
        </CardContent></Card>
        <Card><CardHeader><CardTitle>{editing ? 'Edit campaign' : 'Create campaign'}</CardTitle></CardHeader><CardContent>
            <form onSubmit={submitCampaign} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <label className={fieldClass}>Name<Input required maxLength={120} value={campaign.name} onChange={(e) => set('name', e.target.value)} /></label>
                <label className={fieldClass}>Video<select required className={selectClass} value={campaign.video} onChange={(e) => set('video', e.target.value)}><option value="">Select video</option>{videos.data?.filter((v) => v.active).map((v) => <option key={v._id} value={v._id}>{v.title}</option>)}</select></label>
                <label className={fieldClass}>Status<select className={selectClass} value={campaign.status} onChange={(e) => set('status', e.target.value)}><option value="INACTIVE">Inactive</option><option value="ACTIVE">Active</option></select></label>
                <label className={fieldClass}>Start<Input required type="datetime-local" value={campaign.startsAt} onChange={(e) => set('startsAt', e.target.value)} /></label>
                <label className={fieldClass}>End<Input required type="datetime-local" value={campaign.endsAt} onChange={(e) => set('endsAt', e.target.value)} /></label>
                <label className={fieldClass}>Reward amount (INR)<Input required type="number" min="0.01" step="0.01" value={campaign.rewardAmount} onChange={(e) => set('rewardAmount', e.target.value)} /></label>
                <label className={fieldClass}>Completion percentage<Input required type="number" min="1" max="100" step="1" value={campaign.minimumCompletionPercent} onChange={(e) => set('minimumCompletionPercent', e.target.value)} /></label>
                <label className={fieldClass}>Maximum eligible views<Input required type="number" min="1" step="1" value={campaign.maximumEligibleViews} onChange={(e) => set('maximumEligibleViews', e.target.value)} /></label>
                <label className={fieldClass}>Campaign budget (INR)<Input required type="number" min="0.01" step="0.01" value={campaign.budget} onChange={(e) => set('budget', e.target.value)} /></label>
                <label className={`${fieldClass} sm:col-span-2`}>Change reason<Input required minLength={5} maxLength={500} value={campaign.changeReason} onChange={(e) => set('changeReason', e.target.value)} /></label>
                <div className="flex items-end gap-2"><Button disabled={saveCampaign.isPending}>Save campaign</Button>{editing && <Button type="button" variant="outline" onClick={() => { setEditing(''); setCampaign(emptyCampaign); }}>Cancel</Button>}</div>
            </form>
        </CardContent></Card>
        <Card><CardHeader><CardTitle>Campaigns</CardTitle></CardHeader><CardContent className="space-y-3">
            {campaigns.isLoading && <p>Loading campaigns…</p>}
            {!campaigns.isLoading && !campaigns.data?.length && <p className="text-sm text-gray-500">No campaigns configured yet.</p>}
            {campaigns.data?.map((item) => <div key={item._id} className="flex flex-wrap items-center justify-between gap-3 rounded border p-3">
                <div><strong>{item.name}</strong><p className="text-sm text-gray-600">{item.status} · {item.video?.title || 'Video unavailable'} · {item.minimumCompletionPercent}% completion · ₹{text(item.rewardAmount)} per eligible view · {item.committedEligibleViews || 0}/{item.maximumEligibleViews} views reserved · ₹{((item.committedBudgetMinor || 0) / 100).toFixed(2)}/₹{text(item.budget)} budget reserved</p></div>
                <Button variant="outline" onClick={() => editCampaign(item)}>Edit</Button>
            </div>)}
        </CardContent></Card>
    </div>;
}
