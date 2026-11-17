import React, { useState, useEffect } from 'react';
import api from '../lib/api';
import { AuthContext } from './authContextValue';
import { getAdminLandingPath, hasAdminAccess } from '../lib/adminAccess';

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Check for existing auth
        const storedToken = localStorage.getItem('adminToken');
        const storedUser = localStorage.getItem('adminUser');

        if (storedToken && storedUser) {
            setToken(storedToken);
            setUser(JSON.parse(storedUser));
        }
        setLoading(false);
    }, []);

    const login = async (email, password) => {
        try {
            localStorage.removeItem('adminToken');
            localStorage.removeItem('adminUser');
            setToken(null);
            setUser(null);
            const response = await api.post('/users/login', { identifier: email, password });
            if (response.data.mfaRequired) {
                return { success: false, mfaRequired: true, challengeToken: response.data.challengeToken };
            }
            if (response.data.mfaSetupRequired) {
                return { success: false, mfaSetupRequired: true, setupToken: response.data.setupToken };
            }
            const { token, ...userData } = response.data;

            if (!hasAdminAccess(userData)) {
                throw new Error('This account does not have an admin, affiliate manager, or finance role.');
            }

            localStorage.setItem('adminToken', token);
            localStorage.setItem('adminUser', JSON.stringify(userData));

            setToken(token);
            setUser(userData);

            return { success: true, needsMfaSetup: !userData.mfaEnabled, destination: getAdminLandingPath(userData) };
        } catch (error) {
            return {
                success: false,
                error: error.response?.data?.message || error.message || 'Login failed'
            };
        }
    };

    const verifyMfaChallenge = async (challengeToken, code) => {
        try {
            const response = await api.post('/users/mfa/verify-challenge', { challengeToken, code });
            const profileResponse = await api.get('/users/profile', {
                headers: { Authorization: `Bearer ${response.data.token}` },
            });
            if (!hasAdminAccess(profileResponse.data)) throw new Error('This account does not have an authorized admin role.');
            const userData = { ...profileResponse.data, mfaEnabled: true };
            localStorage.setItem('adminToken', response.data.token);
            localStorage.setItem('adminUser', JSON.stringify(userData));
            setToken(response.data.token);
            setUser(userData);
            return { success: true, destination: getAdminLandingPath(userData) };
        } catch (error) {
            return {
                success: false,
                error: error.response?.data?.message || error.message || 'MFA verification failed',
            };
        }
    };

    const startMfaSetup = async (setupToken) => {
        const response = await api.post('/users/mfa/setup', {}, {
            headers: { Authorization: `Bearer ${setupToken}` },
        });
        return response.data;
    };

    const confirmMfaSetup = async (code, setupToken) => {
        try {
            const response = await api.post('/users/mfa/confirm', { code }, {
                headers: { Authorization: `Bearer ${setupToken}` },
            });
            const profileResponse = await api.get('/users/profile', {
                headers: { Authorization: `Bearer ${response.data.token}` },
            });
            if (!hasAdminAccess(profileResponse.data)) throw new Error('This account does not have an authorized admin role.');
            const userData = { ...profileResponse.data, mfaEnabled: true };
            localStorage.setItem('adminToken', response.data.token);
            localStorage.setItem('adminUser', JSON.stringify(userData));
            setToken(response.data.token);
            setUser(userData);
            return { success: true, destination: getAdminLandingPath(userData) };
        } catch (error) {
            return {
                success: false,
                error: error.response?.data?.message || error.message || 'MFA setup could not be confirmed',
            };
        }
    };

    const logout = () => {
        localStorage.removeItem('adminToken');
        localStorage.removeItem('adminUser');
        setToken(null);
        setUser(null);
    };

    const updateUser = (userData) => {
        const { token: refreshedToken, ...profileData } = userData;
        const updatedUser = { ...user, ...profileData };
        localStorage.setItem('adminUser', JSON.stringify(updatedUser));
        setUser(updatedUser);
        if (refreshedToken) {
            localStorage.setItem('adminToken', refreshedToken);
            setToken(refreshedToken);
        }
    };

    const value = {
        user,
        token,
        login,
        verifyMfaChallenge,
        startMfaSetup,
        confirmMfaSetup,
        logout,
        updateUser,
        isAuthenticated: !!token && !!user,
        loading
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
