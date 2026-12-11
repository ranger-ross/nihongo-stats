import {useQuery} from '@tanstack/react-query';
import {queryClient} from '../../App';
import {fetchBunPro, getBunProProfile} from './BunProFrontend';

export const bunProProfileKey = ['bunpro', 'frontend', 'user'] as const;

export function useBunProUser(enabled = true) {
    return useQuery({
        queryKey: bunProProfileKey,
        queryFn: () => getBunProProfile(),
        enabled,
        staleTime: 5 * 60_000,
        retry: false,
    });
}

export function useBunProDailyReviews(enabled: boolean) {
    return useQuery({
        queryKey: ['bunpro', 'frontend', 'daily-reviews'],
        queryFn: async () => {
            const {grammar} = await fetchBunPro<{grammar: Record<string, number>}>('user_stats/review_heatmap');
            if (!grammar || typeof grammar !== 'object' || Array.isArray(grammar) || !Object.entries(grammar).every(
                ([day, count]) => /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isSafeInteger(count) && count >= 0
            )) {
                throw new Error('BunPro returned unrecognized daily review counts.');
            }
            return grammar;
        },
        enabled,
        staleTime: 15 * 60_000,
        retry: false,
    });
}

export function invalidBunProQueries() {
    return queryClient.invalidateQueries({queryKey: ['bunpro']});
}
