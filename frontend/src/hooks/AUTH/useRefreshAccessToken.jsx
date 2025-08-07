import useGetCookie from "../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../context/useAuthContext.jsx";

const useRefreshAccessToken = () => {
    const {getCookie} = useGetCookie()
    const {setAuthUser,authUser} = useAuthContext()
    const refreshAccessToken = async () => {
        console.log('refresh')
        try {
            const csrftoken =  getCookie('csrftoken')
            const response = await fetch('/auth/refresh/accessToken',{
                method:"GET",
                headers:{
                    "Content-Type":"application/json",
                    "X-CSRFToken": csrftoken,
                }
            })
            const json = await response.json()
            if (json.error){
                console.log(json.error)
                if (response.status === 401){
                    localStorage.removeItem('user')
                    setAuthUser(null)
                }
            }
            if (response.ok){

                const updatedUser = {user:authUser.user,access_token:json.access_token}
                localStorage.setItem('user',JSON.stringify(updatedUser))
                setAuthUser(updatedUser)
            }
            return json.access_token
        }catch (e){
            console.log(e)
        }
    }
    return {refreshAccessToken}
}
export default useRefreshAccessToken;