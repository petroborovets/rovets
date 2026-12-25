import {useLocation} from "react-router";

function useQueryParams() {
    const {search} = useLocation();
    return new URLSearchParams(search);
}


export default useQueryParams;