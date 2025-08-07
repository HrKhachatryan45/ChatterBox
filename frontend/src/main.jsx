import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import {GoogleOAuthProvider} from "@react-oauth/google";
import {StrictMode} from "react";
import {AuthContextProvider} from "@/context/useAuthContext";
import {SocketContextProvider} from "@/context/useSocketContext";

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
            <AuthContextProvider>
                <SocketContextProvider>
                    <App />
                </SocketContextProvider>
            </AuthContextProvider>
        </GoogleOAuthProvider>
    </StrictMode>,
)
