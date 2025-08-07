import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";
import {useState} from "react";

const useBlockUser = () => {
    const {getCookie} = useGetCookie()
    const {authUser,setAuthUser} = useAuthContext()
    const  {refreshAccessToken} = useRefreshAccessToken()
    const access_token = authUser.access_token
    const [loadingBlock,setLoadingBlock] = useState(false)
    const blockUser = async (userId) => {
        setLoadingBlock(true)
        const attempt = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/user/blockUser/' + userId,{
                method:'POST',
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
                if (json.convId){
                    let convs = authUser.user.conversations
                    let updatedConvs = convs.filter((conv) => conv.id != json.convId)
                    let updatedUser = {...authUser.user,...json.user,conversations:updatedConvs}
                    localStorage.setItem('user',JSON.stringify({user:updatedUser,access_token:new_access_token?new_access_token:authUser.access_token}))
                    setAuthUser({user:updatedUser,access_token:new_access_token?new_access_token:authUser.access_token})
                }else {
                    let updatedUser = {...authUser.user,...json.user}
                    localStorage.setItem('user',JSON.stringify({user:updatedUser,access_token:new_access_token?new_access_token:authUser.access_token}))
                    setAuthUser({user:updatedUser,access_token:new_access_token?new_access_token:authUser.access_token})
                }
            }

        }catch (e){
            console.log(e)
        }finally {
            setLoadingBlock(false)
        }
    }
    return {blockUser,loadingBlock}
}
export default useBlockUser;