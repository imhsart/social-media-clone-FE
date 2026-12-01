import { configureStore } from "@reduxjs/toolkit";
import userReducer from "./slices/UserSlice"
import postsReducer from "./slices/PostsSlice"
import viewedProfileReducer from "./slices/viewedProfileSlice"
import savedReducer from "./slices/SavedSlice"

const Store = configureStore({
  reducer: {
    user: userReducer,
    posts: postsReducer,
    viewedProfile: viewedProfileReducer,
    saved: savedReducer
  }
})

export default Store