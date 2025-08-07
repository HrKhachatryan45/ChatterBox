import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";
import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useState} from "react";

const useChangeConvWallpaper = () => {
    const {getCookie} = useGetCookie()
    const {authUser,setAuthUser} = useAuthContext()
    const  {refreshAccessToken} = useRefreshAccessToken()
    const [loading,setLoading] = useState(false)
    const [success,setSuccess] = useState("")
    const [error,setError] = useState("")
    const access_token = authUser.access_token
    const changeWallpaper = async (formData,convId) => {
        setLoading(true)
        const attempt = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/user/changeConversationWallpaper'+'?convId='+convId,{
                method:'POST',
                headers: {
                    'X-CSRFToken': csrftoken,
                    "Authorization": `Bearer ${access_token}`
                },
                body:formData,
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

            if (!response || response.status === 401){
                const new_access_token = await refreshAccessToken()
                if (!new_access_token){
                    console.log('Session Expired')
                }
                 response = await attempt(new_access_token)
            }
             const json = await response.json()
            if (!response.ok){
                setError(json.error)
            }
            if (response.ok){
                setSuccess(true)
                let user = JSON.parse(localStorage.getItem('user'))
                let convs = user.user.conversations
                let updatedConvs = convs.map((conv) => conv.id === json.id ? json : conv)
                let updatedUser = {...user.user,conversations:updatedConvs}
                localStorage.setItem('user',JSON.stringify({access_token:authUser.access_token,user:updatedUser}))
               setAuthUser((prev) => ({access_token:prev.access_token,user:updatedUser}))
            }

        }catch (e){
            console.log(e)
        }finally {
            setLoading(false)
        }
    }
    return {changeWallpaper,loading,success,error,setSuccess}
}
export default useChangeConvWallpaper;