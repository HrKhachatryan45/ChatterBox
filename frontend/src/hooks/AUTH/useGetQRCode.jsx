import useGetCookie from "@/hooks/CSRF/useGetCookie.jsx";
import {useAuthContext} from "@/context/useAuthContext.jsx";
import useRefreshAccessToken from "@/hooks/AUTH/useRefreshAccessToken.jsx";

const useGetQRCode = () => {
    const {getCookie} = useGetCookie()
    const {authUser,setAuthUser} = useAuthContext()
    const  {refreshAccessToken} = useRefreshAccessToken()
    const access_token = authUser.access_token
    const getQRCode = async (userId) => {
        const attempt = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/auth/getQRCode' ,{
                headers: {
                    'X-CSRFToken': csrftoken,
                    "Authorization": `Bearer ${access_token}`
                },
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
            
            if(response.ok){
                setAuthUser(prev => ({...prev,user:{...prev.user,otp_secret:json.secret,qr_code_uri:json.uri}}))
                localStorage.setItem('user',JSON.stringify({...authUser,user:{...authUser.user,otp_secret:json.secret,qr_code_uri:json.uri}}))
             }
             
        
            return json

        }catch (e){
            console.log(e)
        }
    }
    return {getQRCode}
}
export default useGetQRCode;