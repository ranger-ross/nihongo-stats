import {addDays, truncDate, truncMonth, truncWeek} from '../../util/DateUtils';
import type {BunProGrammarHistoryItem} from './BunProGrammarHistory';

export const grammarLevels = ['N5', 'N4', 'N3', 'N2', 'N1', 'Other'] as const;
export type GrammarSeries = typeof grammarLevels[number];
const jlptSeries: Partial<Record<string, GrammarSeries>> = {JLPT5: 'N5', JLPT4: 'N4', JLPT3: 'N3', JLPT2: 'N2', JLPT1: 'N1'};
export type GrammarPeriod = 'days' | 'weeks' | 'months';
export const allDays = -1;
export const historyPeriods = [
    {value: 30, text: '1 Mon'}, {value: 60, text: '2 Mon'}, {value: 90, text: '3 Mon'},
    {value: 180, text: '6 Mon'}, {value: 365, text: '1 Yr'}, {value: allDays, text: 'All'},
];

type Lesson = Pick<BunProGrammarHistoryItem, 'level' | 'createdAt'>;
type Bucket = {date: Date; total: number} & Partial<Record<GrammarSeries, number>>;

function countLesson(bucket: Bucket, lesson: Lesson) {
    const series = jlptSeries[lesson.level] ?? 'Other';
    bucket[series] = (bucket[series] ?? 0) + 1;
    bucket.total++;
}

function nextPeriod(date: Date, unit: GrammarPeriod) {
    return unit === 'months' ? new Date(date.getFullYear(), date.getMonth() + 1, 1) : addDays(date, unit === 'weeks' ? 7 : 1);
}

// Input from parseGrammarHistory is ordered by creation time (oldest first).
export function lessonHistory(lessons: readonly Lesson[], unit: GrammarPeriod, days: number, now = new Date()): Bucket[] {
    if (!lessons.length) return [];
    const truncate = {days: truncDate, weeks: truncWeek, months: truncMonth}[unit];
    const first = truncate(days === allDays ? lessons[0].createdAt : addDays(now, 1 - days));
    const end = truncate(now);
    let i = 0;
    while (i < lessons.length && lessons[i].createdAt < first) i++;
    if (i === lessons.length) return [];

    const data: Bucket[] = [];
    for (let date = first; date <= end;) {
        const next = nextPeriod(date, unit);
        const bucket = {date, total: 0, N5: 0, N4: 0, N3: 0, N2: 0, N1: 0, Other: 0};
        while (i < lessons.length && lessons[i].createdAt < next) countLesson(bucket, lessons[i++]);
        data.push(bucket);
        date = next;
    }
    return data;
}

export function totalGrammarHistory(lessons: readonly Lesson[]): Bucket[] {
    const data: Bucket[] = [];
    let last: Bucket | undefined;
    for (const lesson of lessons) {
        const date = truncDate(lesson.createdAt);
        if (!last || date.getTime() !== last.date.getTime()) {
            last = {...last, total: last?.total ?? 0, date};
            data.push(last);
        }
        countLesson(last, lesson);
    }
    return data;
}
