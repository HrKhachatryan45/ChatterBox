import {useState} from 'react'
import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";

const useUpdateUserInfo = () => {
    const {getCookie} = useGetCookie()
    const {authUser,setAuthUser} = useAuthContext()
    const  {refreshAccessToken} = useRefreshAccessToken()
    const [loadingInfo,setLoadingInfo] = useState(false)
    const access_token = authUser.access_token
 
    const updateUserInfo = async (formData) => {
        setLoadingInfo(true)
        const attempt = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/user/updateUserInfo',{
                method:'POST',
                body:formData,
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


            if (response.ok){

                setAuthUser(prev => ({user:{...prev.user,...json},access_token: prev.access_token}))
                localStorage.setItem('user',JSON.stringify({user:{...authUser.user,...json},access_token: authUser.access_token}))
            }

        }catch (e){
            console.log(e)
        }finally{
            setLoadingInfo(false)
        }
    }
    return {updateUserInfo,loadingInfo}
}
export default useUpdateUserInfo;