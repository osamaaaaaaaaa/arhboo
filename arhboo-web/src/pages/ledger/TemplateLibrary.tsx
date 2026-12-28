import React, { useMemo, useState } from 'react'
import { BUILTIN_TEMPLATES, type CustomTemplate, type InvitationTemplate } from '../../templates'
import { ImageUploader } from '../../components/ui/ImageUploader'

interface Props {
  userId: string
  currentTemplateId: string
  currentMessage: string
  inviteLink: string | null
  example: ExampleMessage
  custom: CustomTemplate | null
  onPick: (tpl: InvitationTemplate) => void
  onSaveCustom: (tpl: CustomTemplate) => void
  onMessage: (text: string) => void
}

export interface ExampleMessage {
  guest: string
  event: string
  date: string
  link: string
}

const FONT_CHOICES = [
  { value: "'Aref Ruqaa', 'Amiri', serif", label: 'رقعة (خط الزري)' },
  { value: "'Amiri', serif", label: 'نسخ (أميري)' },
  { value: "'IBM Plex Sans Arabic', sans-serif", label: 'عربي حديث (بدون زخرفة)' },
]

const Mini: React.FC<{ tpl: InvitationTemplate; active: boolean; onPick: () => void; link: string | null; ex: ExampleMessage }> = ({
  tpl,
  active,
  onPick,
  link,
  ex,
}) => (
  <div className={`tpl-card${active ? ' on' : ''}`} style={tpl.vars as React.CSSProperties}>
    <div
      className="tpl-face"
      data-tpl={tpl.layout}
      style={
        tpl.family === 'image' && tpl.vars['--tpl-bg']
          ? {
              backgroundImage: `${tpl.vars['--tpl-scrim'] ? '' : ''}${tpl.vars['--tpl-bg']}`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }
          : undefined
      }
    >
      <span className="tpl-brand">أرحبوا</span>
      <span className="tpl-name" style={{ fontFamily: tpl.fonts.display }}>مريم &amp; فيصل</span>
      <span className="tpl-kick" style={{ fontFamily: tpl.fonts.body }}>{tpl.copy.kicker}</span>
    </div>
    <div className="tpl-body">
      <h3>{tpl.name}</h3>
      <p>{tpl.blurb}</p>
      <p className="tpl-msg"><MessageText text={previewMessage(tpl, ex)} link={ex.link} /></p>
      <div className="tpl-actions">
        <button type="button" className="ldg-primary" onClick={onPick}>
          {active ? 'مختار' : 'اختر'}
        </button>
        {link && (
          <a href={`${link}${link.includes('?') ? '&' : '?'}tpl=${tpl.id}`} target="_blank" rel="noreferrer">
            شوفها على الدعوة
          </a>
        )}
      </div>
    </div>
  </div>
)

export const TemplateLibrary: React.FC<Props> = ({
  userId,
  currentTemplateId,
  currentMessage,
  inviteLink,
  example,
  custom,
  onPick,
  onSaveCustom,
  onMessage,
}) => {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(custom?.name || 'تصميمي')
  const [background, setBackground] = useState(custom?.background || '')
  const [font, setFont] = useState(custom?.fonts.display || FONT_CHOICES[0].value)
  const [accent, setAccent] = useState(custom?.accent || '#C9A25B')
  const [ink, setInk] = useState(custom?.ink || '#0B0B0A')
  const [paper, setPaper] = useState(custom?.paper || '#FAF4EC')
  const [wording, setWording] = useState(custom?.copy.inviteMessage || '')
  const [msgOpen, setMsgOpen] = useState(false)
  const msgTemplate = currentMessage.trim() || '{name}، يسعدنا حضورك {event} — {date}. دعوتك: {link}'
  const msgExample = previewMessage({ copy: { inviteMessage: msgTemplate } }, example)

  const draft: CustomTemplate = useMemo(
    () => ({
      id: 'custom',
      kind: 'custom',
      layout: 'custom',
      name: name.trim() || 'تصميمي',
      blurb: 'تصميمك: خلفيتك ولونك وخطك وصياغتك.',
      background: background.trim() || undefined,
      accent,
      ink,
      paper,
      fonts: { display: font, body: "'IBM Plex Sans Arabic', sans-serif" },
      vars: {
        '--cloth': ink,
        '--ivory': paper,
        '--gold': accent,
        '--gold-l': accent,
        '--muted': 'rgba(255,255,255,.62)',
        '--dim': 'rgba(255,255,255,.45)',
      },
      copy: {
        kicker: 'دعوة خاصة',
        openHint: 'افتح الدعوة',
        openSub: 'من عندنا لك',
        welcome: 'دعوة',
        inviteMessage:
          wording.trim() ||
          '{name}، يسعدنا حضورك {event} — {date}. دعوتك: {link}',
        rsvpYes: 'سأحضر',
        rsvpNo: 'أعتذر',
        passLabel: 'بطاقة الدخول',
        footer: 'أرحبوا',
      },
    }),
    [name, background, accent, ink, paper, font, wording]
  )

  return (
    <section className="tpl-lib">
      <header className="tpl-head">
        <div>
          <div className="ldg-eyebrow">القالب</div>
          <h2 className="ldg-h2">مكتبة القوالب</h2>
        </div>
        <p className="ldg-note">كل قالب اتجاه كامل: تخطيط وخط وصياغة. مش لون متغير.</p>
      </header>

      {(['type', 'image'] as const).map((fam) => (
        <div className="tpl-family" key={fam}>
          <h3 className="tpl-family-h">
            {fam === 'type' ? 'تصميمات خطية' : 'تصميمات بصور كاملة'}
            <em>{fam === 'type' ? 'الخط والشكل هو البطل' : 'خلفية فنية كاملة والنص فوقها'}</em>
          </h3>
          <div className="tpl-grid">
            {BUILTIN_TEMPLATES.filter((t) => (t.family || 'type') === fam).map((t) => (
              <Mini
                key={t.id}
                tpl={t}
                active={currentTemplateId === t.id}
                onPick={() => onPick(t)}
                link={inviteLink}
                ex={example}
              />
            ))}
          </div>
        </div>
      ))}

      <div className="tpl-custom">
        <div className="tpl-custom-head">
          <h3>تصميم خاص</h3>
          <button type="button" className="ldg-quiet" onClick={() => setOpen((v) => !v)}>
            {open ? 'إغلاق' : 'افتح المصمم'}
          </button>
        </div>

        {open && (
          <div className="tpl-custom-body">
            <label className="studio-label">اسم التصميم</label>
            <input className="studio-input" value={name} onChange={(e) => setName(e.target.value)} />

            <label className="studio-label">صورة الخلفية</label>
            <ImageUploader
              userId={userId}
              value={background || undefined}
              onChange={(url) => setBackground(url || '')}
            />
            <input
              className="studio-input"
              dir="ltr"
              placeholder="أو الصق رابط الصورة"
              value={background}
              onChange={(e) => setBackground(e.target.value)}
            />

            <label className="studio-label">الخط</label>
            <select className="studio-input" value={font} onChange={(e) => setFont(e.target.value)}>
              {FONT_CHOICES.map((f) => (
                <option key={f.value} value={f.value}>{f.label}</option>
              ))}
            </select>

            <div className="tpl-colors">
              <label>
                <span className="studio-label">لون التمييز</span>
                <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} />
              </label>
              <label>
                <span className="studio-label">الخلفية</span>
                <input type="color" value={ink} onChange={(e) => setInk(e.target.value)} />
              </label>
              <label>
                <span className="studio-label">لون النص</span>
                <input type="color" value={paper} onChange={(e) => setPaper(e.target.value)} />
              </label>
            </div>

            <label className="studio-label">صياغة رسالة الدعوة (تتغير لكل مناسبة)</label>
            <textarea
              className="studio-input tpl-wording"
              rows={3}
              value={wording}
              onChange={(e) => setWording(e.target.value)}
              placeholder={draft.copy.inviteMessage}
            />

            <div className="tpl-custom-preview">
              <Mini tpl={draft} active={currentTemplateId === 'custom'} onPick={() => onPick(draft)} link={inviteLink} ex={example} />
            </div>

            <button type="button" className="ldg-primary" onClick={() => onSaveCustom(draft)}>
              احفظ التصميم واستخدمه
            </button>
          </div>
        )}
      </div>

      <div className="tpl-message">
        <div className="tpl-custom-head">
          <label className="studio-label">رسالة الدعوة اللي بتتبعت</label>
          <button type="button" className="ldg-quiet" onClick={() => setMsgOpen((v) => !v)}>
            {msgOpen ? 'إغلاق' : 'عدّل الصياغة'}
          </button>
        </div>
        <p className="tpl-msg-bubble"><MessageText text={msgExample} link={example.link} /></p>
        <p className="ldg-note">دي الرسالة اللي بتوصل للضيف، باسمه واسم المناسبة والتاريخ والرابط.</p>
        {msgOpen && (
          <>
            <textarea
              className="studio-input tpl-wording"
              rows={3}
              value={currentMessage}
              onChange={(e) => onMessage(e.target.value)}
              placeholder="اكتب صياغتك للمناسبة…"
            />
            <p className="ldg-note">{"{name} · {event} · {date} · {link} بتتبدل تلقائيًا."}</p>
          </>
        )}
      </div>
    </section>
  )
}

const SAMPLE: ExampleMessage = {
  guest: 'كريم الشاذلي',
  event: 'حفل زفاف مريم وفيصل',
  date: 'الأربعاء ٢٧ يناير',
  link: 'arhboo.web.app/i/…',
}

export const DEFAULT_EXAMPLE = SAMPLE

const MessageText: React.FC<{ text: string; link: string }> = ({ text, link }) => {
  if (!link || !text.includes(link)) return <>{text}</>
  const parts = text.split(link)
  return (
    <>
      {parts.map((part, i) => (
        <React.Fragment key={i}>
          {part}
          {i < parts.length - 1 && (
            <bdi dir="ltr" className="tpl-link">
              {link}
            </bdi>
          )}
        </React.Fragment>
      ))}
    </>
  )
}

function previewMessage(tpl: { copy: { inviteMessage: string } }, ex: ExampleMessage = SAMPLE) {  return tpl.copy.inviteMessage
    .replace(/\{name\}/g, ex.guest)
    .replace(/\{event\}/g, ex.event)
    .replace(/\{date\}/g, ex.date)
    .replace(/\{link\}/g, ex.link)
}


