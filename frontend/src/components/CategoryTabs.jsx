import { motion } from 'framer-motion'
import { categories as staticCategories } from '../data/menu.js'

const labels = {
  beverages: 'Beverages',
  desserts: 'Desserts',
  'burgers-sandwiches': 'Burgers & Sandwiches',
  'pasta-rolls': 'Pasta & Rolls',
  'pizzas-garlic-bread': 'Pizzas & Garlic Bread',
  'chinese-starters': 'Chinese Starters',
  'noodles-rice': 'Noodles & Rice',
  soups: 'Soups',
  'special-combos': 'Special Combos',
}

export default function CategoryTabs({ active, setActive, categories = staticCategories }) {
  return (
    <div className="flex gap-2 overflow-x-auto scrollbar-none pb-2 px-6 md:px-0 md:justify-center">
      {categories.map((cat) => {
        const isActive = active === cat
        return (
          <button
            key={cat}
            onClick={() => setActive(cat)}
            className={`relative shrink-0 px-6 py-2.5 rounded-full text-sm font-display tracking-wide whitespace-nowrap transition-colors ${
              isActive ? 'text-cream' : 'text-ink/70 hover:text-ink'
            }`}
          >
            {isActive && (
              <motion.div
                layoutId="active-tab"
                transition={{ type: 'spring', duration: 0.5 }}
                className="absolute inset-0 bg-ink rounded-full"
              />
            )}
            <span className="relative z-10">{labels[cat] || cat}</span>
          </button>
        )
      })}
    </div>
  )
}