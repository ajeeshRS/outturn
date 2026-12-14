"use client"

import { useEffect, useRef } from "react"

// Project a woven figure eight. Local cross sections turn with the tangent.
export function Orbit() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = canvas.current!
    const ctx = el.getContext("2d")!
    const { sin, cos, PI } = Math
    const points: number[][] = []
    for (let i = 0; i < 440; i++) {
      const t = i / 440 * PI * 2
      const dx = 218*cos(t), dy = 202*cos(2*t)
      const length = Math.hypot(dx, dy)
      for (let j = 0; j < 76; j++) {
        const a = j / 76 * PI * 2 + t * 2
        const radius = 53 + 13*cos(3*t + a*2)
        const x = 218*sin(t) - dy / length * radius * cos(a)
        const y = 101*sin(2*t) + dx / length * radius * cos(a)
        const z = 110*cos(t) + radius*sin(a)
        const light = (sin(a)*.5 + .5) ** 2
        points.push([320 + x*.94 + y*.342, 235 + y*.94 - x*.342, z, light, j])
      }
    }
    points.sort((a,b) => a[2]-b[2])
    const resize = () => {
      const scale = Math.min(2, window.devicePixelRatio) * el.clientWidth / 640
      el.width = Math.round(640*scale)
      el.height = Math.round(470*scale)
      ctx.setTransform(scale,0,0,scale,0,0)
      for (const [x,y,z,light,j] of points) {
        const bright = .12 + .75*light + .12*z/180
        ctx.fillStyle = j % 6 === 0 ? "#ffffff" : z > 0 ? "#e0fbec" : "#8ce1c2"
        ctx.globalAlpha = Math.max(.06, bright)
        const size = .95 + light*.85 + z/420
        ctx.fillRect(x,y,size,size)
      }
    }
    const observer = new ResizeObserver(resize)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return <canvas ref={canvas} width="640" height="470" aria-hidden className="block h-auto w-full" />
}
