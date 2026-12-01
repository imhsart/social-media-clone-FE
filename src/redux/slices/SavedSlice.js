import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import { resetUser } from "./UserSlice"
import { postUpdated, postDeleted, postCommentsChanged } from "./PostsSlice"
import { viewedPostUpdated, viewedPostCommentsChanged } from "./viewedProfileSlice"
const backendUrl = import.meta.env.VITE_BACKEND_URL

const initialState = {
  items: [],
  page: 0,
  hasMore: false,
  status: "idle",
  error: null
}

const fetchSavedPosts = createAsyncThunk("saved/fetchSavedPosts", async ({ page = 1 } = {}, { rejectWithValue }) => {
  try{
    const res = await axios.get(`${backendUrl}/auth/saved`, { params: { page }, withCredentials: true })
    return { posts: res.data.data, page: res.data.page, hasMore: res.data.hasMore }
  }
  catch(error){
    return rejectWithValue(error?.response?.data?.message || "Failed to fetch saved posts.")
  }
},
{
  condition: ({ page = 1 } = {}, { getState }) => {
    const { status, hasMore } = getState().saved
    if(status === "loading") return false
    return page === 1 ? true : hasMore
  }
})

const replacePost = (state, { payload }) => {
  const i = state.items.findIndex(p => p._id === payload._id)
  if(i !== -1) state.items[i] = payload
}

const changeComments = (state, { payload: { postId, delta } }) => {
  const post = state.items.find(p => p._id === postId)
  if(post) post.commentsCount = Math.max((post.commentsCount ?? 0) + delta, 0)
}

const savedSlice = createSlice({
  name: "saved",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSavedPosts.pending, (state) => {
        state.status = "loading"
        state.error = null
      })
      .addCase(fetchSavedPosts.fulfilled, (state, { payload }) => {
        if(payload.page === 1){
          state.items = payload.posts
        }else{
          const seen = new Set(state.items.map(p => p._id))
          state.items.push(...payload.posts.filter(p => !seen.has(p._id)))
        }
        state.page = payload.page
        state.hasMore = payload.hasMore
        state.status = "succeeded"
      })
      .addCase(fetchSavedPosts.rejected, (state, { payload }) => {
        state.status = "failed"
        state.error = payload
      })
      .addCase(postUpdated, replacePost)
      .addCase(viewedPostUpdated, replacePost)
      .addCase(postCommentsChanged, changeComments)
      .addCase(viewedPostCommentsChanged, changeComments)
      .addCase(postDeleted, (state, { payload: postId }) => {
        state.items = state.items.filter(p => p._id !== postId)
      })
      .addCase(resetUser, () => initialState)
  }
})

export { fetchSavedPosts }
export default savedSlice.reducer