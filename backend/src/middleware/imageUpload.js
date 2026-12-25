const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const multer = require('multer')

const extensionsByMimeType = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif',
}

const storage = multer.diskStorage({
    destination(request, file, callback) {
        const societyId = request.user?.societyId?.toString()
        if (!societyId) return callback(Object.assign(new Error('Your account is not assigned to a society'), { status: 403 }))

        const destination = path.resolve(__dirname, '../../uploads/images', societyId)
        fs.mkdir(destination, { recursive: true }, (error) => callback(error, destination))
    },
    filename(request, file, callback) {
        callback(null, `${crypto.randomUUID()}${extensionsByMimeType[file.mimetype]}`)
    },
})

module.exports = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter(request, file, callback) {
        if (!extensionsByMimeType[file.mimetype]) {
            return callback(Object.assign(new Error('Upload a JPEG, PNG, WebP, or GIF image.'), { status: 400 }))
        }
        callback(null, true)
    },
})
