import { useEffect, useRef, useState } from 'react'
import ImagePreview from './ImagePreview'
import { structureApi } from '../../services/api'

const maximumImageSize = 5 * 1024 * 1024

export default function ImageUploadField({ value, onChange, onUploadingChange, label = 'Image' }) {
    const cameraInput = useRef(null)
    const deviceInput = useRef(null)
    const [localPreview, setLocalPreview] = useState('')
    const [uploading, setUploading] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => () => {
        if (localPreview) URL.revokeObjectURL(localPreview)
    }, [localPreview])

    async function selectImage(event) {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (!file) return
        if (!file.type.startsWith('image/')) {
            setError('Choose an image file.')
            return
        }
        if (file.size > maximumImageSize) {
            setError('Image must be 5 MB or smaller.')
            return
        }

        setError('')
        setLocalPreview(URL.createObjectURL(file))
        setUploading(true)
        onUploadingChange?.(true)
        try {
            const result = await structureApi.uploadImage(file)
            onChange(result.url)
        } catch (uploadError) {
            setLocalPreview('')
            setError(uploadError.message)
        } finally {
            setUploading(false)
            onUploadingChange?.(false)
        }
    }

    function clearImage() {
        setLocalPreview('')
        setError('')
        onChange('')
    }

    return (
        <div className="image-upload-field">
            <div className="image-upload-heading">
                <div><strong>{label}</strong><span>Optional · JPEG, PNG, WebP, or GIF · Up to 5 MB</span></div>
                {uploading && <span className="image-upload-progress">Uploading…</span>}
            </div>
            {(localPreview || value) && (
                <div className="image-upload-preview">
                    {localPreview
                        ? <img src={localPreview} alt="Selected image preview" />
                        : <ImagePreview src={value} alt="Uploaded image preview" />}
                    <button type="button" onClick={clearImage} disabled={uploading} aria-label="Remove image">Remove image</button>
                </div>
            )}
            <div className="image-upload-actions">
                <button type="button" className="image-upload-button" onClick={() => cameraInput.current?.click()} disabled={uploading}>Take photo</button>
                <button type="button" className="image-upload-button" onClick={() => deviceInput.current?.click()} disabled={uploading}>Choose from device</button>
                <input ref={cameraInput} type="file" accept="image/*" capture="environment" onChange={selectImage} hidden />
                <input ref={deviceInput} type="file" accept="image/*" onChange={selectImage} hidden />
            </div>
            {error && <p className="image-upload-error" role="alert">{error}</p>}
        </div>
    )
}