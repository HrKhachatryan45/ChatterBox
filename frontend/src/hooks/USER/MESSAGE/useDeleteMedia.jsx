import {useState} from "react";
import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";

const useDeleteMedia = () => {
    const {getCookie} = useGetCookie()
    const {setAuthUser,authUser} = useAuthContext()

    const  {refreshAccessToken} = useRefreshAccessToken()
    const access_token = authUser.access_token
    const deleteMedia = async (messageId,mediaId) => {
        const attemptSend = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/user/deleteMedia/' + messageId + '/' + mediaId,{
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
                console.log(json)
                const user = JSON.parse(localStorage.getItem('user'))
                const msg_type = json.receiverId ? 'conv_messages' : "group_messages"
                let messages = user.user[msg_type]
                let updatedMessages;
                if (json.action == 'deleted'){
                    updatedMessages = messages.filter((msg) => msg.id !== json.messageId)
                }else if (json.action == 'updated'){
                    updatedMessages = messages.map((msg) => msg.id == json.msg_data.id ? json.msg_data : msg)
                }
                console.log(updatedMessages,88)
                console.log(msg_type,8)
                let updatedUser = {...user.user,[msg_type]:updatedMessages}
                localStorage.setItem('user',JSON.stringify({user:updatedUser,access_token:new_access_token?new_access_token:authUser.access_token}))
                setAuthUser({user:updatedUser,access_token:new_access_token?new_access_token:authUser.access_token})
            }

        }catch (e){
            console.log(e)
        }
    }
    return {deleteMedia}
}
export default useDeleteMedia;