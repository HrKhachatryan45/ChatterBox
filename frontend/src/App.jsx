import {BrowserRouter, Routes, Route, Navigate} from "react-router-dom";
import { ToastViewport } from "./components/util-components/ToastViewport";
// import Index from "./pages/user-pages";
// import NotFound from "./pages/util-pages/NotFound.jsx";
// import  Login  from "./pages/auth-pages/Login.jsx";
// import  Signup  from "./pages/auth-pages/Signup.jsx";
// import  Contacts  from "./pages/user-pages/Contacts.jsx";
// import  Calls  from "./pages/user-pages/Calls.jsx";
// import  Welcome  from "./pages/util-pages/Welcome.jsx";
// import  Notifications  from "./pages/user-pages/Notifications.jsx";
// import  Archive  from "./pages/user-pages/Archive.jsx";
// import  Search  from "./pages/user-pages/Search.jsx";
// import  Settings  from "./pages/user-pages/Settings.jsx";
// import  UserProfile  from "./pages/user-pages/UserProfile.jsx";
import {useAuthContext} from "@/context/useAuthContext";
// import ForgotPassword from "@/pages/auth-pages/ForgotPassword.jsx";
// import ResetPassword from "@/pages/auth-pages/ResetPassword.jsx";
// import CallManager from "./components/calls/CallManager.jsx";
import {useCallContext} from "./context/useCallContext.jsx";
import {useGroupCallContext} from "./context/useGroupCallContext.jsx";
// import CallGroupManager from "./components/calls/CallGroupManager.jsx";
import useGetCRSF from "./hooks/CSRF/useGetCRSF.jsx";
import {Suspense, useEffect} from "react";
import React from 'react'
import {useSocketContext} from "./context/useSocketContext.jsx";
import FullScreenLoader from "./components/ui/FullScreenLoader.jsx";


const Index = React.lazy(() => import("./pages/user-pages"));
const NotFound = React.lazy(() => import("./pages/util-pages/NotFound.jsx"));
const Login = React.lazy(() => import("./pages/auth-pages/Login.jsx"));
const Signup = React.lazy(() => import("./pages/auth-pages/Signup.jsx"));
const Contacts = React.lazy(() => import("./pages/user-pages/Contacts.jsx"));
const Calls = React.lazy(() => import("./pages/user-pages/Calls.jsx"));
const Welcome = React.lazy(() => import("./pages/util-pages/Welcome.jsx"));
const Notifications = React.lazy(() => import("./pages/user-pages/Notifications.jsx"));
const Archive = React.lazy(() => import("./pages/user-pages/Archive.jsx"));
const Search = React.lazy(() => import("./pages/user-pages/Search.jsx"));
const Settings = React.lazy(() => import("./pages/user-pages/Settings.jsx"));
const UserProfile = React.lazy(() => import("./pages/user-pages/UserProfile.jsx"));
const ForgotPassword = React.lazy(() => import("./pages/auth-pages/ForgotPassword.jsx"));
const ResetPassword = React.lazy(() => import("./pages/auth-pages/ResetPassword.jsx"));
const CallManager = React.lazy(() => import("./components/calls/CallManager.jsx"));
const CallGroupManager = React.lazy(() => import("./components/calls/CallGroupManager.jsx"));

const App = () => {
  const {authUser} = useAuthContext()
  const {callState} = useCallContext()
  const {callState:groupState} = useGroupCallContext()
  const {getCSRF} = useGetCRSF()
  const {onlineUsers} = useSocketContext()
  useEffect(() => {
    const setUpCsrfToken = async () => {
      await getCSRF()
    }
    setUpCsrfToken()
  },[])



function loadTheme() {
  const savedTheme =authUser?.user?.settings?.theme
  if (savedTheme === "dark") {
    document.documentElement.classList.add("dark");
  }
  if(savedTheme === "light"){
    document.documentElement.classList.remove("dark");
  }
}



useEffect(() => {
  loadTheme()
} ,[authUser?.user?.settings?.theme])


useEffect(() => {
  const audio = document.getElementById("global-audio-player");
  const inAudio = document.getElementById("incoming-audio-player")
  const outAudio = document.getElementById("outgoing-audio-player")
  if (!audio || !inAudio || !outAudio) return;

  const unlock = () => {
    try {
      // Save current state
      const wasMuted = audio.muted;
      const currentTime = audio.currentTime;

      // Mute it temporarily to avoid sound
      audio.muted = true;

      audio.play()
        .then(() => {
          audio.pause();
          audio.currentTime = currentTime;
          audio.muted = false; // restore mute state
          console.log("🔓 Audio unlocked silently for mobile!");
        })
        .catch((err) => console.log("Unlock failed", err));

           // Mute it temporarily to avoid sound
      inAudio.muted = true;

      inAudio.play()
        .then(() => {
          inAudio.pause();
          inAudio.currentTime = currentTime;
          inAudio.muted = false; // restore mute state
          console.log("🔓 Audio unlocked silently for mobile!");
        })
        .catch((err) => console.log("Unlock failed", err));


        outAudio.play()
        .then(() => {
          outAudio.pause();
          outAudio.currentTime = currentTime;
          outAudio.muted = false; // restore mute state
          console.log("🔓 Audio unlocked silently for mobile!");
        })
        .catch((err) => console.log("Unlock failed", err));

      document.removeEventListener("click", unlock);
      document.removeEventListener("touchstart", unlock);
    } catch (err) {
      console.log("Audio unlock error", err);
    }
  };

  document.addEventListener("click", unlock, { once: true });
  document.addEventListener("touchstart", unlock, { once: true });
}, []);



// Example React
useEffect(() => {
  const fontSize = authUser?.user?.settings?.fontSize || "medium";
  document.documentElement.classList.remove("text-small", "text-medium", "text-large");
  document.documentElement.classList.add(`text-${fontSize}`);
}, [authUser?.user?.settings?.fontSize]);


useEffect(() => {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js',{scope:'/'})
      .then(registration => {
        console.log('Service Worker registered:', registration);
      })
      .catch(error => {
        console.error('Service Worker registration failed:', error);
      });
  }

},[])



  return (
      <>
        <Suspense fallback={<FullScreenLoader/>}>
          <Routes>
            <Route path={'/conversation/:convId'} element={!authUser?<Navigate to={'/login'}/>:<Index/>}/>
            <Route path={'/group/:groupId'} element={!authUser?<Navigate to={'/login'}/>:<Index/>}/>
            <Route path={'/chat'} element={!authUser?<Navigate to={'/login'}/>:<Index/>}/>
            <Route path="/" element={<Welcome/>} />
            <Route path="/login" element={!authUser?<Login />:<Navigate to={'/chat'}/> } />
            <Route path="/archive" element={authUser?<Archive />:<Navigate to={'/'}/>} />
            <Route path="/signup" element={!authUser?<Signup />:<Navigate to={'/chat'}/> } />
            <Route path="/calls" element={authUser?<Calls />:<Navigate to={'/'}/>} />
            <Route path="/contacts" element={authUser?<Contacts />:<Navigate to={'/'}/>} />
            <Route path="/search" element={authUser?<Search />:<Navigate to={'/'}/>} />
            <Route path="/settings" element={authUser?<Settings />:<Navigate to={'/'}/>} />
            <Route path="/profile/:userId" element={authUser?<UserProfile />:<Navigate to={'/'}/>} />
            <Route path="/notifications" element={authUser?<Notifications />:<Navigate to={'/'}/>} />
            <Route path="/forgot-password" element={!authUser?<ForgotPassword />:<Navigate to={'/'}/>} />
            <Route path="/reset-password/:uid64/:token/:is_2fa_enabled" element={!authUser?<ResetPassword />:<Navigate to={'/'}/>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          <ToastViewport />
          {authUser && callState?.callType && <CallManager />}
          {authUser && groupState?.callType && <CallGroupManager />}
        </Suspense>
      </>
  )
}

export default App;
