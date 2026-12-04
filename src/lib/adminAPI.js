import api from '@/lib/api';

export const adminAPI = {
    getAffiliateVideos: async () => (await api.get('/admin/affiliate-videos')).data,
    getAffiliateVideoUploadSignature: async () => (await api.post('/admin/affiliate-videos/upload-signature')).data,
    createAffiliateVideo: async (payload) => (await api.post('/admin/affiliate-videos', payload)).data,
    updateAffiliateVideo: async (id, payload) => (await api.put(`/admin/affiliate-videos/${id}`, payload)).data,
    deactivateAffiliateVideo: async (id, changeReason) => (await api.delete(`/admin/affiliate-videos/${id}`, { data: { changeReason } })).data,
    getAffiliateVideoCampaigns: async () => (await api.get('/admin/affiliate-video-campaigns')).data,
    createAffiliateVideoCampaign: async (payload) => (await api.post('/admin/affiliate-video-campaigns', payload)).data,
    updateAffiliateVideoCampaign: async (id, payload) => (await api.put(`/admin/affiliate-video-campaigns/${id}`, payload)).data,
    getDashboardStats: async () => {
        const response = await api.get('/admin/dashboard');
        return response.data;
    },
    getLowStockProducts: async () => {
        const response = await api.get('/admin/stock/low');
        return response.data;
    },
    getAllOrders: async ({ page = 1, limit = 20, status, search }) => {
        const response = await api.get('/admin/orders', { params: { page, limit, status, search } });
        return response.data;
    },
    getUsers: async () => {
        const response = await api.get('/admin/users');
        return response.data;
    },
    getMlmKycQueue: async (status = 'submitted') => {
        const response = await api.get('/mlm/admin/kyc', { params: { status } });
        return response.data;
    },
    getMlmKycConfig: async () => {
        const response = await api.get('/mlm/admin/kyc/config');
        return response.data;
    },
    downloadMlmKycDocument: async (kycId, type) => {
        const response = await api.get(`/mlm/admin/kyc/${kycId}/documents/${type}`, { responseType: 'blob' });
        return response.data;
    },
    reviewMlmKyc: async (kycId, payload) => {
        const response = await api.put(`/mlm/admin/kyc/${kycId}/review`, payload);
        return response.data;
    },
    getMlmPackagePayments: async (status = 'verified') => {
        const response = await api.get('/mlm/admin/package-payments', { params: { status } });
        return response.data;
    },
    getAffiliatePackages: async () => {
        const response = await api.get('/affiliate/admin/packages');
        return response.data;
    },
    getAffiliateConfig: async () => {
        const response = await api.get('/affiliate/admin/config');
        return response.data;
    },
    getAffiliateConfigVersions: async () => {
        const response = await api.get('/affiliate/admin/config/versions');
        return response.data;
    },
    createAffiliateConfigDraft: async (payload) => {
        const response = await api.post('/affiliate/admin/config/drafts', payload);
        return response.data;
    },
    updateAffiliateConfigDraft: async ({ id, payload }) => {
        const response = await api.patch(`/affiliate/admin/config/drafts/${id}`, payload);
        return response.data;
    },
    activateAffiliateConfig: async (configId) => {
        const response = await api.post(`/affiliate/admin/config/${configId}/activate`);
        return response.data;
    },
    createAffiliatePackageDraft: async (payload) => {
        const response = await api.post('/affiliate/admin/packages', payload);
        return response.data;
    },
    createAffiliateQuickPackage: async (payload) => {
        const response = await api.post('/affiliate/admin/packages/quick', payload);
        return response.data;
    },
    activateAffiliatePackage: async (packageId) => {
        const response = await api.post(`/affiliate/admin/packages/${packageId}/activate`);
        return response.data;
    },
    deactivateAffiliatePackage: async (packageId, reason) => {
        const response = await api.post(`/affiliate/admin/packages/${packageId}/deactivate`, { reason });
        return response.data;
    },
    adjustAffiliatePackageStock: async (packageId, quantity, reason) => {
        const response = await api.post(`/affiliate/admin/packages/${packageId}/stock`, { quantity, reason });
        return response.data;
    },
    getAffiliateRiskQueue: async () => {
        const response = await api.get('/affiliate/admin/profiles/risk-review');
        return response.data;
    },
    reviewAffiliateRisk: async ({ profileId, payload }) => {
        const response = await api.post(`/affiliate/admin/profiles/${profileId}/risk-review`, payload);
        return response.data;
    },
    getAffiliateCommissionRules: async () => {
        const response = await api.get('/affiliate/admin/commission-rules');
        return response.data;
    },
    createAffiliateCommissionRule: async (payload) => {
        const response = await api.post('/affiliate/admin/commission-rules', payload);
        return response.data;
    },
    activateAffiliateCommissionRule: async (ruleId) => {
        const response = await api.post(`/affiliate/admin/commission-rules/${ruleId}/activate`);
        return response.data;
    },
    getAffiliateKycQueue: async ({ page = 1, status } = {}) => {
        const response = await api.get('/affiliate/admin/kyc', { params: { page, limit: 25, status } });
        return response.data;
    },
    getAffiliateKycApplication: async (applicationId) => {
        const response = await api.get(`/affiliate/admin/kyc/${applicationId}`);
        return response.data;
    },
    downloadAffiliateKycDocument: async (documentId) => {
        const response = await api.get(`/affiliate/admin/kyc/documents/${documentId}`, { responseType: 'blob' });
        return response.data;
    },
    reviewAffiliateKyc: async ({ applicationId, payload }) => {
        const response = await api.post(`/affiliate/admin/kyc/${applicationId}/review`, payload);
        return response.data;
    },
    getAffiliateCommissionQueue: async ({ page = 1, status } = {}) => {
        const response = await api.get('/affiliate/admin/commissions', { params: { page, limit: 25, status } });
        return response.data;
    },
    reviewAffiliateCommission: async ({ commissionId, payload }) => {
        const response = await api.post(`/affiliate/admin/commissions/${commissionId}/review`, payload);
        return response.data;
    },
    getAffiliateVideoRewardQueue: async ({ page = 1 } = {}) => {
        const response = await api.get('/affiliate/admin/video-rewards', { params: { page, limit: 25 } });
        return response.data;
    },
    reviewAffiliateVideoReward: async ({ eventId, payload }) => {
        const response = await api.post(`/affiliate/admin/video-rewards/${eventId}/review`, payload);
        return response.data;
    },
    getAffiliatePayoutQueue: async ({ page = 1, status } = {}) => {
        const response = await api.get('/affiliate/admin/payouts', { params: { page, limit: 25, status } });
        return response.data;
    },
    reviewAffiliatePayout: async ({ payoutId, payload }) => {
        const response = await api.post(`/affiliate/admin/payouts/${payoutId}/review`, payload);
        return response.data;
    },
    processAffiliatePayout: async (payoutId) => {
        const response = await api.post(`/affiliate/admin/payouts/${payoutId}/process`);
        return response.data;
    },
    settleAffiliatePayout: async ({ payoutId, payload }) => {
        const response = await api.post(`/affiliate/admin/payouts/${payoutId}/settle`, payload);
        return response.data;
    },
    getAffiliatePayoutMethodQueue: async ({ page = 1 } = {}) => {
        const response = await api.get('/affiliate/admin/payout-methods', { params: { page, limit: 25 } });
        return response.data;
    },
    reviewAffiliatePayoutMethod: async ({ methodId, payload }) => {
        const response = await api.post(`/affiliate/admin/payout-methods/${methodId}/review`, payload);
        return response.data;
    },
    reviewMlmPackagePayment: async (paymentId, payload) => {
        const response = await api.put(`/mlm/admin/package-payments/${paymentId}/review`, payload);
        return response.data;
    },
    toggleUserAdmin: async (id) => {
        const response = await api.put(`/admin/users/${id}/toggle`);
        return response.data;
    },
    deleteUser: async (id) => {
        const response = await api.delete(`/admin/users/${id}`);
        return response.data;
    },
    getReturns: async ({ page = 1, limit = 20, status } = {}) => {
        const response = await api.get('/returns/admin/all', { params: { page, limit, status: status || undefined } });
        return response.data;
    },
    updateReturnStatus: async (id, payload) => {
        const response = await api.put(`/returns/admin/${id}/status`, payload);
        return response.data;
    },
    processRefund: async (id) => {
        const response = await api.put(`/returns/admin/${id}/refund`);
        return response.data;
    },
    shipManually: async (orderId, payload) => {
        const response = await api.put(`/shipping/${orderId}/manual-ship`, payload);
        return response.data;
    },
    shipWithShiprocket: async (orderId) => {
        const response = await api.put(`/shipping/${orderId}/ship`);
        return response.data;
    },
    getOrderStats: async () => {
        const response = await api.get('/admin/orders/stats');
        return response.data;
    },
    getPaymentStats: async () => {
        const response = await api.get('/admin/payments/stats');
        return response.data;
    }
};
