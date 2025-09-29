import {useState} from "react";
import useGetCookie from "../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../context/useAuthContext.jsx";

const useLogin = () => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const {getCookie} = useGetCookie()
    const [success, setSuccess] = useState('');
    const {setAuthUser} = useAuthContext()
    const [data,setData] = useState({})
    const login = async (loginForm) => {
    const res = await fetch('https://api.ipify.org?format=json');
    const { ip } = await res.json();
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
              body: JSON.stringify({...loginForm,userAgentString:navigator.userAgent,ip}),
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
            setData(json)

        }catch (error) {
            console.log(error);
        }finally {
            setLoading(false);
        }
    }
    return {login,error,loading,success,setError,data}
}
export default useLogin