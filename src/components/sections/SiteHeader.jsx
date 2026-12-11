import './SiteHeader.css'
import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Menu, ShoppingCart, UserRound, X } from 'lucide-react'

export default function SiteHeader({
  cart,
  mobileNavOpen,
  headerScrolled,
  onCartOpen,
  onMobileNavToggle,
  onMobileNavClose,
}) {
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0)
  const navRef = useRef(null)
  const toggleRef = useRef(null)
  const adminMenuRef = useRef(null)
  const [adminMenuOpen, setAdminMenuOpen] = useState(false)

  useEffect(() => {
    if (!mobileNavOpen) return undefined

    const closeOnOutsideClick = (event) => {
      if (
        !navRef.current?.contains(event.target) &&
        !toggleRef.current?.contains(event.target)
      ) {
        onMobileNavClose()
      }
    }

    document.addEventListener('pointerdown', closeOnOutsideClick)
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick)
  }, [mobileNavOpen, onMobileNavClose])

  useEffect(() => {
    if (!adminMenuOpen) return undefined

    const closeOnOutsideClick = (event) => {
      if (!adminMenuRef.current?.contains(event.target)) {
        setAdminMenuOpen(false)
      }
    }

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setAdminMenuOpen(false)
    }

    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [adminMenuOpen])

  return (
    <>
      {mobileNavOpen && (
        <button
          type="button"
          className="site-header__mobile-nav-backdrop"
          aria-label="Close navigation menu"
          onClick={onMobileNavClose}
        />
      )}
      <motion.header
        className={`site-header__site-header${headerScrolled ? ' site-header__scrolled' : ''}`}
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
<<<<<<< HEAD
        <div className="section-shell nav-inner">
          <motion.a href="#top" className="brand" aria-label="Food Mood home" whileHover={{ scale: 1.03 }}>
            <span className="brand-mark">PS</span>
            <span>The Pizza Shop</span>
=======
        <div className="site-header__section-shell site-header__nav-inner">
          <motion.a href="#top" className="site-header__brand" aria-label="Food Mood home" whileHover={{ scale: 1.03 }}>
            <span className="site-header__brand-mark">FM</span>
            <span>Food Mood</span>
>>>>>>> 379944e (updated)
          </motion.a>

          <div className="site-header__nav-actions">
            <nav ref={navRef} className={`site-header__nav-links ${mobileNavOpen ? 'site-header__open' : ''}`}>
              <motion.a href="#top" onClick={onMobileNavClose} whileHover={{ x: 4 }}>Home</motion.a>
              <motion.a href="#menu" onClick={onMobileNavClose} whileHover={{ x: 4 }}>Menu</motion.a>
              <motion.a href="#deals" onClick={onMobileNavClose} whileHover={{ x: 4 }}>Deals</motion.a>
              <motion.a href="#about" onClick={onMobileNavClose} whileHover={{ x: 4 }}>About</motion.a>
              <div className="site-header__admin-menu-wrap" ref={adminMenuRef}>
                <button
                  type="button"
                  className="site-header__admin-trigger"
                  aria-label="Open admin menu"
                  aria-haspopup="menu"
                  aria-expanded={adminMenuOpen}
                  onClick={() => setAdminMenuOpen((isOpen) => !isOpen)}
                >
                  <UserRound size={19} />
                </button>
                {adminMenuOpen && (
                  <div className="site-header__admin-menu" role="menu">
                    <a href="/admin" role="menuitem" onClick={() => setAdminMenuOpen(false)}>
                      Login as admin
                    </a>
                  </div>
                )}
              </div>
            </nav>
            <motion.button type="button" className="site-header__cart-button" onClick={onCartOpen} whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
              <ShoppingCart size={18} />
              <span>Cart</span>
              {itemCount > 0 && <em>{itemCount}</em>}
            </motion.button>
            <button
              ref={toggleRef}
              type="button"
              className="site-header__mobile-menu-button"
              onClick={onMobileNavToggle}
              aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileNavOpen}
            >
              {mobileNavOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </motion.header>
    </>
  )
}
