import {useState} from "react";
import useGetCookie from "../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../context/useAuthContext.jsx";

const useRegisterGoogle = () => {
    const [loadingG, setLoadingG] = useState(false);
    const [errorG, setErrorG] = useState('');
    const {getCookie} = useGetCookie()
    const [successG, setSuccessG] = useState('');
    const {setAuthUser} = useAuthContext()
    const registerGoogle = async (access_token) => {
    const csrftoken =  getCookie('csrftoken')
        try {
            setLoadingG(true);
            const response = await fetch('auth/register/google', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': csrftoken, // from cookie
              },
              body: JSON.stringify({access_token}),
              credentials: 'include', // <-- important
            });


            const json = await response.json()
            if (json.error){
                setErrorG(json.error)
            }
            if (response.ok){
                setErrorG('')
                setSuccessG(json.message)
                localStorage.setItem('user',JSON.stringify(json))
                setAuthUser(json)
            }

        }catch (error) {
            console.log(error);
        }finally {
            setLoadingG(false);
        }
    }
    return {registerGoogle,errorG,loadingG,successG,setSuccessG,setErrorG}
}
export default useRegisterGoogle