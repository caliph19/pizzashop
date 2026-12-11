import './HeroSection.css'
import { motion } from 'framer-motion'
import { Sparkles, Truck } from 'lucide-react'
import { staggerContainer, staggerItem } from '../../utils/motion'

export default function HeroSection({ content }) {
  return (
    <motion.section className="hero-section__hero hero-section__root hero-section__section-shell" {...staggerContainer}>
      <motion.div className="hero-section__hero-copy" {...staggerContainer}>
        <motion.div
          className="hero-section__eyebrow"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <span className="hero-section__eyebrow-dash" />
          <Sparkles size={14} /> FRESH FROM THE OVEN
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          {content.heroLead} <span>{content.heroHighlight}</span>
        </motion.h1>
        <motion.div className="hero-section__hero-stats" {...staggerContainer}>
          <motion.div {...staggerItem}>
            <strong>11 AM — 10 PM</strong>
            <span>Open every day</span>
          </motion.div>
          <motion.div {...staggerItem}>
            <strong>Freshly made</strong>
            <span>Delivery &amp; pickup</span>
          </motion.div>
        </motion.div>
      </motion.div>

      <motion.div
        className="hero-section__hero-visual"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7 }}
      >
        <div className="hero-section__steam-effect" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="hero-section__badge hero-section__badge-right">
          <Truck size={14} />
          <span><strong>Hot &amp; fresh</strong><small>At your doorstep</small></span>
        </div>
        <img
          src="https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1200&q=80"
          alt="Loaded pizza"
        />
      </motion.div>
    </motion.section>
  )
}
