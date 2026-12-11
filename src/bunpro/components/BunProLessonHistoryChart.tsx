import {useMemo, useState} from 'react';
import {ArgumentAxis, Chart, Legend, Tooltip, ValueAxis} from '@devexpress/dx-react-chart-material-ui';
import {ArgumentAxis as Axis, ArgumentScale, BarSeries, EventTracker, Stack} from '@devexpress/dx-react-chart';
import {Card, CardContent, GridLegacy, MenuItem, Select, Typography} from '@mui/material';
import {getMonthName} from '../../util/DateUtils';
import {getVisibleLabelIndices, scaleBand} from '../../util/ChartUtils';
import PeriodSelector from '../../shared/PeriodSelector';
import ToolTipLabel from '../../shared/ToolTipLabel';
import {useDeviceInfo} from '../../hooks/useDeviceInfo';
import {grammarLevels, type GrammarPeriod, historyPeriods, lessonHistory} from '../service/BunProLessonChartData';
import type {BunProGrammarHistoryItem} from '../service/BunProGrammarHistory';

function BunProLessonHistoryChart({lessons}: {lessons: BunProGrammarHistoryItem[]}) {
    const [unit, setUnit] = useState<GrammarPeriod>('months');
    const [days, setDays] = useState(365);
    const {isMobile} = useDeviceInfo();
    const data = useMemo(() => lessonHistory(lessons, unit, days), [lessons, unit, days]);
    const levels = grammarLevels.filter(level => level !== 'Other' || data.some(point => point.Other));
    const labels = new Set(getVisibleLabelIndices(data, isMobile ? 3 : 6).map(i => data[i].date.getTime()));

    function DateLabel(props: Axis.LabelProps) {
        const date = new Date(props.text);
        return labels.has(date.getTime()) ? <ArgumentAxis.Label {...props} text={date.toLocaleDateString()}/> : null;
    }

    function LessonTooltip({targetItem}: Tooltip.ContentProps) {
        const point = data[targetItem.point];
        const date = unit === 'months' ? `${getMonthName(point.date, true)} ${point.date.getFullYear()}` : point.date.toLocaleDateString();
        return <>
            <ToolTipLabel title="Date" value={date}/><br/>
            <ToolTipLabel title="Total" value={point.total.toLocaleString()}/>
            {levels.map(level => point[level] ? <ToolTipLabel key={level} title={level} value={point[level]}/> : null)}
        </>;
    }

    return <Card style={{margin: '15px'}}><CardContent>
        <GridLegacy container>
            <GridLegacy item xs={12} md={4}>
                <Select<GrammarPeriod> size="small" value={unit} inputProps={{'aria-label': 'Group lessons by'}}
                        onChange={e => setUnit(e.target.value as GrammarPeriod)}>
                    <MenuItem value="days">Days</MenuItem>
                    <MenuItem value="weeks">Weeks</MenuItem>
                    <MenuItem value="months">Months</MenuItem>
                </Select>
            </GridLegacy>
            <GridLegacy item xs={12} md={4}><Typography variant="h5" align="center">Lessons</Typography></GridLegacy>
            <GridLegacy item xs={12} md={4} style={{textAlign: 'end'}}>
                <PeriodSelector options={historyPeriods} period={days} setPeriod={setDays}/>
            </GridLegacy>
        </GridLegacy>
        {!data.length ? <p>No grammar lessons in this period.</p> : <Chart data={data}>
            <ArgumentScale factory={scaleBand}/>
            <ArgumentAxis labelComponent={DateLabel} showTicks={false}/><ValueAxis/>
            {levels.map(level => <BarSeries key={level} name={level} valueField={level} argumentField="date"/>)}
            <Stack stacks={[{series: levels}]}/>
            <Legend position={isMobile ? 'bottom' : 'right'}/><EventTracker/><Tooltip contentComponent={LessonTooltip}/>
        </Chart>}
    </CardContent></Card>;
}

export default BunProLessonHistoryChart;
