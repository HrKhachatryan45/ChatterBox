import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";
import {useState} from "react";

const useCreateGroup = () => {
    const {getCookie} = useGetCookie()
    const {authUser,setAuthUser} = useAuthContext()
    const  {refreshAccessToken} = useRefreshAccessToken()
    const [loading,setLoading] = useState(false)
    const [success,setSuccess] = useState("")
    const [error,setError] = useState("")
    const access_token = authUser.access_token
    const createGroup = async (name,members) => {
        setLoading(true)
        const attempt = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/user/createGroup',{
                method:'POST',
                headers: {
                    'X-CSRFToken': csrftoken,
                    "Authorization": `Bearer ${access_token}`
                },
                body:JSON.stringify({name,members}),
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
            
            if (!response.ok){
                setError(json.error)
            }
            if (response.ok){
                setSuccess(true)
                let user = JSON.parse(localStorage.getItem('user'))
                let groups = user.user.groups
                let updatedUser = {...user.user,groups:[...groups,json.group_data]}
                localStorage.setItem('user',JSON.stringify({access_token:authUser.access_token,user:updatedUser}))
               setAuthUser((prev) => ({access_token:prev.access_token,user:updatedUser}))
            }

        }catch (e){
            console.log(e)
        }finally {
            setLoading(false)
        }
    }
    return {createGroup,loading,success,error}
}
export default useCreateGroup;