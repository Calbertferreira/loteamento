"use client"

import { useEffect } from "react"

export function PwaRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return
    if (process.env.NODE_ENV !== "production") return

    navigator.serviceWorker.register("/sw.js").catch(() => {
      // O app continua funcionando normalmente mesmo sem service worker.
    })
  }, [])

  return null
}
