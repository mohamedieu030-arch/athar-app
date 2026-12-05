import { share } from '../lib/share'

const OWNER_PHONE = '201064477513'
const OWNER_HELLO = 'السلام عليكم ورحمة الله، وصلتُ إليك من تطبيق أثر.'

/**
 * سطر الشكر في أسفل التطبيق — الاسم متوهّج ويفتح محادثة واتساب مع صاحب العمل.
 */
export default function Footer({ compact = false }) {
  return (
    <footer className={`${compact ? 'pt-3 pb-1' : 'pt-7 pb-2'} text-center`}>
      <p className="text-[11px] muted">
        تمت بواسطه{' '}
        <button
          type="button"
          onClick={() => share.whatsapp(OWNER_PHONE, OWNER_HELLO)}
          className="glow-name font-bold align-baseline"
          aria-label="تواصل مع mohamed barka على واتساب"
        >
          mohamed barka
        </button>
      </p>
    </footer>
  )
}
