import {Card, CardContent, Typography} from "@mui/material";
import BunProPendingReviews from "./BunProPendingReviews";

const styles = {
    welcomeText: {
        textShadow: '4px 4px 6px #000000bb'
    },
};

type BunProWelcomeTileProps = {
    username: string
    pendingReviewsCount: number
};

export function BunProWelcomeTile({username, pendingReviewsCount}: BunProWelcomeTileProps) {
    return (
        <Card>
            <CardContent>
                <Typography variant={'h5'} style={styles.welcomeText}>
                    Welcome {username}
                </Typography>

                <div style={{display: 'flex', gap: '10px', marginTop: '10px', width: '260px'}}>
                    <BunProPendingReviews count={pendingReviewsCount}/>
                </div>
            </CardContent>
        </Card>
    );
}
