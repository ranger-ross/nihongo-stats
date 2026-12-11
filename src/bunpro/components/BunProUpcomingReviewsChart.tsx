import {useCallback, useMemo, useState} from "react";
import {Card, CardContent, Typography} from "@mui/material";
import PeriodSelector from "../../shared/PeriodSelector";
import {ArgumentAxis, Chart, ScatterSeries, Tooltip, ValueAxis,} from '@devexpress/dx-react-chart-material-ui';
import {
    ArgumentScale,
    BarSeries,
    EventTracker,
    LineSeries,
    SeriesRef,
    Stack,
    ValueScale
} from "@devexpress/dx-react-chart";
import FilterableLegend from "../../shared/FilterableLegend";
import {
    createUpcomingReviewsChartBarLabel,
    createUpcomingReviewsChartLabel,
    formatTimeUnitLabelText,
    UnitSelector,
    UpcomingReviewPeriods,
    UpcomingReviewsScatterPoint,
    UpcomingReviewUnits
} from "../../util/UpcomingReviewChartUtils";
import {useDeviceInfo} from "../../hooks/useDeviceInfo";
import {AppStyles} from "../../util/TypeUtils";
import {scaleBand} from "../../util/ChartUtils";
import {buildBunProForecast, BunProScheduledReview, ForecastLevel, jlptLevels} from "../service/BunProDashboardData";

const styles: AppStyles = {
    container: {
        display: 'flex',
        flexDirection: 'column',
        height: '100%'
    },
    headerContainer: {
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: '15px',
        alignItems: 'center'
    }
};

type BunProUpcomingReviewsChartProps = {
    reviews: BunProScheduledReview[],
    pendingReviewsCount: number
};

function BunProUpcomingReviewsChart({reviews, pendingReviewsCount}: BunProUpcomingReviewsChartProps) {
    const [targetItem, setTargetItem] = useState<SeriesRef>();
    const [period, setPeriod] = useState(UpcomingReviewUnits.hours.default);
    const [unit, setUnit] = useState(UpcomingReviewUnits.hours);
    const {isMobile} = useDeviceInfo();

    const chartData = useMemo(
        () => buildBunProForecast(reviews, unit === UpcomingReviewUnits.hours, period, pendingReviewsCount, new Date()),
        [reviews, period, unit, pendingReviewsCount]
    );

    const levels = useMemo<ForecastLevel[]>(() => chartData.some(dp => dp['Other grammar'] > 0)
        ? [...jlptLevels, 'Other grammar'] : [...jlptLevels], [chartData]);
    const maxScale = Math.max(5, ...chartData.map(dp => dp.scheduled)) * 1.15;
    const getTopSeries = useCallback((point: number) => levels.findLast(level => chartData[point]?.[level] > 0), [levels, chartData]);
    const BarWithLabel = useMemo(() => createUpcomingReviewsChartBarLabel((series, index) =>
        levels[series] === getTopSeries(index)), [levels, getTopSeries]);
    const LabelWithDate = useMemo(() => createUpcomingReviewsChartLabel(unit, isMobile), [unit, isMobile]);

    const ReviewsToolTip = useMemo(() => (
        function ReviewsToolTip({targetItem}: Tooltip.ContentProps) {
            const dp = chartData[targetItem.point];
            const rowStyle = {display: 'flex', justifyContent: 'space-between', gap: '10px'};

            const isTotal = targetItem.series.toLowerCase().startsWith('total');
            return (
                <>
                    <div style={rowStyle}>
                        <div>{unit.key == UpcomingReviewUnits.hours.key ? 'Time' : 'Date'}:</div>
                        <div>{formatTimeUnitLabelText(unit, dp.date, true).primary}</div>
                    </div>

                    {isTotal ? (
                        <div style={rowStyle}>
                            <div>Total:</div>
                            <div>{dp.total}</div>
                        </div>
                    ) : (
                        levels.map(level => (
                            dp[level] ? (
                                <div key={level} style={rowStyle}>
                                    <div>{level}:</div>
                                    <div>{dp[level]}</div>
                                </div>
                            ) : null
                        ))
                    )}
                </>
            );
        }
    ), [chartData, levels, unit]);

    return (
        <Card style={{height: '100%'}}>
            <CardContent style={{height: '100%'}}>
                <div style={styles.container}>
                    <div style={styles.headerContainer}>

                        <UnitSelector
                            unit={unit}
                            onChange={unit => {
                                setTargetItem(undefined);
                                setPeriod(unit.default);
                                setUnit(unit);
                            }}
                            options={[
                                UpcomingReviewUnits.hours,
                                UpcomingReviewUnits.days,
                            ]}
                        />

                        <Typography variant={'h6'} align={'center'}>
                            Upcoming Reviews
                        </Typography>

                        <PeriodSelector period={period}
                                        setPeriod={value => {
                                            setTargetItem(undefined);
                                            setPeriod(value);
                                        }}
                                        options={unit === UpcomingReviewUnits.days ?
                                            UpcomingReviewPeriods.days : UpcomingReviewPeriods.hours}
                        />
                    </div>

                        <div style={{flexGrow: '1'}}>
                            <Chart data={chartData}>

                                <ValueScale name="total"
                                            modifyDomain={() => [0, Math.max(1, chartData[chartData.length - 1].total)]}/>

                                <ValueScale name="daily"
                                            modifyDomain={() => [0, maxScale]}/>

                                <ValueAxis scaleName="total"/>
                                <ArgumentScale factory={scaleBand}/>
                                <ArgumentAxis labelComponent={LabelWithDate}/>

                                {levels.map(level => (
                                    <BarSeries
                                        key={level}
                                        name={level}
                                        valueField={level}
                                        argumentField="date"
                                        scaleName="daily"
                                        pointComponent={BarWithLabel}
                                    />
                                ))}

                                <LineSeries
                                    name="Total"
                                    valueField="total"
                                    argumentField="date"
                                    color={'#a45bff'}
                                    scaleName="total"
                                />

                                <ScatterSeries
                                    name="total-points"
                                    valueField="total"
                                    argumentField="date"
                                    color={'#a45bff'}
                                    scaleName="total"
                                    pointComponent={UpcomingReviewsScatterPoint}
                                />

                                <Stack
                                    stacks={[{series: levels}]}
                                />

                                <FilterableLegend
                                    filterItems={[
                                        'total-points'
                                    ]}
                                    position={isMobile ? 'bottom' : 'right'}
                                />
                                <EventTracker/>
                                <Tooltip targetItem={!!targetItem && !targetItem.series.toLowerCase().includes('total')
                                    ? {...targetItem, series: getTopSeries(targetItem.point) ?? targetItem.series} : targetItem}
                                         onTargetItemChange={setTargetItem}
                                         contentComponent={ReviewsToolTip}
                                />
                            </Chart>
                        </div>

                </div>
            </CardContent>
        </Card>
    );
}

export default BunProUpcomingReviewsChart;
