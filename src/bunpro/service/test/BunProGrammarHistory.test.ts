import {describe, expect, it} from 'vitest';
import {joinGrammarHistory, parseGrammarHistory} from '../BunProGrammarHistory';
import {allDays, lessonHistory, totalGrammarHistory} from '../BunProLessonChartData';

const review = {reviewable_type: 'GrammarPoint', reviewable_id: 2, created_at: '2024-01-10T12:00:00Z',
    next_review: null, streak: 12, complete: true, is_recurring_mastered: false};
const grammar = {id: 2, type_pascal: 'GrammarPoint', title: 'だけ', meaning: 'only', level: 'JLPT5'};

describe('BunPro grammar history', () => {
    it('keeps grammar and vocabulary IDs separate and orders reviews by creation date', () => {
        const nextReview = '2024-02-03T15:00:00Z';
        const index = {data: [{attributes: review}, {attributes: {...review, reviewable_id: 1,
            created_at: '2024-01-02T12:00:00Z', next_review: nextReview}}]};
        const learned = [grammar, {...grammar, id: 1, level: 'JLPT3'}, {...grammar, type_pascal: 'Vocab', level: 'JLPT1'}];
        const rows = parseGrammarHistory(joinGrammarHistory(index, learned.map(attributes => ({reviewable: {data: {attributes}}}))));
        expect(rows.map(row => [row.reviewableId, row.level, row.nextReview])).toEqual([
            [1, 'JLPT3', new Date(nextReview)], [2, 'JLPT5', null],
        ]);
    });

    it('does not present a partial lesson history when the matching grammar detail is missing', () => {
        expect(() => joinGrammarHistory({data: [{attributes: review}]}, [])).toThrow('matching grammar');
    });

    it('counts local calendar periods, including the first lesson and months without lessons', () => {
        const lessons = [
            {createdAt: new Date(2024, 0, 31), level: 'JLPT5'},
            {createdAt: new Date(2024, 2, 1), level: 'JLPT5'},
            {createdAt: new Date(2024, 2, 1, 18), level: 'Non-JLPT'},
        ];
        const months = lessonHistory(lessons, 'months', allDays, new Date(2024, 2, 5));
        expect(months.map(point => [point.date, point.total, point.N5, point.Other])).toEqual([
            [new Date(2024, 0, 1), 1, 1, 0], [new Date(2024, 1, 1), 0, 0, 0], [new Date(2024, 2, 1), 2, 1, 1],
        ]);
        expect(totalGrammarHistory(lessons)).toEqual([
            {date: new Date(2024, 0, 31), total: 1, N5: 1},
            {date: new Date(2024, 2, 1), total: 3, N5: 2, Other: 1},
        ]);
    });
});
