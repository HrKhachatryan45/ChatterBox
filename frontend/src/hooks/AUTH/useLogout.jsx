import {useState} from "react";
import useGetCookie from "../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../context/useAuthContext.jsx";

const useLogout = () => {
    const [loading, setLoading] = useState(false);
    const {getCookie} = useGetCookie()
    const {setAuthUser} = useAuthContext()
    const logout = async () => {
    const csrftoken =  getCookie('csrftoken')
        try {
            setLoading(true);
            const response = await fetch('/auth/logout', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': csrftoken, // from cookie
              },
              credentials: 'include', // <-- important
            });

            const json = await response.json()
            if (response.ok){
                localStorage.removeItem('user')
                setAuthUser(null)
            }

        }catch (error) {
            console.log(error);
        }finally {
            setLoading(false);
        }
    }
    return {logout,loading}
}
export default useLogout