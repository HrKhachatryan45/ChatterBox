import useGetCookie from "@/hooks/CSRF/useGetCookie.jsx";
import {useAuthContext} from "@/context/useAuthContext.jsx";
import useRefreshAccessToken from "@/hooks/AUTH/useRefreshAccessToken.jsx";
import { useState } from "react";
const useExportChat = () => {
    const {getCookie} = useGetCookie()
    const {authUser,setAuthUser} = useAuthContext()
    const  {refreshAccessToken} = useRefreshAccessToken()
    const access_token = authUser.access_token
    const [error,setError] = useState(null)
    const [loading,setLoading] = useState(false)
    const [success,setSuccess] = useState(false)
    const exportChat = async (config) => {
        setLoading(true)
        setError(null)
        setSuccess(false)
        const attempt = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/auth/exportChat' ,{
                method: 'POST',
                headers: {
                    'X-CSRFToken': csrftoken,
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${access_token}`
                },
                body: JSON.stringify({config}),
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
            

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);

            // Create a temporary <a> tag to trigger download
            const link = document.createElement("a");
            link.href = url;
            link.download = "chat_history.pdf"; // same as backend filename
            link.click();

            // Clean up
            window.URL.revokeObjectURL(url);


        }catch (e){
            console.log(e)
        }finally{
            setLoading(false)
        }
    }
    return {exportChat,error,loading,success,setError,setSuccess}
}
export default useExportChat;