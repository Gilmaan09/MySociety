const { createBill, findResidentBill, listAdminBills, listResidentBills } = require('../services/billService')
const { getAdminSocietyId, isValidId } = require('../utils/structureControllerUtils')
const Society = require('../models/Society')
const Payment = require('../models/Payment')
const User = require('../models/User')
const MaintenanceBill = require('../models/MaintenanceBill')
const { recordMaintenancePayment } = require('../services/financeService')
const { notifyUsers, notifySocietyAdmins } = require('../services/notificationService')

async function createMaintenanceBill(request, response, next) {
  try {
    const societyId = getAdminSocietyId(request, response)
    if (!societyId) return undefined

    const { flatId, billingPeriod, maintenanceAmount, fineAmount, dueDate, notes } = request.body
    if (!flatId || !billingPeriod || maintenanceAmount === undefined || !dueDate) {
      return response.status(400).json({ message: 'flatId, billingPeriod, maintenanceAmount, and dueDate are required' })
    }
    if (!isValidId(flatId)) return response.status(400).json({ message: 'A valid flatId is required' })

    const result = await createBill({ societyId, createdBy: request.user._id, data: { flatId, billingPeriod, maintenanceAmount, fineAmount, dueDate, notes } })
    if (result.error) return response.status(400).json({ message: result.error })
    return response.status(201).json({ bill: result.bill })
  } catch (error) {
    return next(error)
  }
}

async function getAdminBills(request, response, next) {
  try {
    const societyId = getAdminSocietyId(request, response)
    if (!societyId) return undefined
    const bills = await listAdminBills(societyId, request.query)
    return response.json({ bills })
  } catch (error) {
    return next(error)
  }
}

async function getResidentBills(request, response, next) {
  try {
    const bills = await listResidentBills(request.user)
    return response.json({ bills })
  } catch (error) {
    return next(error)
  }
}

async function getResidentBill(request, response, next) {
  try {
    if (!isValidId(request.params.id)) return response.status(404).json({ message: 'Bill not found' })
    const bill = await findResidentBill(request.user, request.params.id)
    if (!bill) return response.status(404).json({ message: 'Bill not found' })
    const [society, payment] = await Promise.all([
      Society.findById(request.user.societyId).select('name address contactEmail contactPhone paymentUpiId paymentQrUrl'),
      Payment.findOne({ billId: bill._id, residentId: request.user._id, status: 'SUCCESS' }),
    ])
    const pendingPayment = payment ? null : await Payment.findOne({ billId: bill._id, residentId: request.user._id, paymentMethod: 'UPI', status: 'PENDING' }).select('upiReference status paymentMethod createdAt')
    return response.json({ bill, society, resident: request.user, payment, pendingPayment })
  } catch (error) {
    return next(error)
  }
}

async function submitResidentUpiReference(request, response, next) {
  try {
    if (!isValidId(request.params.id)) return response.status(404).json({ message: 'Bill not found' })
    const bill = await require('../services/billService').findResidentBill(request.user, request.params.id)
    if (!bill) return response.status(404).json({ message: 'Bill not found' })
    if (bill.status === 'PAID') return response.status(409).json({ message: 'This bill is already paid' })
    const upiReference = String(request.body.upiReference || '').trim()
    if (!/^[a-z\d-]{6,64}$/i.test(upiReference)) {
      return response.status(400).json({ message: 'Enter a valid UPI transaction reference (6–64 letters or numbers)' })
    }
    const payment = await Payment.findOneAndUpdate(
      { billId: bill._id, residentId: request.user._id, status: { $ne: 'SUCCESS' } },
      {
        $set: {
          societyId: request.user.societyId,
          residentId: request.user._id,
          amount: bill.totalAmount,
          paymentMethod: 'UPI',
          status: 'PENDING',
          transactionId: `UPI_${bill._id}`,
          upiReference,
        },
        $unset: { paidAt: 1 },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    )
    return response.json({ message: 'UPI payment reference submitted for society verification', pendingPayment: payment })
  } catch (error) {
    return next(error)
  }
}

async function confirmResidentUpiPayment(request, response, next) {
  try {
    const societyId = getAdminSocietyId(request, response)
    if (!societyId) return undefined
    if (!isValidId(request.params.id)) return response.status(404).json({ message: 'Bill not found' })
    const bill = await MaintenanceBill.findOne({ _id: request.params.id, societyId }).populate({ path: 'flatId', populate: { path: 'wingId' } })
    if (!bill) return response.status(404).json({ message: 'Bill not found' })
    const payment = await Payment.findOne({ billId: bill._id, societyId, paymentMethod: 'UPI', status: 'PENDING' })
    if (!payment || !payment.upiReference) return response.status(404).json({ message: 'No UPI payment is awaiting verification for this bill' })
    if (bill.status === 'PAID') return response.status(409).json({ message: 'This bill is already paid' })

    payment.status = 'SUCCESS'
    payment.paidAt = new Date()
    await payment.save()
    const resident = await User.findById(payment.residentId)
    try {
      await recordMaintenancePayment({ payment, bill, resident: resident || request.user })
    } catch (error) {
      payment.status = 'PENDING'
      payment.paidAt = undefined
      await payment.save()
      throw error
    }
    bill.status = 'PAID'
    await bill.save()
    if (resident) {
      await notifyUsers([resident._id], {
        societyId, type: 'PAYMENT_CONFIRMED', title: 'Maintenance payment confirmed',
        message: `Your ${bill.billingPeriod} UPI payment of ₹${payment.amount.toLocaleString('en-IN')} was verified by society management.`,
        href: `/resident/maintenance/${bill._id}`, entityType: 'PAYMENT', entityId: payment._id,
        eventKey: `payment-resident:${payment._id}`,
      })
    }
    await notifySocietyAdmins(societyId, {
      societyId, type: 'PAYMENT_ACTIVITY', title: 'UPI maintenance payment verified',
      message: `₹${payment.amount.toLocaleString('en-IN')} received for ${bill.billingPeriod}.`,
      href: '/admin/finance?type=INCOME', entityType: 'PAYMENT', entityId: payment._id,
      eventKey: `payment-admin:${payment._id}`,
    })
    return response.json({ message: 'UPI payment verified', bill, payment })
  } catch (error) {
    return next(error)
  }
}

module.exports = { createMaintenanceBill, getAdminBills, getResidentBills, getResidentBill, submitResidentUpiReference, confirmResidentUpiPayment }
