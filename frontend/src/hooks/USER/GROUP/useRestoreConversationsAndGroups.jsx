import {useState} from "react";
import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";

const useRestoreConversationsAndGroups = () => {
    const {getCookie} = useGetCookie()
    const {setAuthUser,authUser} = useAuthContext()
    const [loadingRestore,setLoadingRestore] = useState(false)
    const  {refreshAccessToken} = useRefreshAccessToken()
    const access_token = authUser.access_token
    const restoreAll = async (chatIds) => {
        setLoadingRestore(true)
        const attemptSend = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/user/restoreConversationsAndGroups',{
                method:'POST',
                headers: {
                    'X-CSRFToken': csrftoken,
                    "Authorization": `Bearer ${access_token}`
                },
                body:JSON.stringify({chatIds}),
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
                let convs = user.user.conversations
                let groups = user.user.groups
                let updatedConversations
                for (const c of json.conversations){
                     updatedConversations = convs.map((conv) => conv.id === c.id?{ ...conv, ...c }:conv)
                }
                let updatedGroups
                for (const g of json.groups){
                     updatedGroups = groups.map((gc) => gc.id === g.id?{ ...gc, ...g }:gc)
                }
                let updatedUser = {...user.user,conversations:updatedConversations,groups:updatedGroups}
                localStorage.setItem('user',JSON.stringify({user:updatedUser,access_token:new_access_token?new_access_token:authUser.access_token}))
                setAuthUser({user:updatedUser,access_token:new_access_token?new_access_token:authUser.access_token})
            }

        }catch (e){
            console.log(e)
        }finally {
            setLoadingRestore(false)
        }
    }
    return {restoreAll,loadingRestore}
}
export default useRestoreConversationsAndGroups;