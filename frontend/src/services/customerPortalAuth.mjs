export const CUSTOMER_TOKEN_KEY = 'hfl_customer_auth_token';

export function createCustomerPortalAuth({
    apiUrl,
    storage,
    fetchImpl = globalThis.fetch,
}) {
    if (!apiUrl || !storage) {
        throw new Error('Customer authentication configuration is missing.');
    }

    const baseUrl = apiUrl.replace(/\/+$/, '');

    function getToken() {
        return storage.getItem(CUSTOMER_TOKEN_KEY);
    }

    function clearSession() {
        storage.removeItem(CUSTOMER_TOKEN_KEY);
    }

    async function request(path, {
        method = 'GET',
        body,
        token,
    } = {}) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 20000);

        const headers = {
            Accept: 'application/json',
        };

        if (body !== undefined) {
            headers['Content-Type'] = 'application/json';
        }

        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }

        try {
            const response = await fetchImpl(`${baseUrl}${path}`, {
                method,
                headers,
                credentials: 'omit',
                cache: 'no-store',
                redirect: 'error',
                signal: controller.signal,
                ...(body !== undefined
                    ? { body: JSON.stringify(body) }
                    : {}),
            });

            if (!response.ok) {
                const messages = {
                    401: 'Invalid credentials or expired customer session.',
                    403: 'Customer access is not permitted.',
                    422: 'Please check your login information.',
                    429: 'Too many requests. Please try again later.',
                };

                const error = new Error(
                    messages[response.status] ||
                    'Customer service is unavailable. Please try again.'
                );

                error.status = response.status;
                throw error;
            }

            const payload = await response.json();

            if (payload?.success !== true) {
                throw new Error('Invalid customer API response.');
            }

            return payload.data;
        } finally {
            clearTimeout(timeout);
        }
    }

    function validateCustomer(customer) {
        if (
            !customer ||
            typeof customer !== 'object' ||
            Array.isArray(customer) ||
            customer.id == null
        ) {
            throw new Error('Invalid customer account response.');
        }

        return customer;
    }

    async function login(username, password) {
        clearSession();

        const result = await request('/customer/login', {
            method: 'POST',
            body: {
                username: String(username).trim(),
                password,
            },
        });

        if (
            typeof result?.token !== 'string' ||
            !result.token.trim()
        ) {
            throw new Error('Customer authentication token is missing.');
        }

        const customer = validateCustomer(result.customer);

        storage.setItem(CUSTOMER_TOKEN_KEY, result.token);

        return customer;
    }

    async function me() {
        const token = getToken();

        if (!token) {
            return null;
        }

        try {
            return validateCustomer(
                await request('/customer/me', { token })
            );
        } catch (error) {
            if (
                (error.status === 401 || error.status === 403) &&
                getToken() === token
            ) {
                clearSession();
            }

            throw error;
        }
    }

    async function logout() {
        const token = getToken();

        // End the local session immediately, even if the API fails.
        clearSession();

        if (token) {
            await request('/customer/logout', {
                method: 'POST',
                token,
            });
        }
    }

    return {
        login,
        me,
        logout,
        clearSession,
    };
}
