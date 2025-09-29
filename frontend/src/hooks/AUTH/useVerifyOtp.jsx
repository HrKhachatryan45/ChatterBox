import useGetCookie from "@/hooks/CSRF/useGetCookie.jsx";
import {useAuthContext} from "@/context/useAuthContext.jsx";
import useRefreshAccessToken from "@/hooks/AUTH/useRefreshAccessToken.jsx";
import { useState } from "react";
const useVerify2FAOtp = () => {
    const {getCookie} = useGetCookie()
    const {authUser,setAuthUser} = useAuthContext()
    const  {refreshAccessToken} = useRefreshAccessToken()
    const access_token = authUser.access_token
    console.log(access_token,5)
    const [error,setError] = useState(null)
    const [loading,setLoading] = useState(false)
    const [success,setSuccess] = useState(false)
    const verify2FAOtp = async (code) => {
        setLoading(true)
        setError(null)
        setSuccess(false)
        const attempt = async (access_token) => {
            console.log(access_token,'jige')
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/auth/verify2FAOtp' ,{
                method: 'POST',
                headers: {
                    'X-CSRFToken': csrftoken,
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${access_token}`
                },
                body: JSON.stringify({otp:code,user_id:authUser.user.id}),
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
                setAuthUser(prev => ({...prev,user:{...prev.user,is_2fa_enabled:true}}))
                localStorage.setItem('user',JSON.stringify({...authUser,user:{...authUser.user,is_2fa_enabled:true}}))
             }
             

        }catch (e){
            console.log(e)
        }finally{
            setLoading(false)
        }
    }
    return {verify2FAOtp,error,loading,success,setError,setSuccess}
}
export default useVerify2FAOtp;