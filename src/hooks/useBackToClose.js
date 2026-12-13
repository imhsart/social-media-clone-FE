import { useEffect, useRef } from "react";

const useBackToClose = (onClose) => {
  const onCloseRef = useRef(onClose)
  const tokenRef = useRef(null)
  const activeRef = useRef(false)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    activeRef.current = true

    if(!tokenRef.current){
      tokenRef.current = `overlay-${Date.now()}-${Math.random()}`
      window.history.pushState({ ...window.history.state, overlay: tokenRef.current }, "")
    }

    const token = tokenRef.current

    const onPop = () => {
      if(window.history.state?.overlay === token) return
      tokenRef.current = null
      onCloseRef.current()
    }

    window.addEventListener("popstate", onPop)

    return () => {
      window.removeEventListener("popstate", onPop)
      activeRef.current = false

      Promise.resolve().then(() => {
        const current = tokenRef.current
        if(activeRef.current || !current) return
        tokenRef.current = null
        if(window.history.state?.overlay === current){
          window.history.back()
        }
      })
    }
  }, [])
}

export default useBackToClose