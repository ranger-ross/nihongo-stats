import {describe, expect, it} from 'vitest';
import {buildBunProForecast, ghostSchedule, grammarProgress} from '../BunProDashboardData';

describe('BunPro dashboard', () => {
    it('counts all five SRS stages toward each level and the combined grammar total', () => {
        const empty = {beginner: 0, adept: 0, seasoned: 0, expert: 0, master: 0, total_count: 8};
        const grammar = {'5': {...empty, beginner: 1, master: 2}, '4': empty, '3': empty, '2': empty,
            '1': {...empty, adept: 1, seasoned: 2, expert: 3}};
        expect(grammarProgress({jlpt_progress: {grammar}})).toEqual([
            {level: 'N5', studied: 3, total: 8}, {level: 'N4', studied: 0, total: 8},
            {level: 'N3', studied: 0, total: 8}, {level: 'N2', studied: 0, total: 8},
            {level: 'N1', studied: 6, total: 8}, {level: 'All', studied: 9, total: 40}
        ]);
    });

    it('joins active ghosts to grammar, not to study questions with colliding IDs', () => {
        const next_review = '2025-01-01T10:00:00Z';
        const ghost = {is_slain: false, next_review, reviewable_id: 3};
        expect(ghostSchedule({reviews: {
            data: [{attributes: ghost}, {attributes: {...ghost, is_slain: true}}, {attributes: {...ghost, next_review: null}}],
            included: [
                {type: 'reviewable_base_attribute_mixed', attributes: {id: 3, type_pascal: 'GrammarPoint', level: 'JLPT4'}},
                {type: 'study_question', attributes: {id: 3, level: 'JLPT2'}}
            ]
        }})).toEqual([{level: 'N4', nextReview: next_review}]);
    });

    it('does not count overdue items twice or drop reviews left in the current hour from the cumulative forecast', () => {
        const now = new Date(2025, 0, 2, 12, 30);
        const reviews = [
            {level: 'N2' as const, nextReview: new Date(2025, 0, 2, 12, 15)},
            {level: 'N5' as const, nextReview: new Date(2025, 0, 2, 12, 45)},
            {level: 'N2' as const, nextReview: new Date(2025, 0, 2, 13)},
            {level: 'Other grammar' as const, nextReview: new Date(2025, 0, 3, 9)}
        ];
        const hours = buildBunProForecast(reviews, true, 2, 4, now);
        expect(hours[0]).toMatchObject({scheduled: 1, N2: 1, total: 6});
        expect(hours[1]).toMatchObject({scheduled: 0, total: 6});
        const days = buildBunProForecast(reviews, false, 2, 4, now);
        expect(days[0]).toMatchObject({N5: 1, N2: 1, scheduled: 2, total: 6});
        expect(days[1]).toMatchObject({'Other grammar': 1, scheduled: 1, total: 7});
    });
});
