import {create} from 'zustand'
import {queryClient} from "../App";
import {BUNPRO_API_KEY} from "../bunpro/service/BunProFrontend";

type BunProApiKeyState = {
    apiKey: string | null,
    setApiKey: (apiKey: string | null) => void
};

export const useBunProApiKey = create<BunProApiKeyState>(set => ({
    apiKey: localStorage.getItem(BUNPRO_API_KEY),
    setApiKey: apiKey => {
        queryClient.removeQueries({queryKey: ['bunpro']});
        if (apiKey) localStorage.setItem(BUNPRO_API_KEY, apiKey);
        else localStorage.removeItem(BUNPRO_API_KEY);
        set({apiKey});
    },
}));

window.addEventListener('storage', event => {
    if (event.storageArea !== localStorage || (event.key !== BUNPRO_API_KEY && event.key !== null)) return;
    const apiKey = localStorage.getItem(BUNPRO_API_KEY);
    if (apiKey !== useBunProApiKey.getState().apiKey) {
        queryClient.removeQueries({queryKey: ['bunpro']});
        useBunProApiKey.setState({apiKey});
    }
});
