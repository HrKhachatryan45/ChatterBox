import {useState} from "react";
import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";

const useDeleteMessages = () => {
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState('');
    const {getCookie} = useGetCookie()
    const {setAuthUser, authUser} = useAuthContext()
    const [error, setError] = useState('');

    const {refreshAccessToken} = useRefreshAccessToken()
    const access_token = authUser.access_token

    const deleteMessages = async (data) => {
        setError('')
        setSuccess('')
        const attemptSend = async (access_token) => {
            try {
                const csrftoken = getCookie('csrftoken')
                const response = await fetch('/user/deleteMessages', {
                    method: 'DELETE',
                    body: JSON.stringify(data),
                    headers: {
                        'X-CSRFToken': csrftoken,
                        "Authorization": `Bearer ${access_token}`,
                        'Content-Type': 'application/json'
                    },
                    credentials: 'include',
                })
                return response
            } catch (e) {
                console.log(e)
                return null
            }
        }

        try {
            setLoading(true)
            let response = await attemptSend(access_token)
            let new_access_token;

            if (!response || response.status === 401) {
                new_access_token = await refreshAccessToken()
                if (!new_access_token) {
                    setError('Session Expired')
                    return
                }
                response = await attemptSend(new_access_token)
            }

            if (!response) {
                setError('Network error occurred')
                return
            }

            const json = await response.json()

            if (!response.ok) {
                setError(json.error || 'Failed to delete messages')
                return
            }

                const user = JSON.parse(localStorage.getItem('user'))
                if (!user) return

                let {conv_messages, group_messages} = user.user

            console.log(json.messages,454)

                if (json.messages && json.messages.length > 0) {
                    json.messages.forEach(message => {
                        const isConvMessage = message.receiver !== null && message.receiver !== undefined;

                        if (message.action === 'deleted') {
                            conv_messages = conv_messages.filter(msg => msg.id !== message.id);
                            group_messages = group_messages.filter(msg => msg.id !== message.id);
                        } else {
                            if (isConvMessage) {
                                const index = conv_messages.findIndex(msg => msg.id === message.id);
                                if (index !== -1) {
                                    conv_messages[index] = message;
                                } else {
                                    conv_messages.push(message);
                                }
                            } else {
                                const index = group_messages.findIndex(msg => msg.id === message.id);
                                if (index !== -1) {
                                    group_messages[index] = message;
                                } else {
                                    group_messages.push(message);
                                }
                            }
                        }
                    });

                // Update user data
                const updatedUser = {
                    ...user.user,
                    conv_messages: conv_messages,
                    group_messages: group_messages
                }

                const newToken = new_access_token || authUser.access_token
                localStorage.setItem('user', JSON.stringify({
                    user: updatedUser,
                    access_token: newToken
                }))

                setAuthUser({
                    user: updatedUser,
                    access_token: newToken
                })
            }

        } catch (e) {
            console.error('Delete messages error:', e)
            setError('An unexpected error occurred')
        } finally {
            setLoading(false)
        }
    }

    return {deleteMessages, loading, success, error}
}

export default useDeleteMessages