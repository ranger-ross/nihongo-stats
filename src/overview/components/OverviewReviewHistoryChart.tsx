import { ArgumentAxis, Chart, Legend, Tooltip, ValueAxis } from '@devexpress/dx-react-chart-material-ui';
import React, { useMemo, useState } from "react";
import {
    ArgumentAxis as ArgumentAxisBase,
    ArgumentScale,
    BarSeries,
    EventTracker,
    SeriesRef,
    Stack
} from "@devexpress/dx-react-chart";
import { ANKI_COLORS, BUNPRO_COLORS } from '../../Constants';
import { Card, CardContent, CircularProgress, GridLegacy, Typography } from "@mui/material";
import { getVisibleLabelIndices, scaleBand } from "../../util/ChartUtils";
import PeriodSelector from "../../shared/PeriodSelector";
import { daysToMillis, truncDate } from "../../util/DateUtils";
import { useAnkiDecks } from "../../hooks/useAnkiDecks";
import { useBunProDailyReviews } from "../../bunpro/service/BunProQueries";
import { useAnkiConnection } from "../../hooks/useAnkiConnection";
import { useBunProApiKey } from "../../hooks/useBunProApiKey";
import { useAnkiReviewsByDeck } from "../../anki/service/AnkiQueries";
import { DeckReviews } from "../../anki/service/AnkiDataUtil";
import { useDeviceInfo } from "../../hooks/useDeviceInfo";

type DailyCount = {date: Date, anki: number, bunPro: number};

function aggregateDate(decks: DeckReviews[] | undefined, grammar: Record<string, number> | undefined, days: number) {
    const start = truncDate(Date.now() - daysToMillis(days - 1)).getTime();
    const counts = new Map<number, DailyCount>();
    function add(date: Date, platform: 'anki' | 'bunPro', count: number) {
        const time = date.getTime();
        if (time < start || count === 0) return;
        const day = counts.get(time) ?? {date, anki: 0, bunPro: 0};
        day[platform] += count;
        counts.set(time, day);
    }
    for (const deck of decks ?? []) {
        for (const review of deck.reviews) add(truncDate(review.reviewTime), 'anki', 1);
    }
    for (const [day, count] of Object.entries(grammar ?? {})) {
        // BunPro returns calendar days. Parsing as UTC shifts dates west of Greenwich.
        add(new Date(`${day}T00:00:00`), 'bunPro', count);
    }
    return Array.from(counts.values()).sort((a, b) => a.date.getTime() - b.date.getTime());
}

function calculateLabelPositions(data: DailyCount[]) {
    const numberOfLabels = data.length == 7 ? 7 : 6
    return getVisibleLabelIndices(data, numberOfLabels);
}

function OverviewReviewsHistoryChart() {
    const ankiSeriesName = 'Anki';
    const bunProSeriesName = 'BunPro';

    const isAnkiConnected = useAnkiConnection();

    const { apiKey: bpApiKey } = useBunProApiKey();

    const { isMobile } = useDeviceInfo();
    const [toolTipTargetItem, setToolTipTargetItem] = useState<SeriesRef>();
    const [daysToLookBack, setDaysToLookBack] = useState(30);
    const { decks: ankiDecks } = useAnkiDecks();

    // Anki
    const { data: ankiRawData, isLoading: isAnkiLoading, error: ankiError } = useAnkiReviewsByDeck(ankiDecks);
    ankiError && console.error(ankiError);
    const {data: grammar, isLoading: isBunProLoading, error: bunProError} = useBunProDailyReviews(!!bpApiKey);

    const isLoading = (isAnkiLoading && isAnkiConnected) || isBunProLoading;

    const chartData = useMemo(
        () => aggregateDate(ankiRawData, bpApiKey ? grammar : undefined, daysToLookBack),
        [ankiRawData, bpApiKey, grammar, daysToLookBack]
    );

    const showAnkiSeries = isAnkiConnected && !!ankiRawData?.some(deck => deck.reviews.length > 0);
    const showBunProSeries = !!bpApiKey && !!grammar;

    function onTooltipChange(target: SeriesRef) {
        let newTarget = target;
        if (target) {
            if (showBunProSeries && chartData[target.point].bunPro > 0) {
                newTarget = {
                    ...target,
                    series: bunProSeriesName
                }
            } else if (showAnkiSeries && chartData[target.point].anki > 0) {
                newTarget = {
                    ...target,
                    series: ankiSeriesName
                }
            }
        }
        setToolTipTargetItem(newTarget);
    }

    function ReviewsToolTip({ targetItem }: Tooltip.ContentProps) {
        const dp = chartData[targetItem.point];
        return (
            <>
                <p>Date: {dp.date.toLocaleDateString()}</p>
                {dp.anki > 0 ? (<p>Anki: {dp.anki}</p>) : null}
                {dp.bunPro > 0 ? (<p>BunPro: {dp.bunPro}</p>) : null}

            </>
        );
    }

    const visibleLabelIndices = calculateLabelPositions(chartData);

    function LabelWithDate(props: ArgumentAxisBase.LabelProps) {
        const date = props.text;
        if (!date) {
            return (<></>);
        }

        const index = chartData.findIndex(d => new Date(d.date).getTime() === new Date(date).getTime());

        if (!visibleLabelIndices.includes(index)) {
            return (<></>);
        }

        return (
            <>
                <ArgumentAxis.Label
                    {...props}
                    text={new Date(date).toLocaleDateString()}
                />
            </>
        );
    }

    return (
        <Card style={{ height: '100%' }}>
            <CardContent style={{ height: '100%' }}>
                <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                    <GridLegacy container>
                        <GridLegacy item xs={12} md={4} />
                        <GridLegacy item xs={12} md={4}>
                            <Typography variant={'h5'} style={{ textAlign: 'center', paddingBottom: '5px' }}>
                                Review History
                            </Typography>
                        </GridLegacy>


                        {isLoading ? (
                            <GridLegacy item container xs={12} justifyContent={'center'} style={{ padding: '10px' }}>
                                <CircularProgress />
                            </GridLegacy>
                        ) : (
                            <GridLegacy item xs={12} md={4} style={{ textAlign: 'end' }}>
                                <PeriodSelector period={daysToLookBack}
                                    setPeriod={setDaysToLookBack}
                                    options={[
                                        { value: 7, text: '7' },
                                        { value: 14, text: '14' },
                                        { value: 30, text: '30' },
                                        { value: 90, text: '3 Mon' },
                                        { value: 180, text: '6 Mon' },
                                        { value: 365, text: '1 Yr' },
                                        { value: 10_000, text: 'All' },
                                    ]}
                                />
                            </GridLegacy>
                        )}
                    </GridLegacy>

                    {bunProError && <Typography role="alert">BunPro history unavailable: {bunProError.message}</Typography>}
                    {!isLoading && !!chartData ? (
                        <div style={{ flexGrow: '1' }}>
                            <Chart data={chartData}>
                                <ArgumentScale factory={scaleBand} />
                                <ArgumentAxis labelComponent={LabelWithDate} />
                                <ValueAxis />

                                {showAnkiSeries ? (
                                    <BarSeries
                                        name="Anki"
                                        valueField="anki"
                                        argumentField="date"
                                        color={ANKI_COLORS.lightGreen}
                                    />
                                ) : null}

                                {showBunProSeries ? (
                                    <BarSeries
                                        name="BunPro"
                                        valueField="bunPro"
                                        argumentField="date"
                                        color={BUNPRO_COLORS.blue}
                                    />
                                ) : null}

                                <Stack
                                    stacks={[{ series: ['Anki', "BunPro"] }]}
                                />

                                <Legend position={isMobile ? 'bottom' : 'right'} />
                                <EventTracker />
                                <Tooltip
                                    targetItem={toolTipTargetItem}
                                    onTargetItemChange={onTooltipChange}
                                    contentComponent={ReviewsToolTip}
                                />
                            </Chart>
                        </div>
                    ) : null}
                </div>
            </CardContent>
        </Card>
    );
}

export default OverviewReviewsHistoryChart;
