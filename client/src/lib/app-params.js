import { getAccessToken } from '@base44/sdk';

const isNode = typeof window === 'undefined';

const isClearAccessTokenRequested = () =>
	!isNode && new URLSearchParams(window.location.search).get("clear_access_token") === 'true';

const clearStoredAccessToken = () => {
	window.localStorage.removeItem('base44_access_token');
	window.localStorage.removeItem('token');
}

const DEFAULT_APP_ID = '6ab9f1da14963fda8e6000f7';

const getAppParams = () => {
	if (isClearAccessTokenRequested()) {
		clearStoredAccessToken();
	}
	const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
	return {
		appId: import.meta.env.VITE_BASE44_APP_ID || DEFAULT_APP_ID,
		token: getAccessToken(),
		functionsVersion: import.meta.env.VITE_BASE44_FUNCTIONS_VERSION,
		appBaseUrl: (import.meta.env.VITE_BASE44_APP_BASE_URL || apiBaseUrl || '').trim().replace(/\/+$/, ''),
		apiBaseUrl,
	}
}


export const appParams = {
	...getAppParams()
}
