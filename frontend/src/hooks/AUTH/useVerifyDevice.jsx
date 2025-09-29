import useGetCookie from "@/hooks/CSRF/useGetCookie.jsx";
import {useAuthContext} from "@/context/useAuthContext.jsx";
import useRefreshAccessToken from "@/hooks/AUTH/useRefreshAccessToken.jsx";
import { useState } from "react";
const useVerifyDevice = () => {
    const {getCookie} = useGetCookie()
    const {authUser,setAuthUser} = useAuthContext()
    const [error,setError] = useState(null)
    const [loading,setLoading] = useState(false)
    const [success,setSuccess] = useState(false)
    const verifyDevice = async (otp,uid,deviceFull) => {
        setLoading(true)
        setError(null)
        setSuccess(false)
        
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/auth/verifyDevice' ,{
                method: 'POST',
                headers: {
                    'X-CSRFToken': csrftoken,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({otp,uid,deviceFull}),
                credentials: 'include',
            })
              
             const json = await response.json()

             if (!response.ok || json.error){
                setError(json.error || 'Some error occurred')
                return
             }

            if (response.ok){
                setError('')
                localStorage.setItem('user',JSON.stringify(json))
                setAuthUser(json)
            }
             
        }catch (e) {
            console.log(e)
            return null 
        }finally{
            setLoading(false)
        }
    }
    return {verifyDevice,error,loading,success,setError,setSuccess}
}
export default useVerifyDevice;