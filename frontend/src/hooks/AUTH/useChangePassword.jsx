import useGetCookie from "@/hooks/CSRF/useGetCookie.jsx";
import {useAuthContext} from "@/context/useAuthContext.jsx";
import useRefreshAccessToken from "@/hooks/AUTH/useRefreshAccessToken.jsx";
import { useState } from "react";
const useChangePassword = () => {
    const {getCookie} = useGetCookie()
    const {authUser,setAuthUser} = useAuthContext()
    const  {refreshAccessToken} = useRefreshAccessToken()
    const access_token = authUser.access_token
    const [error,setError] = useState(null)
    const [loading,setLoading] = useState(false)
    const [success,setSuccess] = useState(false)
    const changePassword = async (old_password,new_password,new_password_confirm,google_otp) => {
        setLoading(true)
        setError(null)
        setSuccess(false)
        const attempt = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/auth/changePassword' ,{
                method: 'POST',
                headers: {
                    'X-CSRFToken': csrftoken,
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${access_token}`
                },
                body: JSON.stringify({old_password,new_password,new_password_confirm,google_otp}),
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
             }
             

        }catch (e){
            console.log(e)
        }finally{
            setLoading(false)
        }
    }
    return {changePassword,error,loading,success,setError,setSuccess}
}
export default useChangePassword;