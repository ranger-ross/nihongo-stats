import { Alert, Button, GridLegacy, Link, Snackbar, TextField, Typography } from "@mui/material";
import { useState } from "react";
import { useNavigate } from "react-router";
import { RoutePaths } from "../Routes";
import {getBunProProfile} from "./service/BunProFrontend";
import {bunProProfileKey} from "./service/BunProQueries";
import {useQueryClient} from "@tanstack/react-query";
import { useBunProApiKey } from "../hooks/useBunProApiKey";
import { AppStyles } from "../util/TypeUtils";


const styles: AppStyles = {
    container: {
        minHeight: '70vh'
    },
    text: {
        margin: '10px',
        textAlign: 'center'
    },
    buttonContainer: {
        marginTop: '10px'
    }
};

function EnterBunProApiKeyPage() {
    const navigate = useNavigate();
    const { setApiKey } = useBunProApiKey();
    const [textfieldValue, setTextfieldValue] = useState('');
    const [error, setError] = useState('');
    const [checking, setChecking] = useState(false);
    const queryClient = useQueryClient();
    const key = textfieldValue.trim();

    const verifyAndSetApiKey = async () => {
        if (!key || checking) return;
        setChecking(true);
        setError('');
        try {
            const profile = await getBunProProfile(key);
            setApiKey(key);
            queryClient.setQueryData(bunProProfileKey, profile);
            navigate(RoutePaths.bunproDashboard.path);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not connect to BunPro.');
        } finally {
            setChecking(false);
        }
    };

    return (
        <GridLegacy container style={styles.container}
            direction="column"
            alignItems="center"
            justifyContent="center"
            spacing={0}
        >
            <Snackbar
                open={!!error}
                anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
                autoHideDuration={6000}
                onClose={() => setError('')}
            >
                <Alert
                    severity="error"
                    sx={{ width: '100%' }}
                >
                    {error}
                </Alert>
            </Snackbar>

            <GridLegacy item xs={12}>
                <Typography style={styles.text}>
                    Enter your API key from <Link href="https://bunpro.jp/settings/api"
                        target="_blank" rel="noreferrer">BunPro settings</Link>.
                </Typography>
            </GridLegacy>

            <GridLegacy item xs={12} container alignItems="center" justifyContent="center" spacing={2}>
                <GridLegacy item>
                    <TextField label="API key"
                        variant={'outlined'}
                        type="password"
                        autoComplete="off"
                        disabled={checking}
                        value={textfieldValue}
                        onChange={e => setTextfieldValue(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && verifyAndSetApiKey()}
                    />
                </GridLegacy>
                <GridLegacy item>
                    <Button variant={'contained'}
                        color={'primary'}
                        disabled={!key || checking}
                        onClick={verifyAndSetApiKey}
                    >
                        {checking ? 'Connecting...' : 'Connect'}
                    </Button>
                </GridLegacy>

            </GridLegacy>

            <Typography variant="body2" color="text.secondary" style={styles.text}>
                Your key is stored in this browser and sent to BunPro through the Nihongo Stats API proxy.
            </Typography>

        </GridLegacy>
    );
}

export default EnterBunProApiKeyPage;
