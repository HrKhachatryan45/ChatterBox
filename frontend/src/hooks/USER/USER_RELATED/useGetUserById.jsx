import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";

const useGetUserById = () => {
    const {getCookie} = useGetCookie()
    const {authUser} = useAuthContext()
    const  {refreshAccessToken} = useRefreshAccessToken()
    const access_token = authUser.access_token
    const getUser = async (userId) => {
        const attempt = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/user/getUserById/' + userId,{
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

            if (!response || response.status === 401){
                const new_access_token = await refreshAccessToken()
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
    return {getUser}
}
export default useGetUserById;