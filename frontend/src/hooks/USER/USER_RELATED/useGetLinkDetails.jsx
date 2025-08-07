import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";

const useGetLinkDetails = () => {
    const {getCookie} = useGetCookie()
    const {authUser} = useAuthContext()
    const  {refreshAccessToken} = useRefreshAccessToken()
    const access_token = authUser.access_token
    const getLinkD = async (link) => {
        const attempt = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/user/getLinkDetails?link='+link,{
                method:'GET',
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
                return json
            }

        }catch (e){
            console.log(e)
        }
    }
    return {getLinkD}
}
export default useGetLinkDetails;