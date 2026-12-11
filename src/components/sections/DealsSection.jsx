import './DealsSection.css'
import { motion } from 'framer-motion'
import DealArtwork from './DealArtwork'
import { sectionReveal } from '../../utils/motion'

export default function DealsSection({ deals, formatPrice, onDealSelect }) {
  return (
    <motion.section
      id="deals"
      className="deals-section__section-shell deals-section__deals-section"
      {...sectionReveal}
      viewport={{ once: true, amount: 0.02 }}
    >
      <div className="deals-section__section-header">
        <div>
          <span className="deals-section__kicker">Food Mood Pizza Deals</span>
          <h2>Great value combos</h2>
        </div>
      </div>

      <div className="deals-section__deal-grid">
        {deals.map((deal) => (
          <motion.article
            key={deal.id}
            className="deals-section__deal-card"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
          >
            <DealArtwork deal={deal} />
            <div className="deals-section__deal-content">
              <span>{deal.title}</span>
              <p>{deal.items}</p>
              <strong>{formatPrice(deal.price)}</strong>
              <motion.button
                type="button"
                className="deals-section__primary-btn deals-section__deal-add-button"
                onClick={() => onDealSelect(deal)}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
              >
                Add to Cart
              </motion.button>
            </div>
          </motion.article>
        ))}
      </div>
    </motion.section>
  )
}
