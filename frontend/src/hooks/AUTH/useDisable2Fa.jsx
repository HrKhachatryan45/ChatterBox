import useGetCookie from "@/hooks/CSRF/useGetCookie.jsx";
import {useAuthContext} from "@/context/useAuthContext.jsx";
import useRefreshAccessToken from "@/hooks/AUTH/useRefreshAccessToken.jsx";
import { useState } from "react";
const useDisable2Fa = () => {
    const {getCookie} = useGetCookie()
    const {authUser,setAuthUser} = useAuthContext()
    const  {refreshAccessToken} = useRefreshAccessToken()
    const access_token = authUser.access_token
    const [error,setError] = useState(null)
    const [loading,setLoading] = useState(false)
    const [success,setSuccess] = useState(false)
    const disable2Fa = async () => {
        setLoading(true)
        setError(null)
        setSuccess(false)
        const attempt = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/auth/disable2Fa' ,{
                method: 'POST',
                headers: {
                    'X-CSRFToken': csrftoken,
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${access_token}`
                },
                body: JSON.stringify({user_id:authUser.user.id}),
                credentials: 'include', // <-- important
            })
           return response
        }catch (e) {
                console.log(e)
                return null
            }
        }
        try {
            let response = await attempt(access_token)
            let new_access_token
            if (!response || response.status === 401){
                new_access_token = await refreshAccessToken()
                if (!new_access_token){
                    console.log('Session Expired')
                }
                 response = await attempt(new_access_token)
            }
           
             const json = await response.json()

             if (!response.ok || json.error){
                setError(json.error || 'Some error occurred')
                return
             }

             if(response.ok){
                setSuccess(true)
                setAuthUser(prev => ({...prev,user:{...prev.user,is_2fa_enabled:false,otp_secret:null,qr_code_uri:null}}))
                localStorage.setItem('user',JSON.stringify({...authUser,user:{...authUser.user,is_2fa_enabled:false,otp_secret:null,qr_code_uri:null}}))
             }
             

        }catch (e){
            console.log(e)
        }finally{
            setLoading(false)
        }
    }
    return {disable2Fa,error,loading,success,setError,setSuccess}
}
export default useDisable2Fa;