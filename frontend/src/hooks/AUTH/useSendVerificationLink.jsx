import {useState} from "react";
import useGetCookie from "../CSRF/useGetCookie.jsx";

const useSendVerificationLink = () => {
    const [loadingV, setLoadingV] = useState(false);
    const [success, setSuccess] = useState('');
    const {getCookie} = useGetCookie()

    const [error, setError] = useState('');

    const sendLink = async () => {
        setLoadingV(true)
        setError('')
        setSuccess('')
        try {
            const csrftoken =  getCookie('csrftoken')
        const  response = await fetch('/auth/sendVerificationEmail',{
            method:'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': csrftoken, // from cookie
            },
            credentials: 'include', // <-- important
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
            setLoadingV(false)
        }
    }
    return {sendLink,loadingV,success,error,setSuccessV:setSuccess}
}
export default useSendVerificationLink;