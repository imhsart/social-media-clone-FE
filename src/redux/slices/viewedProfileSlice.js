import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import { resetUser } from "./UserSlice";
const backendUrl = import.meta.env.VITE_BACKEND_URL

const initialState = {
  userId: null,
  items: [],
  error: null,
  status: "idle",
  page: 0,
  hasMore: false,
  isPrivate: false
}

const fetchViewedPosts = createAsyncThunk(
  "viewedProfile/fetchPosts",
  async ({ userId, page = 1 }, { rejectWithValue}) => {
    try{
        const res = await axios.get(`${backendUrl}/post/users/${userId}/get-posts`, {
          params: { page },
          withCredentials: true
        })
        return { userId, posts: res.data.data, page: res.data.page, hasMore: res.data.hasMore }
    }
    catch(error){
      return rejectWithValue({
        message: error?.response?.data?.message || "Failed to fetch posts.",
        isPrivate: error?.response?.data?.isPrivate === true
      })
    }
  },
  {
    condition: ({ userId, page = 1 }, { getState }) => {
      const s = getState().viewedProfile
      const sameUser = s.userId === userId
      if(page === 1){
        return !(sameUser && (s.status === "loading" || s.status === "succeeded"))
      }
      return sameUser && s.status === "succeeded" && s.hasMore
    }
  }
)

const viewedProfileSlice = createSlice({
  name: "viewedProfile", 
  initialState,
  reducers: {
    viewedPostUpdated: (state, { payload }) => {
      const i = state.items.findIndex(p => p._id === payload._id)
      if( i!== -1) state.items[i] = payload
    },
    clearViewedProfile: () => initialState,
    viewedPostCommentsChanged: (state, { payload: { postId, delta } }) => {
      const post = state.items.find(p => p._id === postId)
      if(post) post.commentsCount = Math.max((post.commentsCount ?? 0) + delta, 0)
    },
    viewedProfileInvalidated: (state, { payload: userId }) => state.userId === userId ? initialState : state
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchViewedPosts.pending, (state, { meta }) => {
        const { userId } = meta.arg

        if(state.userId !== userId){
          Object.assign(state, initialState, { userId })
        }
        state.status = "loading"
        state.error = null
        state.isPrivate = false
      })
      .addCase(fetchViewedPosts.fulfilled, (state, { payload }) => {
        if(payload.userId !== state.userId) return

        if(payload.page === 1){
          state.items = payload.posts
        }else{
          const seen = new Set(state.items.map(p => p._id))
          state.items.push(...payload.posts.filter(p => !seen.has(p._id)))
        }
        state.page = payload.page
        state.hasMore = payload.hasMore
        state.status = "succeeded"
        state.isPrivate = false
      })
      .addCase(fetchViewedPosts.rejected, (state, { meta, payload }) => {
        if(meta.arg.userId !== state.userId) return
        state.status = "failed"
        state.error = payload?.message || "Failed to fetch posts."
        state.isPrivate = payload?.isPrivate ?? false
      })
      .addCase(resetUser, () => initialState)
  }
})

export { fetchViewedPosts }
export const { viewedPostUpdated, clearViewedProfile, viewedPostCommentsChanged, viewedProfileInvalidated } = viewedProfileSlice.actions
export default viewedProfileSlice.reducer