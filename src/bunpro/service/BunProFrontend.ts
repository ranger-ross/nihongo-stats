import {APP_URLS} from '../../Constants';

export const BUNPRO_API_KEY = 'bunpro-api-key';

export async function fetchBunPro<T>(route: string, token = localStorage.getItem(BUNPRO_API_KEY)): Promise<T> {
    if (!token) throw new Error('Connect your BunPro account first.');

    const url = new URL(`${APP_URLS.bunproApi}/${route}`);
    url.searchParams.set('dangerously_authenticate_using_api_token', 'true');
    const response = await fetch(`${APP_URLS.apiProxy}/${url}`, {
        headers: {Authorization: `Token token=${token}`, 'X-Requested-With': 'nihongostats', Accept: 'application/json'},
        credentials: 'omit',
        cache: 'no-store',
        redirect: 'error',
    });
    if (response.status === 401) throw new Error('BunPro rejected the API key. Check your key in BunPro settings.');
    if (response.status === 429) throw new Error('BunPro is limiting requests. Try again later.');
    if (!response.ok) throw new Error(`BunPro request failed (HTTP ${response.status}).`);
    return response.json();
}

type UserResponse = {user: {data: {id: string, attributes: {
    username: string, level: number, xp: number, prev_level_xp: number, next_level_xp: number
}}}};

export interface BunProProfile {
    id: string;
    username: string;
    level: number;
    xp: number;
    prevLevelXp: number;
    nextLevelXp: number;
}

export async function getBunProProfile(token?: string): Promise<BunProProfile> {
    const {user} = await fetchBunPro<UserResponse>('user', token);
    const profile = user?.data;
    if (typeof profile?.id !== 'string' || typeof profile.attributes?.username !== 'string') {
        throw new Error('BunPro returned an unrecognized profile.');
    }
    const {username, level, xp, prev_level_xp, next_level_xp} = profile.attributes;
    if (![level, xp, prev_level_xp, next_level_xp].every(Number.isFinite)) {
        throw new Error('BunPro returned unrecognized XP data.');
    }
    return {id: profile.id, username, level, xp, prevLevelXp: prev_level_xp, nextLevelXp: next_level_xp};
}

