import {useState} from "react";
import useGetCookie from "../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../context/useAuthContext.jsx";

const useLogin = () => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const {getCookie} = useGetCookie()
    const [success, setSuccess] = useState('');
    const {setAuthUser} = useAuthContext()
    const login = async (loginForm) => {

    const csrftoken =  getCookie('csrftoken')
        setSuccess('')
        setError('')
        try {
            setLoading(true);
            const response = await fetch('/auth/login', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': csrftoken, // from cookie
              },
              body: JSON.stringify(loginForm),
              credentials: 'include', // <-- important
            });


            const json = await response.json()
            if (json.error){
                setError(json.error)
            }
            if (response.ok){
                setError('')
                localStorage.setItem('user',JSON.stringify(json))
                setAuthUser(json)
            }

        }catch (error) {
            console.log(error);
        }finally {
            setLoading(false);
        }
    }
    return {login,error,loading,success,setError}
}
export default useLogin