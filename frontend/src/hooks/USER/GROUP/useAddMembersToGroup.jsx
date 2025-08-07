import useGetCookie from "../../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../../context/useAuthContext.jsx";
import useRefreshAccessToken from "../../AUTH/useRefreshAccessToken.jsx";
import {useState} from "react";

const useAddMembersToGroup = () => {
    const {getCookie} = useGetCookie()
    const {authUser,setAuthUser} = useAuthContext()
    const [success,setSuccess] =useState('')
    const [loading,setLoading] = useState(false)
    const  {refreshAccessToken} = useRefreshAccessToken()
    const access_token = authUser.access_token
    const addMembersTo = async (members,groupId) => {
        setLoading(true)
        const attempt = async (access_token) => {
            try {
                const csrftoken =  getCookie('csrftoken')
                const  response = await fetch('/user/addMembersToGroup/' + groupId ,{
                    method:'PUT',
                    headers: {
                        'X-CSRFToken': csrftoken,
                        "Authorization": `Bearer ${access_token}`
                    },
                    body:JSON.stringify({members}),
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
                setSuccess(true)
                let user = JSON.parse(localStorage.getItem('user'))
                let groups = user.user.groups
                let updatedGroups = groups.map((gc) => gc.id === json.group_data.id ? json.group_data : gc)
                let updatedUser = {...user.user,groups:updatedGroups}
               setAuthUser((prev) => ({access_token:prev.access_token,user:updatedUser}))
            }

        }catch (e){
            console.log(e)
        }finally {
            setLoading(false)
        }
    }
    return {addMembersTo,loading,success}
}
export default useAddMembersToGroup;