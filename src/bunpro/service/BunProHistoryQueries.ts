import {useQuery} from '@tanstack/react-query';
import {fetchBunPro} from './BunProFrontend';
import {type GrammarReviewIndex, type LearnedContent, joinGrammarHistory, parseGrammarHistory} from './BunProGrammarHistory';

export type {BunProGrammarHistoryItem} from './BunProGrammarHistory';

export function useBunProGrammarHistory(enabled = true) {
    return useQuery({
        queryKey: ['bunpro', 'frontend', 'grammarHistory'],
        enabled,
        retry: false,
        staleTime: 5 * 60_000,
        queryFn: async () => {
            const index = await fetchBunPro<GrammarReviewIndex>('reviews/hydrate_reviewable_index?reviewable_type=GrammarPoint');
            if (!index.data.length) return [];
            const content = await fetchBunPro<LearnedContent>('user_stats/learned_content');
            return joinGrammarHistory(index, content);
        },
        select: parseGrammarHistory,
    });
}
