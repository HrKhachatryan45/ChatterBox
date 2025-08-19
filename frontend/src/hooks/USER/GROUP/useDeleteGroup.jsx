import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";
import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useState} from "react";

const useDeleteGroup = () => {
    const {getCookie} = useGetCookie()
    const {authUser,setAuthUser} = useAuthContext()
    const  {refreshAccessToken} = useRefreshAccessToken()
    const [loadingDel,setLoadingDel] = useState(false)
    const [successDel,setSuccessDel] = useState("")
    const access_token = authUser.access_token
    const deleteGroup = async (groupId) => {
        setSuccessDel('')
        setLoadingDel(true)
        const attempt = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/user/deleteGroup/'+groupId,{
                method:'DELETE',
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
                setSuccessDel(true)
                const user = JSON.parse(localStorage.getItem('user'))
                let groups = user.user.groups
                let updatedGroups = groups.filter((gc) => gc.id !== json.groupId)
                let msgs = user.user.group_messages
                let updatedMessages = msgs.filter((msg) => msg.groupId !== json.groupId)
                let updatedUser = {...user.user,groups:updatedGroups,group_messages:updatedMessages}
               // setTimeout(() => {
                localStorage.setItem('user',JSON.stringify({user:updatedUser,access_token:new_access_token?new_access_token:authUser.access_token}))
                setAuthUser({user:updatedUser,access_token:new_access_token?new_access_token:authUser.access_token})
               // },2000)
            }

        }catch (e){
            console.log(e)
        }finally {
            setLoadingDel(false)
        }
    }
    return {deleteGroup,loadingDel,successDel}
}
export default useDeleteGroup;