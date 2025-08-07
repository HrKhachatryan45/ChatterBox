import {useState} from "react";
import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";

const useRestoreGroup = () => {
    const {getCookie} = useGetCookie()
    const {setAuthUser,authUser} = useAuthContext()

    const  {refreshAccessToken} = useRefreshAccessToken()
    const access_token = authUser.access_token
    const restoreGroup = async (groupId) => {
        const attemptSend = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/user/restoreGroup/' + groupId,{
                method:'PUT',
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
                let groups = user.user.groups
                let updatedGroups = groups.map((gc) => gc.id === json.group_data.id?json.group_data:gc)
                let updatedUser = {...user.user,groups:updatedGroups}
                localStorage.setItem('user',JSON.stringify({user:updatedUser,access_token:new_access_token?new_access_token:authUser.access_token}))
                setAuthUser({user:updatedUser,access_token:new_access_token?new_access_token:authUser.access_token})
            }

        }catch (e){
            console.log(e)
        }
    }
    return {restoreGroup}
}
export default useRestoreGroup;