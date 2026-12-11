import {addDays, hoursToMillis, truncDate} from '../../util/DateUtils';

export const jlptLevels = ['N5', 'N4', 'N3', 'N2', 'N1'] as const;
type JlptLevel = typeof jlptLevels[number];
export type ForecastLevel = JlptLevel | 'Other grammar';

export type BunProScheduledReview = {level: ForecastLevel, nextReview: Date};

export function forecastLevel(level: string): ForecastLevel {
    switch (level) {
        case 'JLPT5': return 'N5';
        case 'JLPT4': return 'N4';
        case 'JLPT3': return 'N3';
        case 'JLPT2': return 'N2';
        case 'JLPT1': return 'N1';
        default: return 'Other grammar';
    }
}

type StageCounts = {
    beginner: number, adept: number, seasoned: number, expert: number, master: number, total_count: number
};
export type DashboardStatsResponse = {jlpt_progress: {grammar: Record<string, StageCounts>}};
export type ProgressRow = {level: JlptLevel | 'All', studied: number, total: number};

export function grammarProgress(response: DashboardStatsResponse): ProgressRow[] {
    const rows: ProgressRow[] = [];
    const all: ProgressRow = {level: 'All', studied: 0, total: 0};
    for (const level of jlptLevels) {
        const counts = response.jlpt_progress.grammar[level.slice(1)];
        const studied = counts.beginner + counts.adept + counts.seasoned + counts.expert + counts.master;
        if (!Number.isInteger(studied) || !Number.isInteger(counts.total_count)) {
            throw new Error('BunPro returned incomplete JLPT progress.');
        }
        rows.push({level, studied, total: counts.total_count});
        all.studied += studied;
        all.total += counts.total_count;
    }
    rows.push(all);
    return rows;
}

type Ghost = {reviewable_id: number, is_slain: boolean, next_review: string | null};
export type GhostResponse = {reviews: {
    data: {attributes: Ghost}[],
    included?: {type: string, attributes: {id: number, level?: string, type_pascal?: string}}[]
}};

// Keep only schedule data in the query cache, not included study questions or user answers.
export function ghostSchedule({reviews}: GhostResponse) {
    const levels = new Map<number, ForecastLevel>();
    for (const {type, attributes} of reviews.included ?? []) {
        if (type === 'reviewable_base_attribute_mixed' && attributes.type_pascal === 'GrammarPoint' && attributes.level) {
            levels.set(attributes.id, forecastLevel(attributes.level));
        }
    }
    const result: {level: ForecastLevel, nextReview: string}[] = [];
    for (const {attributes} of reviews.data) {
        if (attributes.is_slain || attributes.next_review === null) continue;
        const level = levels.get(attributes.reviewable_id);
        if (!level || !Number.isFinite(Date.parse(attributes.next_review))) {
            throw new Error('BunPro returned an incomplete ghost review schedule.');
        }
        result.push({level, nextReview: attributes.next_review});
    }
    return result;
}

export type ForecastBucket = Record<ForecastLevel, number> & {date: number, total: number, scheduled: number};

export function buildBunProForecast(reviews: readonly BunProScheduledReview[], hours: boolean, period: number, due: number, now: Date) {
    // Hourly bars start on the next full hour. Reviews between now and that boundary
    // are already part of the cumulative count by the time the first bar ends.
    const hour = hoursToMillis(1);
    const start = hours ? now.getTime() + hour - (now.getMinutes() * 60_000 + now.getSeconds() * 1000 + now.getMilliseconds()) : truncDate(now).getTime();
    const buckets: ForecastBucket[] = [];
    const byDay = new Map<number, ForecastBucket>();
    for (let i = 0; i < period; i++) {
        const date = hours ? start + i * hour : addDays(start, i).getTime();
        const bucket = {date, N5: 0, N4: 0, N3: 0, N2: 0, N1: 0, 'Other grammar': 0, total: 0, scheduled: 0};
        buckets.push(bucket);
        if (!hours) byDay.set(date, bucket);
    }
    let total = due;
    for (const {nextReview, level} of reviews) {
        const time = nextReview.getTime();
        if (time <= now.getTime()) continue; // Already represented by the due count.
        if (time < start) {
            total++;
            continue;
        }
        const bucket = hours ? buckets[Math.floor((time - start) / hour)] : byDay.get(truncDate(nextReview).getTime());
        if (bucket) {
            bucket[level]++;
            bucket.scheduled++;
        }
    }
    for (const bucket of buckets) {
        total += bucket.scheduled;
        bucket.total = total;
    }
    return buckets;
}
