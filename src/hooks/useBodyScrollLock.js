import { useEffect } from "react";

let lockCount = 0
let savedOverflow = ""

const useBodyScrollLock = () => {
  useEffect(() => {
    if(lockCount === 0){
      savedOverflow = document.body.style.overflow
      document.body.style.overflow = "hidden"
    }
    lockCount++

    return () => {
      lockCount--
      if(lockCount === 0){
        document.body.style.overflow = savedOverflow
      }
    }
  }, [])
}

export default useBodyScrollLock