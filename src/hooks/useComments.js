import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
const backendUrl = import.meta.env.VITE_BACKEND_URL

const emptyThread = { items: [], page: 0, hasMore: false, status: "idle", open: false }

const mergeUnique = (prev, next) => {
  const seen = new Set(prev.map(c => c._id))
  return [...prev, ...next.filter(c => !seen.has(c._id))]
}

const useComments = (postId) => {
  const [comments, setComments] = useState([])
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [status, setStatus] = useState("loading")
  const [threads, setThreads] = useState({})
  const [isPosting, setIsPosting] = useState(false)
  const threadsRef = useRef(threads)
  const pendingLikes = useRef(new Set())
  const aborters = useRef(new Set())

  useEffect(() => {
    const set = aborters.current
    return () => {
      set.forEach(c => c.abort())
      set.clear()
    }
  }, [postId])

  const getWithAbort = useCallback(async (url, params) => {
    const controller = new AbortController()
    aborters.current.add(controller)
    try{
      return await axios.get(url, { params, withCredentials: true, signal: controller.signal })
    }
    finally{
      aborters.current.delete(controller)
    }
  }, [])


  useEffect(() => {
    threadsRef.current = threads
  }, [threads])

  const updateThread = useCallback((parentId, fn) => {
    setThreads(prev => ({...prev, [parentId]: fn(prev[parentId] ?? emptyThread) }))
  }, [])

  //editing comment
  const patchComment = useCallback((commentId, parentId, patch) => {
    const apply = (c) => c._id === commentId
      ? { ...c, ...(typeof patch === "function" ? patch(c) : patch)}
      : c
    
    if(parentId){
      updateThread(parentId, t => ({ ...t, items: t.items.map(apply) }))
    }
    else{
      setComments(prev => prev.map(apply))
    } 
  }, [updateThread])


  //getting top level comments
  const loadComments = useCallback(async (nextPage = 1) => {
    setStatus("loading")
    try{
      const res = await getWithAbort(`${backendUrl}/comment/${postId}/get-comments`, { page: nextPage })
      setComments(prev => nextPage === 1 ? res.data.comments : mergeUnique(prev, res.data.comments))
      setPage(res.data.page)
      setHasMore(res.data.hasMore)
      setStatus("succeeded")
    }
    catch(error){
      if(axios.isCancel(error)) return
      setStatus("failed")
    }
  }, [postId, getWithAbort])

  useEffect(() => {
    loadComments()
  }, [loadComments])

  //loading replies of one top level comment
  const loadReplies = useCallback(async (parentId, nextPage = 1) => {
    updateThread(parentId, t => ({ ...t, open: true, status: "loading"}))
    try{
      const res = await getWithAbort(`${backendUrl}/comment/${postId}/${parentId}/get-replies`, { page: nextPage })
      updateThread(parentId, t => ({
        ...t,
        items: nextPage === 1 ? res.data.replies : mergeUnique(t.items, res.data.replies),
        page: res.data.page,
        hasMore: res.data.hasMore,
        status: "succeeded"
      }))
    }
    catch(error){
      if(axios.isCancel(error)) return
      updateThread(parentId, t => ({ ...t, status: "failed" }))
    }
  }, [postId, updateThread, getWithAbort])

  const toggleReplies = useCallback((parentId) => {
    const thread = threadsRef.current[parentId]
    if(!thread || thread.status === "idle"){
      loadReplies(parentId, 1)
      return
    }

    updateThread(parentId, t => ({ ...t, open: !t.open }))
  }, [loadReplies, updateThread])

  //target: null for a top level comment, or {commentId, parentId} for a reply to a comment
  const addComment = useCallback(async (message, target) => {
    setIsPosting(true)
    try{
      const res = await axios.post(`${backendUrl}/comment/${postId}/create`, 
        { comment: message, parentCommentId: target?.commentId },
        { withCredentials: true }
      )
      const created = res.data.data
      if(!target){
        setComments(prev => [created, ...prev])
      }
      else{
        const { parentId } = target
        setComments(prev => prev.map(c => c._id === parentId ? { ...c, replyCount: c.replyCount + 1 } : c))

        const thread = threadsRef.current[parentId]
        if(thread?.open && thread.status === "succeeded" && !thread.hasMore){
          updateThread(parentId, t => ({ ...t, items: [...t.items, created] }))
        }
        else if(!thread?.open){
          loadReplies(parentId, 1)
        }
      }
      return true
    }
    catch(error){
      toast.error(error?.response?.data?.message || "Couldn't post your comment.")
      return false
    }
    finally{
      setIsPosting(false)
    }
  }, [postId, updateThread, loadReplies])

  //like /unlike (optimistic)
  const toggleLike = useCallback(async (commentId, parentId) => {
    if(pendingLikes.current.has(commentId)) return
    pendingLikes.current.add(commentId)

    const flip = (c) => ({
      isLiked: !c.isLiked,
      likesCount: Math.max(c.likesCount + (c.isLiked ? -1 : 1), 0)
    })

    patchComment(commentId, parentId, flip)
    try{
      const res = await axios.post(`${backendUrl}/comment/${postId}/like/${commentId}`, {}, {withCredentials: true})
      patchComment(commentId, parentId, { likesCount: res.data.likesCount, isLiked: res.data.isLiked })
    }
    catch(error){
      patchComment(commentId, parentId, flip)
      toast.error(error?.response?.data?.message || "Couldn't update like.", { id: "comment-like-error"})
    }
    finally{
      pendingLikes.current.delete(commentId)
    }
  }, [postId, patchComment])


  //edit (pessimistic)
  const editComment = useCallback(async (commentId, parentId, message) => {
    setIsPosting(true)
    try{
      const res = await axios.patch(`${backendUrl}/comment/${postId}/edit/${commentId}`, 
        { message },
        { withCredentials: true }
      )
      const { message: saved, isEdited } = res.data.data
      patchComment(commentId, parentId, { message: saved, isEdited })
      return true
    }
    catch(error){
      toast.error(error?.response?.data?.message || "Couldn't edit your comment.")
      return false
    }
    finally{
      setIsPosting(false)
    }
  }, [postId, patchComment])

  //delete comment (pessimistic) soft deletion at backend
  const deleteComment = useCallback(async (commentId, parentId) => {
    try{
      await axios.delete(`${backendUrl}/comment/${postId}/delete/${commentId}`, { withCredentials: true })
      patchComment(commentId, parentId, {
        isDeleted: true,
        message: "This comment was deleted.",
        author: null, 
        replyTo: null
      })
      if(parentId){
        setComments(prev => prev.map(c => c._id === parentId ? { ...c, replyCount: Math.max(c.replyCount - 1, 0) } : c ))
      }
      return true
    }
    catch(error){
      toast.error(error?.response?.data?.message || "Couldn't delete the comment.")
      return false
    }
  }, [postId, patchComment])

  return { comments, page, hasMore, status, threads, isPosting, loadComments, loadReplies, toggleReplies, addComment, toggleLike, editComment, deleteComment }
}

export default useComments