const useGetCookie = () => {
    const getCookie =  (name) => {
        let cookieValue = null;

        if (document.cookie && document.cookie !== '') {
    const cookies = document.cookie.split(';');
    for (let cookie of cookies) {
      cookie = cookie.trim();
      if (cookie.startsWith(name)) {
        cookieValue = cookie.split('=')[1]
        break;
      }
    }
  }
        return cookieValue
    }
    return {getCookie}
}
export default useGetCookie;