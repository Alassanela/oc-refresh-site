import type { Context } from '@netlify/functions'

// Fires automatically whenever Netlify Forms records a verified submission.
// The filename `submission-created` is what wires it to the form event — do not rename.
//
// This sends a notification email entirely from code (no dashboard setup) using
// Resend's HTTP API. Configure these environment variables on the site:
//   RESEND_API_KEY   (required, secret) — your Resend API key
//   QUOTE_NOTIFY_TO  (optional)         — recipient address, defaults to bigal@ocrefresh.com
//   QUOTE_NOTIFY_FROM(optional)         — verified sender, defaults to onboarding@resend.dev
//
// Handles both the Free Quote form (quote-request) and the Contact form (contact).
// Any other/unknown form names are ignored.

interface FormPayload {
  form_name: string
  data: Record<string, string>
  created_at: string
}

const CONTACT_SUBJECT_LABELS: Record<string, string> = {
  quote: 'Request a Quote',
  'pm-partnership': 'Property Manager Partnership',
  'senior-living': 'Senior Living Program',
  commercial: 'Commercial Account',
  general: 'General Question',
  other: 'Other',
}

interface FormConfig {
  label: string // human-readable name of the form, used in the email subject/heading
  fields: Record<string, string> // field name -> display label, in display order
  getName: (data: Record<string, string>) => string
  getSubjectDetail?: (data: Record<string, string>) => string | undefined
}

const FORM_CONFIGS: Record<string, FormConfig> = {
  'quote-request': {
    label: 'quote request',
    fields: {
      first_name: 'First name',
      last_name: 'Last name',
      phone: 'Phone',
      email: 'Email',
      address: 'Property address / city',
      service: 'Service needed',
      customer_type: 'Customer type',
      details: 'Details',
      timeline: 'Timeline',
    },
    getName: (data) => [data.first_name, data.last_name].filter(Boolean).join(' ') || 'Unknown',
  },
  contact: {
    label: 'contact message',
    fields: {
      name: 'Name',
      phone: 'Phone',
      email: 'Email',
      subject: 'Subject',
      message: 'Message',
    },
    getName: (data) => data.name || 'Unknown',
    getSubjectDetail: (data) => (data.subject ? CONTACT_SUBJECT_LABELS[data.subject] || data.subject : undefined),
  },
}

export default async (req: Request, _context: Context) => {
  const { payload } = (await req.json()) as { payload: FormPayload }

  const config = FORM_CONFIGS[payload?.form_name]

  // Only notify for known forms; ignore everything else (e.g. spam or future forms
  // that haven't been wired up here yet).
  if (!config) {
    return new Response('Ignored: unrecognized form')
  }

  const data = payload.data ?? {}
  const apiKey = process.env.RESEND_API_KEY
  const to = process.env.QUOTE_NOTIFY_TO || 'bigal@ocrefresh.com'
  const from = process.env.QUOTE_NOTIFY_FROM || 'OC Refresh Quotes <onboarding@resend.dev>'

  if (!apiKey) {
    // Surface a clear, actionable message in the function logs instead of failing silently.
    console.error(
      'RESEND_API_KEY is not set — cannot send notification email. ' +
        'Add it under Site configuration > Environment variables.',
    )
    return new Response('Notification skipped: RESEND_API_KEY not configured', { status: 200 })
  }

  const name = config.getName(data)

  // Build a readable summary of every submitted field.
  const rows = Object.entries(config.fields)
    .filter(([key]) => data[key])
    .map(([key, label]) => {
      const value = key === 'subject' && payload.form_name === 'contact'
        ? CONTACT_SUBJECT_LABELS[data[key]] || data[key]
        : data[key]
      return `<tr><td style="padding:4px 12px 4px 0;color:#64748b;vertical-align:top">${label}</td><td style="padding:4px 0;color:#0f172a">${escapeHtml(value)}</td></tr>`
    })
    .join('')

  const textLines = Object.entries(config.fields)
    .filter(([key]) => data[key])
    .map(([key, label]) => {
      const value = key === 'subject' && payload.form_name === 'contact'
        ? CONTACT_SUBJECT_LABELS[data[key]] || data[key]
        : data[key]
      return `${label}: ${value}`
    })
    .join('\n')

  const heading = payload.form_name === 'contact' ? 'New contact form message' : 'New quote request'

  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px">
      <h2 style="color:#0C1F3F;margin:0 0 4px">${heading}</h2>
      <p style="color:#64748b;margin:0 0 16px">Submitted ${new Date(payload.created_at).toLocaleString('en-US', { timeZone: 'America/Los_Angeles' })} PT</p>
      <table style="border-collapse:collapse;font-size:14px">${rows}</table>
      <p style="color:#94a3b8;font-size:12px;margin-top:20px">Sent automatically by the OC Refresh website.</p>
    </div>`

  const subjectName = name !== 'Unknown' ? ` from ${name}` : ''
  const subjectDetail = config.getSubjectDetail?.(data)
  const subjectSuffix = subjectDetail ? ` — ${subjectDetail}` : ''

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: data.email || undefined,
      subject: `New ${config.label}${subjectName}${subjectSuffix}`,
      html,
      text: `${heading}\n\n${textLines}`,
    }),
  })

  if (!res.ok) {
    const detail = await res.text()
    console.error(`Failed to send notification email (HTTP ${res.status}): ${detail}`)
    return new Response('Failed to send notification', { status: 500 })
  }

  console.log(`Notification email sent to ${to} for ${payload.form_name} form`)
  return new Response('Notification sent')
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
