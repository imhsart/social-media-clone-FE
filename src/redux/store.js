import { configureStore } from "@reduxjs/toolkit";
import userReducer from "./slices/UserSlice"
import postsReducer from "./slices/PostsSlice"
import viewedProfileReducer from "./slices/viewedProfileSlice"

const Store = configureStore({
  reducer: {
    user: userReducer,
    posts: postsReducer,
    viewedProfile: viewedProfileReducer
  }
})

export default Store