const fs = require('node:fs/promises')
const path = require('node:path')
const mongoose = require('mongoose')
const dotenv = require('dotenv')

dotenv.config({ path: path.resolve(__dirname, '../.env') })

const User = require('../src/models/User')
const Society = require('../src/models/Society')
const Flat = require('../src/models/Flat')
const Parking = require('../src/models/Parking')
const Complaint = require('../src/models/Complaint')
const CommunityPost = require('../src/models/CommunityPost')
const CommunityComment = require('../src/models/CommunityComment')
const Visitor = require('../src/models/Visitor')
const MaintenanceBill = require('../src/models/MaintenanceBill')
const Payment = require('../src/models/Payment')
const FinanceTransaction = require('../src/models/FinanceTransaction')
const Notification = require('../src/models/Notification')

function optionValue(name) {
  const index = process.argv.indexOf(name)
  return index === -1 ? '' : process.argv[index + 1] || ''
}

function showUsage() {
  console.log('Dry run:')
  console.log('  node scripts/reset-society-residents.js --admin-email ADMIN_EMAIL')
  console.log('Apply reset:')
  console.log('  node scripts/reset-society-residents.js --admin-email ADMIN_EMAIL --execute --confirm-society "SOCIETY NAME"')
}

function summarize(label, count) {
  console.log(`  ${label}: ${count}`)
}

function getIds(documents) {
  return documents.map((document) => document._id)
}

async function removeComplaintImages(complaints, societyId) {
  const uploadRoot = path.resolve(__dirname, '../uploads/images')
  const societyRoot = path.resolve(uploadRoot, String(societyId))
  let removed = 0

  for (const complaint of complaints) {
    if (typeof complaint.imageUrl !== 'string') continue
    const match = complaint.imageUrl.match(/^\/uploads\/images\/([a-f\d-]+)\/([a-f\d-]+\.(?:jpg|png|webp|gif))$/i)
    if (!match || match[1] !== String(societyId)) continue

    const imagePath = path.resolve(societyRoot, match[2])
    if (!imagePath.startsWith(`${societyRoot}${path.sep}`)) continue

    try {
      await fs.unlink(imagePath)
      removed += 1
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
  }

  return removed
}

async function main() {
  const adminEmail = optionValue('--admin-email').trim().toLowerCase()
  const execute = process.argv.includes('--execute')
  const confirmedSocietyName = optionValue('--confirm-society').trim()

  if (!process.env.MONGODB_URI || !adminEmail || adminEmail.startsWith('--')) {
    showUsage()
    throw new Error('MONGODB_URI and a valid --admin-email are required.')
  }

  await mongoose.connect(process.env.MONGODB_URI)
  console.log(`Connected to database: ${mongoose.connection.name}`)

  const admin = await User.findOne({ email: adminEmail, role: 'ADMIN' }).select('_id email societyId')
  if (!admin?.societyId) throw new Error('No admin account with a society assignment matched that email.')

  const society = await Society.findById(admin.societyId).select('name')
  if (!society) throw new Error('The admin account points to a society that no longer exists.')

  const societyId = admin.societyId
  const residentFilter = { societyId, role: { $in: ['OWNER', 'TENANT'] } }
  const residents = await User.find(residentFilter).select('_id role')
  const residentIds = getIds(residents)
  const residentIdFilter = { $in: residentIds }

  const [complaints, residentPosts, bills, payments, visitors, ownerFlats, tenantFlats, flatCount, parkingCount] = await Promise.all([
    Complaint.find({ societyId }).select('_id imageUrl'),
    residentIds.length ? CommunityPost.find({ societyId, authorId: residentIdFilter }).select('_id') : [],
    MaintenanceBill.find({ societyId }).select('_id'),
    Payment.find({ societyId }).select('_id'),
    Visitor.find({ societyId }).select('_id'),
    residentIds.length ? Flat.countDocuments({ societyId, ownerId: residentIdFilter }) : 0,
    residentIds.length ? Flat.countDocuments({ societyId, tenantId: residentIdFilter }) : 0,
    Flat.countDocuments({ societyId }),
    Parking.countDocuments({ societyId }),
  ])

  const residentPostIds = getIds(residentPosts)
  const comments = residentIds.length || residentPostIds.length
    ? await CommunityComment.find({
        $or: [
          ...(residentIds.length ? [{ authorId: residentIdFilter }] : []),
          ...(residentPostIds.length ? [{ postId: { $in: residentPostIds } }] : []),
        ],
      }).select('_id')
    : []
  const commentIds = getIds(comments)
  const entityIds = [
    ...getIds(complaints),
    ...residentPostIds,
    ...commentIds,
    ...getIds(bills),
    ...getIds(payments),
    ...getIds(visitors),
  ]
  const notificationConditions = [
    ...(residentIds.length ? [{ recipientId: residentIdFilter }] : []),
    ...(entityIds.length ? [{ entityId: { $in: entityIds } }] : []),
  ]
  const notificationFilter = notificationConditions.length
    ? { societyId, $or: notificationConditions }
    : null
  const notificationCount = notificationFilter
    ? await Notification.countDocuments(notificationFilter)
    : 0
  const financeCount = await FinanceTransaction.countDocuments({ societyId })

  console.log(`\nReset target: ${society.name}`)
  console.log(`Admin kept: ${admin.email}`)
  console.log('Planned cleanup:')
  summarize('Owner/tenant accounts', residents.length)
  summarize('Flat owner assignments to clear', ownerFlats)
  summarize('Flat tenant assignments to clear', tenantFlats)
  summarize('Flat records to delete', flatCount)
  summarize('Parking records to delete', parkingCount)
  summarize('Complaints', complaints.length)
  summarize('Resident-authored community posts', residentPosts.length)
  summarize('Community comments to remove', comments.length)
  summarize('Visitor history', visitors.length)
  summarize('Maintenance bills', bills.length)
  summarize('Payments', payments.length)
  summarize('All finance transactions, including opening balance', financeCount)
  summarize('Resident or related notifications', notificationCount)
  console.log('Preserved: admins, society details, wings, watchmen, announcements, and watchman attendance. Society totalFlats will be reset to 0.')

  if (!execute) {
    console.log('\nDry run only. Nothing was deleted.')
    console.log('Review the counts. To apply, rerun with --execute and --confirm-society followed by the exact society name above.')
    return
  }

  if (confirmedSocietyName !== society.name) {
    throw new Error('Confirmation name did not match. Nothing was deleted.')
  }

  const session = await mongoose.startSession()
  let deletedStats = {}
  try {
    await session.withTransaction(async () => {
      const stats = {}
      if (residentIds.length) {
        await Flat.updateMany({ societyId, ownerId: residentIdFilter }, { $unset: { ownerId: 1 } }, { session })
        await Flat.updateMany({ societyId, tenantId: residentIdFilter }, { $unset: { tenantId: 1 } }, { session })
      }

      if (residentIds.length || residentPostIds.length) {
        const result = await CommunityComment.deleteMany({
          $or: [
            ...(residentIds.length ? [{ authorId: residentIdFilter }] : []),
            ...(residentPostIds.length ? [{ postId: { $in: residentPostIds } }] : []),
          ],
        }, { session })
        stats.comments = result.deletedCount
      }
      if (residentIds.length) {
        const result = await CommunityPost.deleteMany({ societyId, authorId: residentIdFilter }, { session })
        stats.posts = result.deletedCount
      }

      stats.complaints = (await Complaint.deleteMany({ societyId }, { session })).deletedCount
      stats.visitors = (await Visitor.deleteMany({ societyId }, { session })).deletedCount
      stats.payments = (await Payment.deleteMany({ societyId }, { session })).deletedCount
      stats.bills = (await MaintenanceBill.deleteMany({ societyId }, { session })).deletedCount
      stats.finance = (await FinanceTransaction.deleteMany({ societyId }, { session })).deletedCount
      stats.parking = (await Parking.deleteMany({ societyId }, { session })).deletedCount
      stats.flats = (await Flat.deleteMany({ societyId }, { session })).deletedCount
      await Society.updateOne({ _id: societyId }, { $set: { totalFlats: 0 } }, { session })
      stats.notifications = notificationFilter
        ? (await Notification.deleteMany(notificationFilter, { session })).deletedCount
        : 0
      stats.residents = (await User.deleteMany(residentFilter, { session })).deletedCount
      deletedStats = stats
    })
  } finally {
    await session.endSession()
  }

  summarize('Deleted community comments', deletedStats.comments || 0)
  summarize('Deleted resident-authored posts', deletedStats.posts || 0)
  summarize('Deleted complaints', deletedStats.complaints || 0)
  summarize('Deleted visitor records', deletedStats.visitors || 0)
  summarize('Deleted payments', deletedStats.payments || 0)
  summarize('Deleted maintenance bills', deletedStats.bills || 0)
  summarize('Deleted parking records', deletedStats.parking || 0)
  summarize('Deleted flat records', deletedStats.flats || 0)
  summarize('Deleted all finance transactions', deletedStats.finance || 0)
  summarize('Deleted notifications', deletedStats.notifications || 0)
  summarize('Deleted owner/tenant accounts', deletedStats.residents || 0)

  const removedComplaintImages = await removeComplaintImages(complaints, societyId)
  summarize('Removed complaint image files found on this machine', removedComplaintImages)
  console.log('\nReset complete. Admin accounts and society setup were preserved.')
}

main()
  .catch((error) => {
    console.error(`\nReset stopped: ${error.message}`)
    process.exitCode = 1
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => undefined)
  })
