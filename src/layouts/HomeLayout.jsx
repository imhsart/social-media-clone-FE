import { useEffect } from "react"
import { Outlet, useLocation } from "react-router-dom"
import { useDispatch } from "react-redux"
import Sidebar from "../components/Sidebar"
import Navbar from "../components/Navbar"
import { clearViewedProfile } from "../redux/slices/viewedProfileSlice"

const HomeLayout = () => {
  const { pathname } = useLocation()
  const dispatch = useDispatch()

  useEffect(() => {
    if(!pathname.startsWith("/user/")){
      dispatch(clearViewedProfile())
    }
  }, [pathname, dispatch])
  
  return (
    <div className="font-mono">
      <Sidebar />
      <Navbar />
      <main className="pt-16 pb-16 md:pt-20 md:pb-2 md:pl-20 lg:pl-[clamp(220px,15%,280px)] bg-bg">
        <Outlet />
      </main>
    </div>
  )
}

export default HomeLayout