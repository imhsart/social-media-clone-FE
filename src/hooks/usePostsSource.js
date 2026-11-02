import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAllPosts } from "../redux/slices/PostsSlice";
import { fetchViewedPosts } from "../redux/slices/viewedProfileSlice"

const emptySource = {
  items: [],
  page: 0,
  hasMore: false, 
  status: "idle",
  error: null,
  isPrivate: false
}

const usePostsSource = (userId) => {
  const dispatch = useDispatch()
  const myId = useSelector(state => state.user.data?.userId)
  const own = useSelector(state => state.posts)
  const viewed = useSelector(state => state.viewedProfile)

  const isOwn = userId === myId
  const source = isOwn ? own : viewed.userId === userId ? viewed : emptySource
  const load = useCallback((page = 1) => {
    if(!userId || !myId) return
    return dispatch(isOwn ? fetchAllPosts({ page }) : fetchViewedPosts({ userId, page }))
  }, [dispatch, isOwn, myId, userId])

  return { ...source, isOwn, load}
} 


export default usePostsSource