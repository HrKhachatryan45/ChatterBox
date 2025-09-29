import {useState} from "react";
import useGetCookie from "../CSRF/useGetCookie.jsx";

const useResetPassword = () => {
    const [success,setSuccess] = useState("")
    const [error,setError] = useState("")
    const [loading,setLoading] = useState(false)
    const {getCookie} = useGetCookie()
    const resetPassword = async (resetForm,uid64,token,otp = null) => {
        const csrftoken = getCookie('csrftoken')
        setLoading(true)
        try {
            const response = await fetch(`/auth/resetPassword/${uid64}/${token}?otp=${otp}` ,{
                method:"POST",
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': csrftoken, // from cookie
                },
                body: JSON.stringify(resetForm),
                credentials: 'include'
            })

            const json = await response.json()
            if (json.error){
                setError(json.error)
            }
            if (response.ok){
                setError('')
                setSuccess(json.message)
            }

        }catch (e) {
            console.log(e)
        }finally {
            setLoading(false)
        }
    }
    return {resetPassword,error,success,loading,setError}
}
export default  useResetPassword;