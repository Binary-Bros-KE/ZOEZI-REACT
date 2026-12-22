import { useEffect, useState } from "react"
import { FaWhatsapp } from "react-icons/fa"
import toast from "react-hot-toast"

// Manual WhatsApp notification for an applicant or student. Opens WhatsApp (app or web) on the admin's device
// with the number and message filled in; the admin presses Send there, from the school's own WhatsApp.
// Used until bulk/marketing email is in place, since emails to students often land in spam.

const SCHOOL_PHONE = "+254 746 139 413"

const money = (n) => `KES ${(Number(n) || 0).toLocaleString()}`
const formatDate = (d) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "")

// Kenyan numbers are stored every which way (07..., 7..., +254..., 254...); wa.me needs digits in international form.
export const toWhatsAppNumber = (raw) => {
  const digits = String(raw || "").replace(/\D/g, "")
  if (/^0[17]\d{8}$/.test(digits)) return `254${digits.slice(1)}`
  if (/^[17]\d{8}$/.test(digits)) return `254${digits}`
  return digits
}
const isValidNumber = (digits) => /^\d{10,15}$/.test(digits)

const MESSAGE_TYPES = {
  acknowledgement: {
    label: "Application acknowledgement",
    build: (p) =>
      `Thank you for applying to Nairobi Zoezi School${p.course ? ` for the ${p.course} course` : ""}. We have received your application${p.applicationNumber ? ` (ref ${p.applicationNumber})` : ""} and it is now being processed.

To secure your place, please pay the required admission deposit. Once your payment is confirmed, we will complete your admission and send you your admission number and student portal login details.`,
  },
  depositReminder: {
    label: "Deposit / payment reminder",
    build: (p) =>
      `This is a friendly reminder that your admission deposit${p.course ? ` for ${p.course}` : ""} is still pending. Please make the payment to secure your place${p.applicationNumber ? `, quoting your reference ${p.applicationNumber}` : ""}.

We also sent you an email about this; if you can't find it, please check your Spam folder.`,
  },
  admission: {
    label: "Admission confirmed",
    build: (p) =>
      `Congratulations! Your admission to Nairobi Zoezi School${p.course ? ` for ${p.course}` : ""} is confirmed.${p.admissionNumber ? `

Admission number: ${p.admissionNumber}` : ""}${p.startDate ? `
Start date: ${formatDate(p.startDate)}` : ""}

You can log in to the student portal at ${window.location.origin}/login using your phone number as your initial password. Please change it after your first login.`,
  },
  feeUpdate: {
    label: "Fee statement / balance",
    build: (p) => {
      const fee = Number(p.courseFee) || 0
      const paid = Number(p.upfrontFee) || 0
      const balance = Math.max(fee - paid, 0)
      return `Here is your fee update${p.course ? ` for ${p.course}` : ""}${p.admissionNumber ? ` (adm. ${p.admissionNumber})` : ""}:

Course fee: ${money(fee)}
Paid so far: ${money(paid)}
Balance: ${money(balance)}

${balance > 0 ? "Please clear the balance at your earliest convenience." : "Your fees are fully paid. Thank you!"}`
    },
  },
  custom: { label: "Custom message", build: () => "" },
}

const compose = (type, person) => {
  const body = MESSAGE_TYPES[type].build(person)
  return `Hello ${person.firstName || ""},

${body}

Nairobi Zoezi School
${SCHOOL_PHONE}`
}

export default function WhatsAppNotifyModal({ person, defaultType = "custom", onClose }) {
  const [type, setType] = useState(defaultType)
  const [phone, setPhone] = useState("")
  const [message, setMessage] = useState("")

  useEffect(() => {
    if (!person) return
    setType(defaultType)
    setPhone(person.phone || "")
    setMessage(compose(defaultType, person))
  }, [person, defaultType])

  if (!person) return null

  const number = toWhatsAppNumber(phone)

  const changeType = (next) => {
    setType(next)
    setMessage(compose(next, person))
  }

  const send = () => {
    if (!isValidNumber(number)) {
      toast.error("Enter a valid phone number, e.g. 0712345678 or +254712345678")
      return
    }
    if (!message.trim()) {
      toast.error("Please write a message")
      return
    }
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(message.trim())}`, "_blank", "noopener,noreferrer")
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b-2" style={{ borderColor: "#25D366", backgroundColor: "#f5f5f3" }}>
          <h2 className="text-xl font-bold flex items-center gap-2" style={{ color: "#2b2520" }}>
            <FaWhatsapp style={{ color: "#25D366" }} /> Send WhatsApp Message
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            {person.firstName} {person.lastName}
            {person.admissionNumber ? ` · ${person.admissionNumber}` : person.applicationNumber ? ` · ${person.applicationNumber}` : ""}
          </p>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1" style={{ color: "#2b2520" }}>
              Phone number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-4 py-2 border-2 rounded-lg focus:outline-none"
              style={{ borderColor: "#d4a644" }}
            />
            <p className={`text-xs mt-1 ${isValidNumber(number) ? "text-gray-500" : "text-red-600"}`}>
              {isValidNumber(number) ? `Will open WhatsApp chat with +${number}` : "Enter a valid number, e.g. 0712345678"}
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1" style={{ color: "#2b2520" }}>
              Message type
            </label>
            <select
              value={type}
              onChange={(e) => changeType(e.target.value)}
              className="w-full px-4 py-2 border-2 rounded-lg focus:outline-none bg-white"
              style={{ borderColor: "#d4a644" }}
            >
              {Object.entries(MESSAGE_TYPES).map(([key, { label }]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1" style={{ color: "#2b2520" }}>
              Message <span className="font-normal text-gray-500">edit freely before sending</span>
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-4 py-3 border-2 rounded-lg focus:outline-none resize-y"
              style={{ borderColor: "#d4a644", minHeight: "240px" }}
            />
          </div>

          <p className="text-xs text-gray-500">
            WhatsApp opens in a new tab or the WhatsApp app with this message ready. Press Send there to deliver it.
          </p>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 rounded-lg font-semibold transition-colors border-2"
              style={{ borderColor: "#2b2520", color: "#2b2520", backgroundColor: "transparent" }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={send}
              className="flex-1 px-4 py-2 rounded-lg font-semibold text-white transition-colors flex items-center justify-center gap-2"
              style={{ backgroundColor: "#25D366" }}
            >
              <FaWhatsapp /> Open in WhatsApp
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
