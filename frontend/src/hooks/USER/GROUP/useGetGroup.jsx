import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";
import {useState} from "react";

const useGetGroup = () => {
    const {getCookie} = useGetCookie()
    const {authUser} = useAuthContext()
    const  {refreshAccessToken} = useRefreshAccessToken()
    const [loadingGroup,setLoadingGroup] = useState(false)
    const access_token = authUser.access_token
    const getGroup = async (groupId) => {
        setLoadingGroup(true)
        const attempt = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/user/getGroupById/'+groupId,{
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
        }finally {
            setLoadingGroup(false)
        }
    }
    return {getGroup,loadingGroup}
}
export default useGetGroup;