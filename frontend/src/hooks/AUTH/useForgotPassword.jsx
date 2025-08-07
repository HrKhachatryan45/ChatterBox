import {useState} from "react";
import useGetCookie from "../CSRF/useGetCookie.jsx";

const useForgotPassword = () => {
    const [success,setSuccess] = useState("")
    const [error,setError] = useState("")
    const [loading,setLoading] = useState(false)
    const {getCookie} = useGetCookie()
    const forgotPassword = async (email) => {
        const csrftoken = getCookie('csrftoken')
        setLoading(true)
        try {
            const response = await fetch('/auth/forgotPasswordEmail',{
                method:"POST",
                  headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': csrftoken, // from cookie
              },
              body: JSON.stringify({email}),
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
    return {forgotPassword,error,success,loading}
}
export default  useForgotPassword;