import { useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { menu, categories } from '../data/menu.js'
import CategoryTabs from './CategoryTabs.jsx'
import MenuItemCard from './MenuItemCard.jsx'
import ItemDetailModal from './ItemDetailModal.jsx'

export default function MenuGrid() {
  const [active, setActive] = useState(categories[0])
  const [selectedItem, setSelectedItem] = useState(null)

  const filteredItems = menu.filter((item) => item.category === active)

  return (
    <section id="menu" className="max-w-6xl mx-auto px-6 py-20 scroll-mt-20">
      <div className="text-center mb-10">
        <p className="font-mono text-xs uppercase tracking-widest text-gold mb-2">Menu</p>
        <h2 className="font-display text-4xl text-ink">Crafted, Course by Course</h2>
      </div>

      <div className="mb-10">
        <CategoryTabs active={active} setActive={setActive} />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
        <AnimatePresence mode="popLayout">
          {filteredItems.map((item) => (
            <MenuItemCard key={item.id} item={item} onOpen={setSelectedItem} />
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {selectedItem && (
          <ItemDetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />
        )}
      </AnimatePresence>
    </section>
  )
}