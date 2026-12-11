import './CheckoutPopup.css'
import { motion } from 'framer-motion'
import { X } from 'lucide-react'

export default function CheckoutPopup({
  open,
  form,
  errors,
  subtotal,
  deliveryFee,
  total,
  formatPrice,
  onClose,
  onFieldChange,
  onSubmit,
}) {
  if (!open) return null

  return (
    <motion.div
      className="checkout-popup__modal-backdrop checkout-popup__root"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="checkout-popup__checkout-panel checkout-popup__panel"
        initial={{ opacity: 0, y: 30, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={{ duration: 0.2 }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="checkout-popup__modal-header">
          <div>
            <span className="checkout-popup__kicker">Checkout</span>
            <h3>Customer details</h3>
          </div>
          <button type="button" className="checkout-popup__icon-only" onClick={onClose} aria-label="Close checkout">
            <X size={18} />
          </button>
        </div>

        <form className="checkout-popup__checkout-form" onSubmit={onSubmit}>
          <div className="checkout-popup__field-grid">
            <label>
              <span>Customer Name *</span>
              <input
                name="name"
                value={form.name}
                onChange={onFieldChange}
                className={errors.name ? 'checkout-popup__input-error' : ''}
              />
              {errors.name && <small>{errors.name}</small>}
            </label>

            <label>
              <span>Phone Number *</span>
              <input
                name="phone"
                value={form.phone}
                onChange={onFieldChange}
                className={errors.phone ? 'checkout-popup__input-error' : ''}
              />
              {errors.phone && <small>{errors.phone}</small>}
            </label>
          </div>

          <label>
            <span>Special Instructions</span>
            <textarea
              name="instructions"
              value={form.instructions}
              onChange={onFieldChange}
              rows={3}
            />
          </label>

          <div className="checkout-popup__order-type">
            <span>Order Type</span>
            <div className="checkout-popup__type-options">
              <label className={form.orderType === 'delivery' ? 'checkout-popup__radio checkout-popup__active' : 'checkout-popup__radio'}>
                <input
                  type="radio"
                  name="orderType"
                  value="delivery"
                  checked={form.orderType === 'delivery'}
                  onChange={onFieldChange}
                />
                Delivery
              </label>
              <label className={form.orderType === 'pickup' ? 'checkout-popup__radio checkout-popup__active' : 'checkout-popup__radio'}>
                <input
                  type="radio"
                  name="orderType"
                  value="pickup"
                  checked={form.orderType === 'pickup'}
                  onChange={onFieldChange}
                />
                Pickup
              </label>
            </div>
          </div>

          {form.orderType === 'delivery' && (
            <label>
              <span>Delivery Address *</span>
              <textarea
                name="address"
                value={form.address}
                onChange={onFieldChange}
                rows={3}
                className={errors.address ? 'checkout-popup__input-error' : ''}
              />
              {errors.address && <small>{errors.address}</small>}
            </label>
          )}

          <div className="checkout-popup__checkout-summary">
            <div className="checkout-popup__totals-row">
              <span>Subtotal</span>
              <strong>{formatPrice(subtotal)}</strong>
            </div>
            <div className="checkout-popup__totals-row">
              <span>Delivery</span>
              <strong>{formatPrice(deliveryFee)}</strong>
            </div>
            <div className="checkout-popup__totals-row checkout-popup__total-line">
              <span>Total</span>
              <strong>{formatPrice(total)}</strong>
            </div>
          </div>

          <motion.button type="submit" className="checkout-popup__primary-btn checkout-popup__wide" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            Review Order
          </motion.button>
        </form>
      </motion.div>
    </motion.div>
  )
}
