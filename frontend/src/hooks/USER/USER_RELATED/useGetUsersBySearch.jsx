import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";
import {useState} from "react";

const useGetUsersBySearch = () => {
    const {getCookie} = useGetCookie()
    const {authUser} = useAuthContext()
    const  {refreshAccessToken} = useRefreshAccessToken()
    const [loadingSearch,setLoadingSearch] = useState(false)
    const access_token = authUser.access_token
    const getUsers = async (searchQuery) => {
        setLoadingSearch(true)
        const attempt = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/user/getUsersBySearch/'+searchQuery,{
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
        }finally {
            setLoadingSearch(false)
        }
    }
    return {getUsers,loadingSearch}
}
export default useGetUsersBySearch;