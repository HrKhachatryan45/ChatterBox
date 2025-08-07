import {useState} from "react";
import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";

const useSendMessage = () => {
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState('');
    const {getCookie} = useGetCookie()
    const {setAuthUser,authUser} = useAuthContext()
    const [error, setError] = useState('');

    const  {refreshAccessToken} = useRefreshAccessToken()
    const access_token = authUser.access_token
    const sendMessage = async (formData) => {
        setError('')
        setSuccess('')
        const attemptSend = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/user/sendMessage',{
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
                const conv_messages = user.user.conv_messages
                const group_messages = user.user.group_messages

                if (json?.receiver?.id){
                        conv_messages.push(json)
                }else  {
                        group_messages.push(json)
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
    return {sendMessage,loading,success,error}
}
export default useSendMessage;