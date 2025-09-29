import {useState} from 'react'
import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";

const useUpdateSettings = () => {
    const {getCookie} = useGetCookie()
    const {authUser,setAuthUser} = useAuthContext()
    const  {refreshAccessToken} = useRefreshAccessToken()
    const [loadingSettings,setLoadingSettings] = useState(false)
    const access_token = authUser.access_token
    const updateSettings = async ({settings,everyone_ids}) => {
        setLoadingSettings(true)
        const attempt = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/user/update/settings',{
                method:'POST',
                body:JSON.stringify({settings,everyone_ids}),
                headers: {
                    'X-CSRFToken': csrftoken,
                    'Content-Type': 'application/json',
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


          if (response.ok) {
            setAuthUser(prev => {
                const updatedUser = {
                    ...prev.user,          
                    settings: json.settings 
                };
                const fullAuth = { user: updatedUser, access_token: prev.access_token };

                localStorage.setItem('user', JSON.stringify(fullAuth));
                return fullAuth;
            });
        }


        }catch (e){
            console.log(e)
        }finally{
            setLoadingSettings(false)
        }
    }
    return {updateSettings,loadingSettings}
}
export default useUpdateSettings;