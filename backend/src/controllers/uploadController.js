const fs = require('node:fs')
const path = require('node:path')

const uploadRoot = path.resolve(__dirname, '../../uploads/images')

function uploadImage(request, response) {
    if (!request.file) return response.status(400).json({ message: 'Choose an image to upload' })
    const societyId = request.user.societyId.toString()
    return response.status(201).json({
        url: `/uploads/images/${societyId}/${request.file.filename}`,
    })
}

function getImage(request, response) {
    const societyId = request.user.societyId?.toString()
    const { filename } = request.params
    if (!societyId || societyId !== request.params.societyId || !/^[a-f0-9-]+\.(jpg|png|webp|gif)$/.test(filename)) {
        return response.status(404).json({ message: 'Image not found' })
    }

    const imagePath = path.join(uploadRoot, societyId, filename)
    if (!fs.existsSync(imagePath)) return response.status(404).json({ message: 'Image not found' })

    response.set('Cache-Control', 'private, max-age=3600')
    return response.sendFile(imagePath)
}

module.exports = { uploadImage, getImage }
