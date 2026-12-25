const express = require('express')
const { authMiddleware, authorizeRoles } = require('../middleware/authMiddleware')
const upload = require('../middleware/imageUpload')
const controller = require('../controllers/uploadController')

const router = express.Router()

function receiveImage(request, response, next) {
    upload.single('image')(request, response, (error) => {
        if (error) {
            if (error.code?.startsWith('LIMIT_')) error.status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400
            return next(error)
        }
        next()
    })
}

router.post('/images', authMiddleware, authorizeRoles('ADMIN', 'OWNER', 'TENANT'), receiveImage, controller.uploadImage)
router.get('/images/:societyId/:filename', authMiddleware, controller.getImage)

module.exports = router
