import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";
import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useState} from "react";

const useEditMessage = () => {
    const {getCookie} = useGetCookie()
    const {authUser,setAuthUser} = useAuthContext()
    const  {refreshAccessToken} = useRefreshAccessToken()
    const [loadingEdit,setLoadingEdit] = useState(false)
    const [success,setSuccess] = useState(false)
    const access_token = authUser.access_token
    const editMessage = async (messageId,newMessage) => {
        setLoadingEdit(true)
        const attempt = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/user/editMessageText/'+messageId,{
                method:'PUT',
                headers: {
                    'X-CSRFToken': csrftoken,
                    "Authorization": `Bearer ${access_token}`
                },
                body:JSON.stringify({message:newMessage}),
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
                setSuccess(true)
                const user = JSON.parse(localStorage.getItem('user'))
                const msg_type = json.receiverId ? 'conv_messages' : "group_messages"
                let messages = user.user[msg_type]
                let updatedMessages = messages.map((msg) => msg.id == json.msg_data.id ? json.msg_data : msg)
                let updatedUser = {...user.user,[msg_type]:updatedMessages}
                localStorage.setItem('user',JSON.stringify({user:updatedUser,access_token:new_access_token?new_access_token:authUser.access_token}))
                setAuthUser({user:updatedUser,access_token:new_access_token?new_access_token:authUser.access_token})
            }

        }catch (e){
            console.log(e)
        }finally {
            setLoadingEdit(false)
        }
    }
    return {editMessage,loadingEdit,success}
}
export default useEditMessage;