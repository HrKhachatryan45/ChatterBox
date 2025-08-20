import {BrowserRouter, Routes, Route, Navigate} from "react-router-dom";
import Index from "./pages/user-pages";
import NotFound from "./pages/util-pages/NotFound.jsx";
import  Login  from "./pages/auth-pages/Login.jsx";
import  Signup  from "./pages/auth-pages/Signup.jsx";
import  Contacts  from "./pages/user-pages/Contacts.jsx";
import  Calls  from "./pages/user-pages/Calls.jsx";
import  Welcome  from "./pages/util-pages/Welcome.jsx";
import  Notifications  from "./pages/user-pages/Notifications.jsx";
import  Archive  from "./pages/user-pages/Archive.jsx";
import  Search  from "./pages/user-pages/Search.jsx";
import  Settings  from "./pages/user-pages/Settings.jsx";
import  UserProfile  from "./pages/user-pages/UserProfile.jsx";
import {useAuthContext} from "@/context/useAuthContext";
import ForgotPassword from "@/pages/auth-pages/ForgotPassword.jsx";
import ResetPassword from "@/pages/auth-pages/ResetPassword.jsx";
import CallManager from "./components/calls/CallManager.jsx";
import {useCallContext} from "./context/useCallContext.jsx";
import {useGroupCallContext} from "./context/useGroupCallContext.jsx";
import CallGroupManager from "./components/calls/CallGroupManager.jsx";
import useGetCRSF from "./hooks/CSRF/useGetCRSF.jsx";
import {useEffect} from "react";
import {useSocketContext} from "./context/useSocketContext.jsx";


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


  return (
      <>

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
          <Route path="/reset-password/:uid64/:token" element={!authUser?<ResetPassword />:<Navigate to={'/'}/>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        {authUser && callState?.callType && <CallManager />}
        {authUser && groupState?.callType && <CallGroupManager />}
      </>
  )
}

export default App;
