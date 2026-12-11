import {afterEach, describe, expect, it, vi} from 'vitest';
import {BUNPRO_API_KEY, fetchBunPro, getBunProProfile} from '../BunProFrontend';

afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
});

describe('BunPro frontend requests', () => {
    it('preserves route filters and sends the saved token only in the authorization header', async () => {
        localStorage.setItem(BUNPRO_API_KEY, 'test-secret');
        const request = vi.fn().mockResolvedValue({ok: true, json: async () => []});
        vi.stubGlobal('fetch', request);
        await fetchBunPro('reviews/hydrate_reviewable_index?reviewable_type=GrammarPoint');
        const [url, options] = request.mock.calls[0];
        expect(new URL(url).searchParams.get('reviewable_type')).toBe('GrammarPoint');
        expect(new URL(url).searchParams.get('dangerously_authenticate_using_api_token')).toBe('true');
        expect(url).not.toContain('test-secret');
        expect(options.headers.Authorization).toBe('Token token=test-secret');
    });

    it.each([[401, /rejected the API key/], [429, /limiting requests/]] as const)(
        'reports HTTP %s without retrying or saving a candidate key', async (status, message) => {
            const request = vi.fn().mockResolvedValue({ok: false, status});
            vi.stubGlobal('fetch', request);
            await expect(getBunProProfile('candidate')).rejects.toThrow(message);
            expect(request).toHaveBeenCalledTimes(1);
            expect(localStorage.getItem(BUNPRO_API_KEY)).toBeNull();
        });

    it('rejects a changed profile response instead of accepting a key', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ok: true, json: async () => ({user: {data: {}}})}));
        await expect(getBunProProfile('candidate')).rejects.toThrow('unrecognized profile');
    });
});
