import {useState} from "react";
import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";

const useDeleteNotifications = () => {
    const {getCookie} = useGetCookie()
    const {setAuthUser,authUser} = useAuthContext()
    const [loadingNot,setLoadingNot] = useState(false)
    const  {refreshAccessToken} = useRefreshAccessToken()
    const access_token = authUser.access_token
    const deleteAll = async (notIds) => {
        setLoadingNot(true)
        const attemptSend = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/user/deleteNotifications',{
                method:'DELETE',
                headers: {
                    'X-CSRFToken': csrftoken,
                    "Authorization": `Bearer ${access_token}`
                },
                body:JSON.stringify({notIds}),
                credentials: 'include', // <-- important
            })
           return response
        }catch (e) {
                console.log(e)
                return null
            }
        }
        try {
            let response = await attemptSend(access_token)
            let new_access_token;
            if (!response || response.status === 401){
                new_access_token = await refreshAccessToken()
                if (!new_access_token){
                    console.log('Session Expired')

                }
                 response = await attemptSend(new_access_token)
            }
           
             const json = await response.json()
            
            if (response.ok){
                const user = JSON.parse(localStorage.getItem('user'))
                let updatedUser = {...user.user,notifications:json.notifications}
                localStorage.setItem('user',JSON.stringify({user:updatedUser,access_token:new_access_token?new_access_token:authUser.access_token}))
                setAuthUser({user:updatedUser,access_token:new_access_token?new_access_token:authUser.access_token})
            }

        }catch (e){
            console.log(e)
        }finally {
            setLoadingNot(false)
        }
    }
    return {deleteAll,loadingNot}
}
export default useDeleteNotifications;