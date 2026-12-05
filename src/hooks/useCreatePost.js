import { useState, useRef, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import toast from "react-hot-toast";
import { postAdded } from "../redux/slices/PostsSlice"
import { updateProfile } from "../redux/slices/UserSlice";
const backendUrl = import.meta.env.VITE_BACKEND_URL

export const CAPTION_LIMIT = 250
const IMAGE_LIMIT = 10 * 1024 * 1024
const VIDEO_LIMIT = 30 * 1024 * 1024

const useCreatePost = ({ onSuccess } = {}) => {
  const dispatch = useDispatch()
  const postCount = useSelector(state => state.user.data?.postCount)
  const [caption, setCaption] = useState("")
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [mentions, setMentions] = useState([])
  const [isPosting, setIsPosting] = useState(false)
  
  const inFlight = useRef(false)

  useEffect(() => {
    if(!file){
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreview({ url, isVideo: file.type.startsWith("video/") })

    return () => URL.revokeObjectURL(url)
  }, [file])

  const selectFile = (picked) => {
    if(!picked) return
    const isImage = picked.type.startsWith("image/")
    const isVideo = picked.type.startsWith("video/")
    if(!isImage && !isVideo){
      toast.error("File must be an image or video.")
      return
    }
    if(picked.size > (isImage ? IMAGE_LIMIT : VIDEO_LIMIT)){
      toast.error(`${isImage ? "Images" : "Videos"} must be ${isImage ? "10MB" : "30MB"} or less.`)
      return
    }
    setFile(picked)
  }

  const removeFile = () => setFile(null)

  const removeMention = (userId) => {
    setMentions(prev => prev.filter(u => u._id !== userId))
  }

  const trimmed = caption.trim()
  const canPost = (trimmed.length > 0 || Boolean(file)) && !isPosting

  async function submit(){
    if(inFlight.current) return
    if(!trimmed && !file){
      toast.error("Add a caption or media to post.")
      return
    }
    inFlight.current = true
    setIsPosting(true)

    const formData = new FormData()
    formData.append("caption", trimmed)
    formData.append("mentioned", JSON.stringify(mentions.map(u => u._id)))
    if(file) formData.append("file", file)

    try{
      const response = await axios.post(`${backendUrl}/post/create`, formData, { withCredentials: true})
      if(response.data.success){
        dispatch(postAdded(response.data.data))
        if(typeof postCount === "number"){
          dispatch(updateProfile({ postCount: postCount + 1 }))
        }
        toast.success(response.data.message)
        onSuccess?.()
      }
    }
    catch(error){
      toast.error(error?.response?.data?.message || "Failed to create the post. Please try again.")
    }
    finally{
      inFlight.current = false
      setIsPosting(false)
    }
  }

  return {
    caption, setCaption, 
    file, preview, selectFile, removeFile,
    mentions, setMentions, removeMention,
    isPosting, canPost, submit
  }
}

export default useCreatePost