import {useState} from "react";
import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";

const useShareMessage = () => {
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState('');
    const {getCookie} = useGetCookie()
    const {setAuthUser,authUser} = useAuthContext()
    const [error, setError] = useState('');

    const  {refreshAccessToken} = useRefreshAccessToken()
    const access_token = authUser.access_token
    const shareMessage = async (data) => {
        setError('')
        setSuccess('')
        const attemptSend = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/user/shareMessage',{
                method:'POST',
                body:JSON.stringify(data),
                headers: {
                    'X-CSRFToken': csrftoken,
                    "Authorization": `Bearer ${access_token}`
                },
                credentials: 'include',
            })
           return response
        }catch (e) {
                console.log(e)
                return null
            }
        }
        try {
            setLoading(true)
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

            if (json.error){
                setError(json.error)
            }
            if (response.ok){
                console.log(json)
                const user = JSON.parse(localStorage.getItem('user'))
                let conv_messages = user.user.conv_messages
                let group_messages = user.user.group_messages

                if (json?.type === 'conv'){
                        conv_messages = [...conv_messages,...json.message_list]
                }else  {
                        group_messages = [...group_messages,...json.message_list]
                }
                let updatedUser = {...user.user,conv_messages:conv_messages,group_messages:group_messages}
                localStorage.setItem('user',JSON.stringify({user:updatedUser,access_token:new_access_token?new_access_token:authUser.access_token}))
                setAuthUser({user:updatedUser,access_token:new_access_token?new_access_token:authUser.access_token})
            }

        }catch (e){
            console.log(e)
        } finally {
                setLoading(false)
            }
    }
    return {shareMessage,loading,success,error}
}
export default useShareMessage;