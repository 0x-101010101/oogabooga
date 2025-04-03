// components/ChangeTextOnImage.tsx
import { useEffect, useRef } from 'react'

const TextedImage = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (canvas) {
      const ctx = canvas.getContext('2d')
      const image = new Image()
      image.src = '/social-preview.png'

      image.onload = () => {
        if (ctx) {
          ctx.drawImage(image, 0, 0, canvas.width, canvas.height)

          ctx.font = '30px Arial'
          ctx.fillStyle = 'white'
          ctx.textAlign = 'center'

          ctx.fillText('Your New Text', canvas.width / 2, canvas.height / 2)
        }
      }
    }
  }, [])

  return <canvas ref={canvasRef} width={500} height={500} />
}

export default TextedImage
