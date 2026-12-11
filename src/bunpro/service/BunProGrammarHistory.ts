export type GrammarReviewIndex = {data: {attributes: {
    reviewable_type: string;
    reviewable_id: number;
    created_at: string;
    next_review: string | null;
    streak: number;
    complete: boolean;
    is_recurring_mastered: boolean;
}}[]};

type LearnedItem = {
    id: number;
    type_pascal: string;
    title: string;
    meaning: string;
    level: string;
};
export type LearnedContent = {reviewable: {data: {attributes: LearnedItem}}}[];

interface GrammarHistoryItem<TDate> {
    reviewableId: number;
    title: string;
    meaning: string;
    level: string;
    createdAt: TDate;
    nextReview: TDate | null;
    streak: number;
    complete: boolean;
    isRecurringMastered: boolean;
}

export type BunProGrammarHistoryItem = GrammarHistoryItem<Date>;

/** The review index has the dates; learned content has each item's title and JLPT level. */
export function joinGrammarHistory(index: GrammarReviewIndex, content: LearnedContent): GrammarHistoryItem<string>[] {
    const grammar = new Map<number, LearnedItem>();
    for (const {reviewable} of content) {
        const item = reviewable.data.attributes;
        if (item.type_pascal === 'GrammarPoint') grammar.set(item.id, item);
    }

    return index.data.map(({attributes: review}) => {
        const item = grammar.get(review.reviewable_id);
        if (review.reviewable_type !== 'GrammarPoint' || !item) {
            throw new Error('BunPro did not return matching grammar details for every review.');
        }
        return {
            reviewableId: item.id,
            title: item.title,
            meaning: item.meaning,
            level: item.level,
            createdAt: review.created_at,
            nextReview: review.next_review,
            streak: review.streak,
            complete: review.complete,
            isRecurringMastered: review.is_recurring_mastered,
        };
    });
}

export function parseGrammarHistory(history: GrammarHistoryItem<string>[]): BunProGrammarHistoryItem[] {
    return history.map(item => ({
        ...item,
        createdAt: new Date(item.createdAt),
        nextReview: item.nextReview === null ? null : new Date(item.nextReview),
    })).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
}
