import {Card, CardContent, LinearProgress, Typography} from '@mui/material';
import {BUNPRO_COLORS} from '../../Constants';
import {ProgressRow} from '../service/BunProDashboardData';
import {BunProProfile} from '../service/BunProFrontend';

export function BunProJLPTTile({user, progress}: {user: BunProProfile, progress: ProgressRow[]}) {
    const xpRange = user.nextLevelXp - user.prevLevelXp;
    return (
        <Card>
            <CardContent>
                <Typography variant="h6">Level {user.level} Progress</Typography>
                <Typography variant="caption" color="textSecondary">
                    {user.nextLevelXp - user.xp} XP to level {user.level + 1}
                </Typography>
                <LinearProgress variant="determinate" color="inherit" aria-label="Level progress"
                                style={{color: BUNPRO_COLORS.blue, margin: '4px 0 16px'}}
                                value={xpRange > 0 ? (user.xp - user.prevLevelXp) * 100 / xpRange : 0}/>

                <Typography variant="h6">JLPT Grammar Progress</Typography>
                {progress.map(({level, studied, total}) => (
                    <div key={level} style={{display: 'flex', alignItems: 'center', gap: 10, marginTop: level === 'All' ? 15 : 0}}>
                        <p>{level}</p>
                        <LinearProgress variant="determinate" color="inherit" aria-label={`${level} grammar progress`}
                                        style={{flexGrow: 1, color: BUNPRO_COLORS.blue}}
                                        value={total > 0 ? studied * 100 / total : 0}/>
                        <p style={{minWidth: 70, textAlign: 'right'}}>{studied} / {total}</p>
                    </div>
                ))}
            </CardContent>
        </Card>
    );
}
