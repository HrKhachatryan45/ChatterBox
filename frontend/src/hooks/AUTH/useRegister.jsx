import {useState} from "react";
import useGetCookie from "../CSRF/useGetCookie.jsx";

const useRegister = () => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const {getCookie} = useGetCookie()
    const [success, setSuccess] = useState('');
    const register = async (registerForm) => {
    const csrftoken =  getCookie('csrftoken')
        try {
            setLoading(true);
            const response = await fetch('http://localhost:8000/auth/register', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': csrftoken, // from cookie
              },
              body: JSON.stringify(registerForm),
              credentials: 'include', // <-- important
            });


            const json = await response.json()
            if (json.error){
                setError(json.error)
            }
            if (response.ok){
                setError('')
                setSuccess(json.message)
            }

        }catch (error) {
            console.log(error);
        }finally {
            setLoading(false);
        }
    }
    return {register,error,loading,success,setSuccess,setError}
}
export default useRegister