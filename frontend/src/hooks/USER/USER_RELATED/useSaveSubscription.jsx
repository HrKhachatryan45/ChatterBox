import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";
import {useState} from "react";

const useSaveSubscription = () => {
    const {getCookie} = useGetCookie()
    const {authUser,setAuthUser} = useAuthContext()
    const  {refreshAccessToken} = useRefreshAccessToken()
    const access_token = authUser.access_token
    const [loadingBlock,setLoadingBlock] = useState(false)

    const saveSubscription = async (data,action) => {
        const subscriptionJson = data.toJSON ? data.toJSON() : data;
        setLoadingBlock(true)
        console.log(data,856)
        const attempt = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/user/save/subscription',{
                method:'POST',
                headers: {
                    'X-CSRFToken': csrftoken,
                    "Authorization": `Bearer ${access_token}`,
                    'Content-Type': 'application/json'
                },
                
                body:JSON.stringify({...subscriptionJson,action}),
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

        }catch (e){
            console.log(e)
        }finally {
            setLoadingBlock(false)
        }
    }
    return {saveSubscription,loadingBlock}
}
export default useSaveSubscription;