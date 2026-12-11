import './PopularSection.css'
import { motion } from 'framer-motion'
import { ChevronRight, Plus } from 'lucide-react'
import { sectionReveal } from '../../utils/motion'
import { getDiscountedPrice, getLowestProductBasePrice } from '../../utils/pricing'

export default function PopularSection({ items, formatPrice, onProductOpen }) {
  return (
    <motion.section className="popular-section__section-shell popular-section__popular-section" {...sectionReveal}>
      <div className="popular-section__section-header">
        <div>
          <span className="popular-section__kicker">Popular Right Now</span>
          <h2>Most loved picks</h2>
        </div>
        <motion.a href="#menu" className="popular-section__section-link" whileHover={{ x: 4 }}>
          Explore menu <ChevronRight size={16} />
        </motion.a>
      </div>

      <div className="popular-section__product-grid popular-section__popular-grid">
        {items.map((item) => (
          <motion.article
            key={item.id}
            className="popular-section__product-card popular-section__popular-card"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4 }}
          >
            <motion.button type="button" className="popular-section__card-visual" onClick={() => onProductOpen(item)} whileHover={{ scale: 1.06 }}>
              <img src={item.image} alt={item.name} />
              {item.popular && <span className="popular-section__chip">Popular</span>}
            </motion.button>

            <div className="popular-section__card-body">
              <h3>{item.name}</h3>
              <p>{item.description}</p>
              <div className="popular-section__card-bottom">
                <div className="popular-section__price-meta">
                  <span>From</span>
                  {item.discountPercent > 0 && (
                    <del>{formatPrice(getLowestProductBasePrice(item))}</del>
                  )}
                  <strong>{formatPrice(getDiscountedPrice(
                    getLowestProductBasePrice(item),
                    item.discountPercent,
                  ))}</strong>
                </div>
                <motion.button
                  type="button"
                  className="popular-section__growing-btn"
                  aria-label={`Customize ${item.name}`}
                  onClick={() => onProductOpen(item)}
                  whileHover={{ scale: 1.12 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <Plus size={14} /> Add
                </motion.button>
              </div>
            </div>
          </motion.article>
        ))}
      </div>
    </motion.section>
  )
}
