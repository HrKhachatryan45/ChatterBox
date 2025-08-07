import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";

const useAddFriend = () => {
    const {getCookie} = useGetCookie()
    const {authUser,setAuthUser} = useAuthContext()
    const  {refreshAccessToken} = useRefreshAccessToken()
    const access_token = authUser.access_token
    const addFriend = async (userId) => {
        const attempt = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/user/addFriend/' + userId,{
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
                if (json.conv_data){
                    let convs = authUser.user.conversations
                    convs.push(json.conv_data)
                    let updatedUser = {...authUser.user,...json.user,conversations:convs}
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
        }
    }
    return {addFriend}
}
export default useAddFriend;