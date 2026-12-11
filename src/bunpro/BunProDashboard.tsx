import {Alert, CircularProgress} from '@mui/material';
import {RoutePaths} from '../Routes';
import {useBunProApiKey} from '../hooks/useBunProApiKey';
import {BunProWelcomeTile} from './components/BunProWelcomeTile';
import {BunProJLPTTile} from './components/BunProJLPTTile';
import BunProUpcomingReviewsChart from './components/BunProUpcomingReviewsChart';
import RequireOrRedirect from '../shared/RequireOrRedirect';
import {useBunProUser} from './service/BunProQueries';
import {useBunProDue, useBunProJlptProgress, useBunProSchedule} from './service/BunProDashboardQueries';

function BunProDashboardContent() {
    const user = useBunProUser();
    const due = useBunProDue();
    const progress = useBunProJlptProgress();
    const schedule = useBunProSchedule();
    const queries = [user, due, progress, schedule];
    const errors = [...new Set(queries.flatMap(q => q.error ? [q.error.message] : []))];

    return (
        <div style={{display: 'flex', flexDirection: 'column', margin: 10, gap: 10}}>
            {errors.map(message => <Alert severity="error" key={message}>{message}</Alert>)}
            {queries.some(q => q.isLoading) && <CircularProgress aria-label="Loading BunPro dashboard"/>}
            <div style={{display: 'flex', flexWrap: 'wrap', gap: 10}}>
                <div style={{display: 'flex', flexDirection: 'column', gap: 10, flex: '1 1 380px', minWidth: 0}}>
                    {user.data && due.data && (
                        <BunProWelcomeTile username={user.data.username} pendingReviewsCount={due.data.total_due_grammar}/>
                    )}
                    {user.data && progress.data && <BunProJLPTTile user={user.data} progress={progress.data}/>}
                </div>
                <div style={{flex: '2 1 540px', minWidth: 0}}>
                    {schedule.data && due.data && (
                        <BunProUpcomingReviewsChart reviews={schedule.data} pendingReviewsCount={due.data.total_due_grammar}/>
                    )}
                </div>
            </div>
        </div>
    );
}

function BunProDashboard() {
    const {apiKey} = useBunProApiKey();
    return (
        <RequireOrRedirect resource={apiKey} redirectPath={RoutePaths.bunproLogin.path}>
            <BunProDashboardContent/>
        </RequireOrRedirect>
    );
}

export default BunProDashboard;
