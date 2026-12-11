import {useMemo} from 'react';
import {useQuery} from '@tanstack/react-query';
import {fetchBunPro} from './BunProFrontend';
import {useBunProGrammarHistory} from './BunProHistoryQueries';
import {
    BunProScheduledReview, DashboardStatsResponse, forecastLevel, GhostResponse, ghostSchedule, grammarProgress
} from './BunProDashboardData';

const minute = 60_000;
type DueCounts = {total_due_grammar: number, total_due_vocab: number};

export function useBunProDue(enabled = true) {
    return useQuery({
        queryKey: ['bunpro', 'frontend', 'due'],
        queryFn: async () => {
            const due = await fetchBunPro<DueCounts>('user/due');
            if (!Number.isInteger(due.total_due_grammar) || !Number.isInteger(due.total_due_vocab)) {
                throw new Error('BunPro returned incomplete due counts.');
            }
            return due;
        },
        enabled, retry: false, staleTime: minute
    });
}

export function useBunProJlptProgress() {
    return useQuery({
        queryKey: ['bunpro', 'frontend', 'grammar-jlpt-progress'],
        queryFn: async () => grammarProgress(await fetchBunPro<DashboardStatsResponse>('user_stats/dashboard_combined')),
        retry: false, staleTime: 5 * minute
    });
}

export function useBunProSchedule(enabled = true) {
    const grammar = useBunProGrammarHistory(enabled);
    const ghosts = useQuery({
        queryKey: ['bunpro', 'frontend', 'grammar-ghost-schedule'],
        queryFn: async () => ghostSchedule(await fetchBunPro<GhostResponse>('user_stats/srs_ghost_level_details?reviewable_type=GrammarPoint')),
        enabled, retry: false, staleTime: 5 * minute
    });
    const data = useMemo(() => {
        if (!grammar.data || !ghosts.data) return undefined;
        const schedule: BunProScheduledReview[] = [];
        for (const item of grammar.data) {
            if (item.nextReview && (item.streak < 12 || item.isRecurringMastered)) {
                schedule.push({level: forecastLevel(item.level), nextReview: item.nextReview});
            }
        }
        for (const ghost of ghosts.data) schedule.push({level: ghost.level, nextReview: new Date(ghost.nextReview)});
        return schedule;
    }, [grammar.data, ghosts.data]);
    return {data, isLoading: grammar.isLoading || ghosts.isLoading, error: grammar.error ?? ghosts.error};
}
