import { useEffect, useState } from 'react'
import { loadImageSource } from '../../services/api'
import './image-upload.css'

export default function ImagePreview({ src, alt, className = '' }) {
    const [image, setImage] = useState({ path: '', source: '' })

    useEffect(() => {
        let active = true
        let objectUrl = ''
        if (!src) return undefined

        loadImageSource(src)
            .then((source) => {
                if (!active) {
                    if (source.startsWith('blob:')) URL.revokeObjectURL(source)
                    return
                }
                if (source.startsWith('blob:')) objectUrl = source
                setImage({ path: src, source })
            })
            .catch(() => {
                if (active) setImage({ path: src, source: '' })
            })

        return () => {
            active = false
            if (objectUrl) URL.revokeObjectURL(objectUrl)
        }
    }, [src])

    return image.path === src && image.source ? <img className={className} src={image.source} alt={alt} /> : null
}