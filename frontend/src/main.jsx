import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import {GoogleOAuthProvider} from "@react-oauth/google";
import {StrictMode} from "react";
import {AuthContextProvider} from "@/context/useAuthContext";
import {SocketContextProvider} from "@/context/useSocketContext";
import {CallContextProvider} from "./context/useCallContext.jsx";
import {BrowserRouter} from "react-router-dom";
import {GroupCallContextProvider} from "./context/useGroupCallContext.jsx";

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <BrowserRouter>
            <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
            <AuthContextProvider>
                <SocketContextProvider>
                   <GroupCallContextProvider>
                        <CallContextProvider>
                             <App />
                        </CallContextProvider>
                   </GroupCallContextProvider>
                </SocketContextProvider>
            </AuthContextProvider>
        </GoogleOAuthProvider>
        </BrowserRouter>
    </StrictMode>,
)
