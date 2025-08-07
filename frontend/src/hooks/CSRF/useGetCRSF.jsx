const useGetCRSF = () => {
    const getCSRF = async () => {
        try {
            const response = await fetch('/auth/csrf/init',{
                method:"GET",
                credentials:'include'
            })
              console.log('Response headers:', [...response.headers.entries()]);

        }catch (e) {
            console.log(e)
        }
    }
    return {getCSRF}
}
export default useGetCRSF;