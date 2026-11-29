
import { api } from "../../api";

const BASE = "/mpesa-integration";

const getList = (data) => {
    return Array.isArray(data) ? data : data?.results || [];
};

export const mpesaApi = {
    getCredentials: async () => {
        const { data } = await api.get(`${BASE}/configurations/`);
        return getList(data);
    },

    createCredential: async (payload) => {

        const { data } = await api.post(`${BASE}/configurations/`, payload);
        return data;
    },

    updateCredential: async (id, payload) => {
        const { data } = await api.patch(
            `${BASE}/configurations/${id}/`,
            payload
        );
        return data;
    },

    getReceivingAccounts: async () => {
        const { data } = await api.get(`${BASE}/receiving-accounts/`);
        return getList(data);
    },

    createReceivingAccount: async (payload) => {
        const { data } = await api.post(
            `${BASE}/receiving-accounts/`,
            payload
        );
        return data;
    },

    updateReceivingAccount: async (id, payload) => {
        const { data } = await api.patch(
            `${BASE}/receiving-accounts/${id}/`,
            payload
        );
        return data;
    },

    deleteReceivingAccount: async (id) => {
        return api.delete(`${BASE}/receiving-accounts/${id}/`);
    },

    initiateSTKPush: async (payload) => {
        const { data } = await api.post(`${BASE}/stk-push/`, payload);
        return data;
    },

    getTransactions: async (params = {}) => {
        const { data } = await api.get(`${BASE}/payments/`, { params });
        return getList(data);
    },

    getTransaction: async (id) => {
        const { data } = await api.get(`${BASE}/payments/${id}/`);
        return data;
    },

    queryTransaction: async (id) => {
        const { data } = await api.post(`${BASE}/payments/${id}/query/`);
        return data;
    },
};
