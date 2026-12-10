import { useCallback, useState, useRef } from "react";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import axios from "axios";
import { followingCountChanged } from "../redux/slices/UserSlice"
import { viewedProfileInvalidated } from "../redux/slices/viewedProfileSlice"
const backendUrl = import.meta.env.VITE_BACKEND_URL

//optimistic follow toggle for one user (used by list rows)
const useFollow = (userId, initialFollowing = false) => {
  const dispatch = useDispatch()
  const [isFollowing, setIsFollowing] = useState(initialFollowing)
  const inFlight = useRef(false)

  const toggle = useCallback(async () => {
    if(inFlight.current) return
    inFlight.current = true

    const wasFollowing = isFollowing
    const delta = wasFollowing ? -1 : 1
    const flip = v => !v

    setIsFollowing(flip)
    try{
      const response = wasFollowing
        ? await axios.delete(`${backendUrl}/auth/${userId}/unfollow`, { withCredentials: true })
        : await axios.post(`${backendUrl}/auth/${userId}/follow`, {}, { withCredentials: true })

      toast.success(response.data.message, { id: "follow-status" })
      dispatch(followingCountChanged(delta))
      dispatch(viewedProfileInvalidated(userId))
    } 
    catch(error){
      setIsFollowing(flip)
      toast.error(error?.response?.data?.message || "Couldn't update follow status.", { id: "follow-error" })
    }
    finally{
      inFlight.current = false
    }
  }, [dispatch, isFollowing, userId])

  return { isFollowing, toggle }
}

export default useFollow