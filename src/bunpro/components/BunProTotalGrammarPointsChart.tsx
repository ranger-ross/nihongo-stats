import {useMemo, useState} from 'react';
import {ArgumentAxis, Chart, Legend, Tooltip, ValueAxis} from '@devexpress/dx-react-chart-material-ui';
import {ArgumentAxis as Axis, ArgumentScale, EventTracker, LineSeries} from '@devexpress/dx-react-chart';
import {Card, CardContent, GridLegacy, Typography} from '@mui/material';
import {addDays, truncDate} from '../../util/DateUtils';
import {getVisibleLabelIndices, scaleBand} from '../../util/ChartUtils';
import PeriodSelector from '../../shared/PeriodSelector';
import {useDeviceInfo} from '../../hooks/useDeviceInfo';
import {allDays, grammarLevels, type GrammarSeries, historyPeriods, totalGrammarHistory} from '../service/BunProLessonChartData';
import type {BunProGrammarHistoryItem} from '../service/BunProGrammarHistory';

function BunProTotalGrammarPointsChart({lessons}: {lessons: BunProGrammarHistoryItem[]}) {
    const [days, setDays] = useState(allDays);
    const {isMobile} = useDeviceInfo();
    const history = useMemo(() => totalGrammarHistory(lessons), [lessons]);
    const data = useMemo(() => {
        if (days === allDays) return history;
        const start = addDays(truncDate(Date.now()), 1 - days);
        return history.filter(point => point.date >= start);
    }, [history, days]);
    const levels = grammarLevels.filter(level => level !== 'Other' || data[data.length - 1]?.Other);
    const labels = new Set(getVisibleLabelIndices(data, isMobile ? 3 : 6).map(i => data[i].date.getTime()));

    function DateLabel(props: Axis.LabelProps) {
        const date = new Date(props.text);
        return labels.has(date.getTime()) ? <ArgumentAxis.Label {...props} text={date.toLocaleDateString()}/> : null;
    }

    function GrammarTooltip({targetItem}: Tooltip.ContentProps) {
        const point = data[targetItem.point];
        const value = targetItem.series === 'Total' ? point.total : point[targetItem.series as GrammarSeries];
        return <><p>{point.date.toLocaleDateString()}</p><p>{targetItem.series}: {value?.toLocaleString()}</p></>;
    }

    return <Card style={{margin: '15px'}}><CardContent>
        <GridLegacy container>
            <GridLegacy item xs={12} md={4}/>
            <GridLegacy item xs={12} md={4}><Typography variant="h5" align="center">Total Grammar Points</Typography></GridLegacy>
            <GridLegacy item xs={12} md={4} style={{textAlign: 'end'}}>
                <PeriodSelector options={historyPeriods} period={days} setPeriod={setDays}/>
            </GridLegacy>
        </GridLegacy>
        {!data.length ? <p>No grammar lessons in this period.</p> : <Chart data={data}>
            <ArgumentScale factory={scaleBand}/>
            <ArgumentAxis labelComponent={DateLabel} showTicks={false}/><ValueAxis/>
            {levels.map(level => <LineSeries key={level} name={level} valueField={level} argumentField="date"/>)}
            <LineSeries name="Total" valueField="total" argumentField="date"/>
            <Legend position={isMobile ? 'bottom' : 'right'}/><EventTracker/><Tooltip contentComponent={GrammarTooltip}/>
        </Chart>}
    </CardContent></Card>;
}

export default BunProTotalGrammarPointsChart;
