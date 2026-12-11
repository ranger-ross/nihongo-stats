import {Alert, CircularProgress} from '@mui/material';
import {RoutePaths} from '../Routes';
import {useBunProApiKey} from '../hooks/useBunProApiKey';
import RequireOrRedirect from '../shared/RequireOrRedirect';
import BunProLessonHistoryChart from './components/BunProLessonHistoryChart';
import BunProTotalGrammarPointsChart from './components/BunProTotalGrammarPointsChart';
import {useBunProGrammarHistory} from './service/BunProHistoryQueries';

function BunProHistoryContent() {
    const {data, error} = useBunProGrammarHistory();
    return <div>
        {error && <Alert severity="error" sx={{m: 2}}>Could not load grammar history: {error.message}</Alert>}
        {data ? <>
            <BunProLessonHistoryChart lessons={data}/>
            <BunProTotalGrammarPointsChart lessons={data}/>
        </> : !error && <CircularProgress aria-label="Loading grammar history" sx={{m: 2}}/>}
    </div>;
}

function BunProHistory() {
    const {apiKey} = useBunProApiKey();
    return <RequireOrRedirect resource={apiKey} redirectPath={RoutePaths.bunproLogin.path}>
        <BunProHistoryContent/>
    </RequireOrRedirect>;
}

export default BunProHistory;
