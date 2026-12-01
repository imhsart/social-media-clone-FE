import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchSavedPosts } from "../redux/slices/SavedSlice";

const useSavedPosts = () => {
  const dispatch = useDispatch()
  const saved = useSelector(state => state.saved)

  const load = useCallback((page = 1) => dispatch(fetchSavedPosts({ page })), [dispatch])

  return { ...saved, load }
}

export default useSavedPosts