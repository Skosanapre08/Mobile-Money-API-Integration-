import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';
dotenv.config();

const BASE_URL = process.env.MOMO_BASE_URL || 'https://sandbox.momodeveloper.mtn.com';
const SUBSCRIPTION_KEYS = {
    collection: process.env.MOMO_COLLECTION_SUB_KEY,
    disbursement: process.env.MOMO_DISBURSE_SUB_KEY
};

// In-memory token cache
const tokens = {
    collection: { token: null, expiry: 0 },
    disbursement: { token: null, expiry: 0 }
};

const getBasicAuth = () => {
    const user = process.env.MOMO_API_USER;
    const key = process.env.MOMO_API_KEY;
    return Buffer.from(`${user}:${key}`).toString('base64');
};

export const getToken = async (service) => {
    // Return cached token if valid (buffer of 60s)
    if (tokens[service].token && Date.now() < tokens[service].expiry - 60000) {
        return tokens[service].token;
    }

    const subKey = SUBSCRIPTION_KEYS[service];
    if (!subKey) throw new Error(`No subscription key for service: ${service}`);

    try {
        const response = await axios.post(
            `${BASE_URL}/${service}/token/`,
            {},
            {
                headers: {
                    'Authorization': `Basic ${getBasicAuth()}`,
                    'Ocp-Apim-Subscription-Key': subKey
                }
            }
        );

        const { access_token, expires_in } = response.data;
        tokens[service].token = access_token;
        tokens[service].expiry = Date.now() + (expires_in * 1000);
        return access_token;
    } catch (error) {
        console.error('Error fetching token:', error?.response?.data || error.message);
        throw new Error('Failed to get MoMo token');
    }
};

export const requestToPay = async (amount, currency, payer) => {
    const token = await getToken('collection');
    const referenceId = uuidv4();

    try {
        await axios.post(
            `${BASE_URL}/collection/v1_0/requesttopay`,
            {
                amount: String(amount),
                currency: currency,
                externalId: referenceId,
                payer: { partyIdType: 'MSISDN', partyId: payer },
                payerMessage: 'Payment for goods',
                payeeNote: 'Thank you'
            },
            {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'X-Reference-Id': referenceId,
                    'X-Target-Environment': process.env.MOMO_TARGET_ENV || 'sandbox',
                    'Ocp-Apim-Subscription-Key': SUBSCRIPTION_KEYS.collection,
                    'Content-Type': 'application/json'
                }
            }
        );
        return referenceId;
    } catch (error) {
        console.error('RequestToPay Error:', error?.response?.data || error.message);
        throw error;
    }
};

export const transfer = async (amount, currency, payee) => {
    const token = await getToken('disbursement');
    const referenceId = uuidv4();

    try {
        await axios.post(
            `${BASE_URL}/disbursement/v1_0/transfer`,
            {
                amount: String(amount),
                currency: currency,
                externalId: referenceId,
                payee: { partyIdType: 'MSISDN', partyId: payee },
                payerMessage: 'Payout',
                payeeNote: 'Sent for you'
            },
            {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'X-Reference-Id': referenceId,
                    'X-Target-Environment': process.env.MOMO_TARGET_ENV || 'sandbox',
                    'Ocp-Apim-Subscription-Key': SUBSCRIPTION_KEYS.disbursement,
                    'Content-Type': 'application/json'
                }
            }
        );
        return referenceId;
    } catch (error) {
        console.error('Transfer Error:', error?.response?.data || error.message);
        throw error;
    }
};

export const getTransactionStatus = async (service, referenceId) => {
    const token = await getToken(service);
    const path = service === 'collection' ? 'requesttopay' : 'transfer';

    try {
        const response = await axios.get(
            `${BASE_URL}/${service}/v1_0/${path}/${referenceId}`,
            {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'X-Target-Environment': process.env.MOMO_TARGET_ENV || 'sandbox',
                    'Ocp-Apim-Subscription-Key': SUBSCRIPTION_KEYS[service]
                }
            }
        );
        return response.data;
    } catch (error) {
        console.error('GetStatus Error:', error?.response?.data || error.message);
        throw error;
    }
};
