import {useState} from "react";
import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";

const useRestoreConversationsAndGroups = () => {
    const {getCookie} = useGetCookie()
    const {setAuthUser, authUser} = useAuthContext()
    const [loadingRestore, setLoadingRestore] = useState(false)
    const {refreshAccessToken} = useRefreshAccessToken()
    const access_token = authUser.access_token

    const restoreAll = async (chatIds) => {
        setLoadingRestore(true)
        const attemptSend = async (token) => {
            try {
                const csrftoken = getCookie('csrftoken')
                const response = await fetch('/user/restoreConversationsAndGroups', {
                    method: 'POST',
                    headers: {
                        'X-CSRFToken': csrftoken,
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify({chatIds}),
                    credentials: 'include',
                })
                return response
            } catch (e) {
                console.log(e)
                return null
            }
        }

        try {
            let response = await attemptSend(access_token)
            let new_access_token;

            if (!response || response.status === 401) {
                new_access_token = await refreshAccessToken()
                if (!new_access_token) {
                    console.log('Session Expired')
                    return
                }
                response = await attemptSend(new_access_token)
            }

            if (!response || !response.ok) {
                console.log('Failed to restore chats')
                return
            }

            const json = await response.json()

            if (response.ok) {
                const user = JSON.parse(localStorage.getItem('user'))

                const updatedConvsMap = new Map();
                const updatedGroupsMap = new Map();

                json.conversations?.forEach(conv => {
                    updatedConvsMap.set(conv.id, conv);
                });

                json.groups?.forEach(group => {
                    updatedGroupsMap.set(group.id, group);
                });

                const updatedConversations = user.user.conversations?.map(conv =>
                    updatedConvsMap.has(conv.id) ? updatedConvsMap.get(conv.id) : conv
                ) || [];

                const updatedGroups = user.user.groups?.map(group =>
                    updatedGroupsMap.has(group.id) ? updatedGroupsMap.get(group.id) : group
                ) || [];

                const updatedUser = {
                    ...user.user,
                    conversations: updatedConversations,
                    groups: updatedGroups
                };

                const newToken = new_access_token || authUser.access_token;

                localStorage.setItem('user', JSON.stringify({
                    user: updatedUser,
                    access_token: newToken
                }));

                setAuthUser({
                    user: updatedUser,
                    access_token: newToken
                });
            }

        } catch (e) {
            console.log('Restore error:', e)
        } finally {
            setLoadingRestore(false)
        }
    }

    return {restoreAll, loadingRestore}
}

export default useRestoreConversationsAndGroups;