import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";
import {useState} from "react";

const useEditGroup = () => {
    const {getCookie} = useGetCookie()
    const {authUser,setAuthUser} = useAuthContext()
    const [error,setError] = useState('')
    const [success,setSuccess] = useState('')
    const  {refreshAccessToken} = useRefreshAccessToken()
    const [loading,setLoading] = useState(false)
    const access_token = authUser.access_token
    const editGroup = async (formData,groupId) => {
        setError('')
        setLoading(true)
        const attempt = async (access_token) => {
            try {
            const csrftoken =  getCookie('csrftoken')
            const  response = await fetch('/user/editGroup/'+groupId,{
                method:'POST',
                headers: {
                    'X-CSRFToken': csrftoken,
                    "Authorization": `Bearer ${access_token}`
                },
                body:formData,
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
            
            if(!response.ok){
                setSuccess('')
                setError(json.error)
            }
            if (response.ok){
                setError('')
                setSuccess('Group successfully updated')
                let user = JSON.parse(localStorage.getItem('user'))
                let groups = user.user.groups
                let updatedGroups = groups.map((gc) => gc.id === json.group_data.id ? json.group_data : gc)
                let updatedUser = {...user.user,groups:updatedGroups}
                localStorage.setItem('user',JSON.stringify({access_token:authUser.access_token,user:updatedUser}))
               setAuthUser((prev) => ({access_token:prev.access_token,user:updatedUser}))
            }
        }catch (e){
            console.log(e)
        }finally {
            setLoading(false)
        }
    }
    return {editGroup,loading,error,success,setSuccess}
}
export default useEditGroup;