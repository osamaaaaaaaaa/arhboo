/* Templates: each one is a whole art direction with its own copy, not a recolour. */

export type TemplateLayout = 'stitch' | 'arch' | 'ink' | 'night' | 'marble' | 'marquee' | 'paper' | 'image' | 'custom'

export interface TemplateCopy {
  kicker: string
  openHint: string
  openSub: string
  welcome: string
  inviteMessage: string
  rsvpYes: string
  rsvpNo: string
  passLabel: string
  footer: string
  guestLine?: string
}

export interface InvitationTemplate {
  id: string
  name: string
  blurb: string
  kind: 'builtin' | 'custom'
  layout: TemplateLayout
  /** typographic or artwork-led; the library shows the two families apart */
  family?: 'type' | 'image'
  vars: Record<string, string>
  fonts: { display: string; body: string }
  copy: TemplateCopy
}

export interface CustomTemplate extends InvitationTemplate {
  kind: 'custom'
  layout: 'custom'
  background?: string
  accent: string
  ink: string
  paper: string
}

export const BUILTIN_TEMPLATES: InvitationTemplate[] = [
  {
    id: 'zari',
    name: 'الزري',
    blurb: 'قماش منسوج وخيط ذهبي، الاسم بيتخيّط قدام الضيف. الهوية الأصلية.',
    kind: 'builtin',
    layout: 'stitch',
    fonts: { display: "'Aref Ruqaa', 'Amiri', serif", body: "'IBM Plex Sans Arabic', sans-serif" },
    vars: {
      '--cloth': '#0B0B0A',
      '--ivory': '#FAF4EC',
      '--gold': '#D4A553',
      '--gold-l': '#F2CA74',
      '--muted': '#A89F91',
      '--dim': '#7E766B',
    },
    copy: {
      kicker: 'دعوة كريمة موجهة إلى',
      openHint: 'اضغط لفتح الدعوة',
      openSub: 'خيط واحد، غرزة واحدة',
      welcome: 'دعوة تشريف',
      inviteMessage: '{name}، شرفنا حضورك {event} — {date}. دعوتك الخاصة: {link}',
      rsvpYes: 'سأحضر',
      rsvpNo: 'أعتذر',
      passLabel: 'بطاقة الدخول',
      footer: 'منصة أرحبوا للدعوات الذكية',
    },
  },
  {
    id: 'arch',
    name: 'القوس',
    blurb: 'ورق عاجي وقوس محفور، حبر أخضر غامق وخط نسخي كبير. هدوء ومهابة.',
    kind: 'builtin',
    layout: 'arch',
    fonts: { display: "'Amiri', serif", body: "'IBM Plex Sans Arabic', sans-serif" },
    vars: {
      '--cloth': '#F4EDE1',
      '--ivory': '#1E2A22',
      '--gold': '#3F5C46',
      '--gold-l': '#2F4636',
      '--muted': '#6B6355',
      '--dim': '#8A8073',
      '--tpl-rule': 'rgba(30,42,34,.28)',
    },
    copy: {
      kicker: 'باسم الله، يتشرف بدعوتكم',
      openHint: 'افتح الدعوة',
      openSub: 'تفضل بالدخول',
      welcome: 'دعوة',
      inviteMessage: '{name}، يسعدنا أن تكون معنا في {event}، {date}. التفاصيل ودعوتك على الرابط: {link}',
      rsvpYes: 'تشرفنا بالحضور',
      rsvpNo: 'نعتذر مع الشكر',
      passLabel: 'بطاقة الدخول',
      footer: 'أرحبوا · دعوات خاصة',
    },
  },
  {id:`ink`,name:`الحبر`,blurb:`ورقة مخطوطة بهوامش حمراء وختم المضيف، الاسم مكتوب بقلم عريض. كلاسيكي مهيب.`,kind:`builtin`,layout:`ink`,fonts:{display:`'Aref Ruqaa', 'Amiri', serif`,body:`'IBM Plex Sans Arabic', sans-serif`},vars:{"--cloth":`#EFE4CC`,"--ivory":`#1C1712`,"--gold":`#9A3324`,"--gold-l":`#7C2718`,"--muted":`#57493A`,"--dim":`#6E5F4E`,"--tpl-rule":`rgba(28,23,18,.30)`},copy:{kicker:`من دفتر الفرح، تُكتب هذه الدعوة إلى`,openHint:`افتح المخطوطة`,openSub:`بختم المضيف`,welcome:`دعوة مكتوبة`,inviteMessage:`{name}، كتبنا اسمك في دفتر فرحنا: {event} — {date}. دعوتك المختومة: {link}`,rsvpYes:`أتشرف بالحضور`,rsvpNo:`أعتذر مع الشكر`,passLabel:`ختم الدخول`,footer:`أرحبوا · دعوات خاصة`,guestLine:`كُتبت هذه الدعوة باسم`}},
  {id:`night`,name:`الليل`,blurb:`سماء ليل مرصعة وهلال ذهبي فوق قباب المدينة، الاسم داخل نافذة مقوسة. للسهرات.`,kind:`builtin`,layout:`night`,fonts:{display:`'Amiri', serif`,body:`'IBM Plex Sans Arabic', sans-serif`},vars:{"--cloth":`#070D1F`,"--ivory":`#F2ECDC`,"--gold":`#C9A24B`,"--gold-l":`#E8C97A`,"--muted":`#B4BED6`,"--dim":`#8E99B8`,"--tpl-rule":`rgba(201,162,75,.38)`},copy:{kicker:`تحت سماء الليل، نتشرف بدعوتك`,openHint:`افتح الدعوة`,openSub:`تحت الهلال`,welcome:`دعوة سهرة`,guestLine:`ضيف الليلة`,inviteMessage:`{name}، سهرتنا في {event} يوم {date} — نورنا بوجودك: {link}`,rsvpYes:`هكون معاكم`,rsvpNo:`مش هينفع`,passLabel:`بطاقة الدخول`,footer:`أرحبوا · دعوات خاصة`}},
  {id:`marble`,name:`المرمر`,blurb:`لوح مرمر معرّق محفور بإطار نحاسي وعتبة كلاسيكية، الاسم منقوش في الحجر.`,kind:`builtin`,layout:`marble`,fonts:{display:`'Amiri', serif`,body:`'IBM Plex Sans Arabic', sans-serif`},vars:{"--cloth":`#E9E1D2`,"--ivory":`#2B241C`,"--gold":`#9A7B3F`,"--gold-l":`#7C6128`,"--muted":`#5E5548`,"--dim":`#776B5C`,"--tpl-rule":`rgba(154,123,63,.42)`},copy:{kicker:`يتشرفون بدعوتكم`,openHint:`افتحوا الدعوة`,openSub:`تفضلوا بالدخول`,welcome:`دعوة`,inviteMessage:`{name}، يشرفنا حضوركم {event} — {date}. الدعوة: {link}`,rsvpYes:`سنحضر`,rsvpNo:`نعتذر`,passLabel:`بطاقة الدخول`,footer:`أرحبوا · دعوات خاصة`,guestLine:`نُقشت الدعوة باسم`}},
  {
    id: 'marquee',
    name: 'اللوحة',
    blurb: 'ملصق كبير، حروف عريضة وشريط لون واحد. صاخب ومناسب للأفراح الشعبية.',
    kind: 'builtin',
    layout: 'marquee',
    fonts: { display: "'IBM Plex Sans Arabic', sans-serif", body: "'IBM Plex Sans Arabic', sans-serif" },
    vars: {
      '--cloth': '#111111',
      '--ivory': '#FFF8E7',
      '--gold': '#FFC531',
      '--gold-l': '#FFD863',
      '--muted': '#B9B2A2',
      '--dim': '#8E8779',
      '--tpl-rule': 'rgba(255,197,49,.55)',
    },
    copy: {
      kicker: 'فرح كبير',
      openHint: 'افتح',
      openSub: 'يلا بينا',
      welcome: 'فرح',
      inviteMessage: '{name}! {event} يوم {date} — تعال نفرح سوا: {link}',
      rsvpYes: 'جاي',
      rsvpNo: 'مش جاي',
      passLabel: 'بطاقة الدخول',
      footer: 'أرحبوا',
    },
  },
  {
    id: 'paper',
    name: 'الورق',
    blurb: 'ورق بلون الخدّ، زهرة مرسومة على الطرف، وحرفان في ميدالية، ومظروف كحلي. راقي وهادئ.',
    kind: 'builtin',
    layout: 'paper',
    fonts: { display: "'Amiri', serif", body: "'IBM Plex Sans Arabic', sans-serif" },
    vars: {
      '--cloth': '#FBF2ED',
      '--ivory': '#2B2430',
      '--gold': '#B08A4A',
      '--gold-l': '#C79E5C',
      '--muted': '#6F6472',
      '--dim': '#8C8391',
      '--tpl-rule': 'rgba(176,138,74,.45)',
      '--navy': '#1E2A4A',
      '--blush': '#F7DFD9',
    },
    copy: {
      kicker: 'بكل الحب نتشرف بدعوتكم',
      openHint: 'افتح الدعوة',
      openSub: 'بكل ود',
      welcome: 'دعوة',
      inviteMessage: '{name}، يشرفنا أن تكون معنا في {event}، {date}. التفاصيل ودعوتك على الرابط: {link}',
      rsvpYes: 'بكل سرور، حاضر',
      rsvpNo: 'أعتذر مع الشكر',
      passLabel: 'بطاقة الدخول',
      guestLine: 'دعوة خاصة لك',
      footer: 'أرحبوا · دعوات خاصة',
    },
  },
  {
    id: 'floral',
    name: 'الورد',
    family: 'image',
    blurb: 'خلفية ورد داكنة كاملة، الاسم بلون الشامبانيا فوقها. رومانسي ثقيل.',
    kind: 'builtin',
    layout: 'image',
    fonts: { display: "'Aref Ruqaa', 'Amiri', serif", body: "'IBM Plex Sans Arabic', sans-serif" },
    vars: {
      '--cloth': '#140C11',
      '--ivory': '#F7E9E4',
      '--gold': '#E3B0A8',
      '--gold-l': '#F3D2C8',
      '--muted': '#D3BCB6',
      '--dim': '#B9A29C',
      '--tpl-bg': 'url(/tpl/floral.svg)',
      '--tpl-scrim': 'linear-gradient(180deg, rgba(10,6,9,.50) 0%, rgba(10,6,9,.18) 40%, rgba(10,6,9,.68) 100%)',
      '--tpl-plate': 'rgba(8,4,7,.55)',
    },
    copy: {
      kicker: 'دعوة من القلب',
      openHint: 'افتح الدعوة',
      openSub: 'بين الورد',
      welcome: 'دعوة',
      inviteMessage: '{name}، بين الورد والفرح، يسعدنا حضورك {event} — {date}. دعوتك: {link}',
      rsvpYes: 'هكون معاكم',
      rsvpNo: 'أعتذر بقلبي',
      passLabel: 'بطاقة الدخول',
      footer: 'أرحبوا · دعوات خاصة',
    },
  },
  {
    id: 'stone',
    name: 'الحجر',
    family: 'image',
    blurb: 'رخام طبيعي فاتح بعروق رمادية، حبر داكن فوقه. هادي وراقي.',
    kind: 'builtin',
    layout: 'image',
    fonts: { display: "'Amiri', serif", body: "'IBM Plex Sans Arabic', sans-serif" },
    vars: {
      '--cloth': '#EDE7DC',
      '--ivory': '#221C15',
      '--gold': '#7A5F3C',
      '--gold-l': '#5E4A2E',
      '--muted': '#3B342A',
      '--dim': '#5B5245',
      '--tpl-bg': 'url(/tpl/stone.svg)',
      '--tpl-scrim': 'linear-gradient(180deg, rgba(248,245,238,.42) 0%, rgba(248,245,238,.12) 40%, rgba(248,245,238,.55) 100%)',
      '--tpl-plate': 'rgba(243,238,229,.97)',
    },
    copy: {
      kicker: 'يتشرفون بدعوتكم',
      openHint: 'افتحوا الدعوة',
      openSub: 'تفضلوا بالدخول',
      welcome: 'دعوة',
      inviteMessage: '{name}، يشرفنا حضوركم {event} — {date}. الدعوة على الرابط: {link}',
      rsvpYes: 'سنحضر',
      rsvpNo: 'نعتذر',
      passLabel: 'بطاقة الدخول',
      footer: 'أرحبوا · دعوات خاصة',
    },
  },
  {
    id: 'foil',
    name: 'الذهب',
    family: 'image',
    blurb: 'ورق ذهبي مجعّد كامل، اسم داكن محفور عليه. للمناسبات الكبيرة.',
    kind: 'builtin',
    layout: 'image',
    fonts: { display: "'Aref Ruqaa', 'Amiri', serif", body: "'IBM Plex Sans Arabic', sans-serif" },
    vars: {
      '--cloth': '#1A1408',
      '--ivory': '#241A08',
      '--gold': '#3A2A0C',
      '--gold-l': '#241A08',
      '--muted': '#2E2410',
      '--dim': '#463A22',
      '--tpl-bg': 'url(/tpl/foil.svg)',
      '--tpl-scrim': 'linear-gradient(180deg, rgba(252,242,214,.30) 0%, rgba(250,232,186,.10) 40%, rgba(246,224,170,.40) 100%)',
      '--tpl-plate': 'rgba(255,246,220,.62)',
    },
    copy: {
      kicker: 'دعوة تشريف',
      openHint: 'افتح الدعوة',
      openSub: 'بذهبٍ وكلام',
      welcome: 'دعوة',
      inviteMessage: '{name}، يشرفنا أن تكون بيننا في {event} — {date}. دعوتك: {link}',
      rsvpYes: 'سأحضر',
      rsvpNo: 'أعتذر',
      passLabel: 'بطاقة الدخول',
      footer: 'أرحبوا · دعوات خاصة',
    },
  },
  {
    id: 'brush',
    name: 'القاعة',
    family: 'image',
    blurb: 'صورة قاعة حقيقية كاملة العرض، والنص في أسفلها. للحفلات الكبيرة.',
    kind: 'builtin',
    layout: 'image',
    fonts: { display: "'Aref Ruqaa', 'Amiri', serif", body: "'IBM Plex Sans Arabic', sans-serif" },
    vars: {
      '--cloth': '#0E0C0A',
      '--ivory': '#F8F1E5',
      '--gold': '#E8C98A',
      '--gold-l': '#F4DDA8',
      '--muted': '#DDD0BA',
      '--dim': '#CDBFA9',
      '--tpl-bg': 'url(/images/hero-ballroom.jpg)',
      '--tpl-scrim': 'linear-gradient(180deg, rgba(8,7,6,.62) 0%, rgba(8,7,6,.18) 34%, rgba(8,7,6,.30) 58%, rgba(8,7,6,.86) 100%)',
      '--tpl-plate': 'rgba(6,5,4,.42)',
    },
    copy: {
      kicker: 'حفل في القاعة',
      openHint: 'افتح الدعوة',
      openSub: 'شوف القاعة',
      welcome: 'دعوة',
      inviteMessage: '{name}، القاعة جاهزة والفرح ناقصك: {event} — {date}. الدعوة: {link}',
      rsvpYes: 'هحضر',
      rsvpNo: 'مش هقدر',
      passLabel: 'بطاقة الدخول',
      footer: 'أرحبوا · دعوات خاصة',
    },
  },
]

export const DEFAULT_TEMPLATE_ID = 'zari'

export const getBuiltinTemplate = (id?: string | null): InvitationTemplate =>
  BUILTIN_TEMPLATES.find((t) => t.id === id) || BUILTIN_TEMPLATES[0]

/** A custom design saved on the invitation itself renders exactly like a built-in. */
export const resolveTemplate = (
  config?: { templateId?: string | null; customTemplate?: InvitationTemplate | null } | null
): InvitationTemplate => {
  if (config?.customTemplate && (config.templateId === 'custom' || config.templateId === config.customTemplate.id)) {
    return config.customTemplate
  }
  return getBuiltinTemplate(config?.templateId)
}

export const renderInviteMessage = (
  tpl: InvitationTemplate,
  vars: { name: string; event: string; date: string; link: string }
) =>
  tpl.copy.inviteMessage
    .replace(/\{name\}/g, vars.name || '')
    .replace(/\{event\}/g, vars.event || '')
    .replace(/\{date\}/g, vars.date || '')
    .replace(/\{link\}/g, vars.link || '')
