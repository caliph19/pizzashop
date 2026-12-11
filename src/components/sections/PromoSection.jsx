import './PromoSection.css'
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { sectionReveal, staggerItem } from '../../utils/motion'

export default function PromoSection({ content, onCartOpen }) {
  return (
    <motion.section className="promo-section__promo-banner promo-section__root promo-section__section-shell" {...sectionReveal}>
      <motion.div {...staggerItem}>
        <span>Hungry? We&apos;ve got you.</span>
        <h3>{content.promoHeadline}</h3>
      </motion.div>
      <motion.button
        type="button"
        className="promo-section__primary-btn"
        onClick={onCartOpen}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.97 }}
      >
        Order Now <ArrowRight size={18} />
      </motion.button>
    </motion.section>
  )
}
