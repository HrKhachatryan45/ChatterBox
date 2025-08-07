import {useState} from "react";
import useGetCookie from "../CSRF/useGetCookie.jsx";
import {useAuthContext} from "../../context/useAuthContext.jsx";

const useLoginGoogle = () => {
    const [loadingG, setLoadingG] = useState(false);
    const [errorG, setErrorG] = useState('');
    const {getCookie} = useGetCookie()
    const [successG, setSuccessG] = useState('');
    const {setAuthUser} = useAuthContext()
    const loginGoogle = async (token) => {

    const csrftoken =  getCookie('csrftoken')
        setSuccessG('')
        setErrorG('')
        try {
            setLoadingG(true);
            const response = await fetch('/auth/login/google', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': csrftoken, // from cookie
              },
              body: JSON.stringify({access_token:token}),
              credentials: 'include', // <-- important
            });


            const json = await response.json()
            if (json.error){
                setErrorG(json.error)
            }
            if (response.ok){
                setErrorG('')
                localStorage.setItem('user',JSON.stringify(json))
                setAuthUser(json)
            }

        }catch (error) {
            console.log(error);
        }finally {
            setLoadingG(false);
        }
    }
    return {loginGoogle,errorG,loadingG,successG,setErrorG}
}
export default useLoginGoogle