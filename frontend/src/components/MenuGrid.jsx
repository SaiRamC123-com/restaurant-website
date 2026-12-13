import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'
import { categories as staticCategories } from '../data/menu.js'
import CategoryTabs from './CategoryTabs.jsx'
import MenuItemCard from './MenuItemCard.jsx'
import ItemDetailModal from './ItemDetailModal.jsx'

const normalizeCategory = (cat) => {
  if (!cat) return 'beverages-desserts'
  const slug = String(cat).trim().toLowerCase().replace(/\s+/g, '-')
  if (slug === 'beverages' || slug === 'desserts' || slug === 'juices') return 'beverages-desserts'
  if (staticCategories.includes(slug)) return slug
  return slug
}

const BURGER_SUBCATEGORIES = ['All', 'Gourmet Burgers', 'Tortilla Rolls', 'Grilled Sandwiches', 'Artisan Pasta']

export default function MenuGrid() {
  const [active, setActive] = useState(staticCategories[0])
  const [subActive, setSubActive] = useState('All')
  const [selectedItem, setSelectedItem] = useState(null)
  const [firestoreItems, setFirestoreItems] = useState([])

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'menuItems'), (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data()
          return {
            id: d.id,
            ...data,
            category: normalizeCategory(data.categoryId || data.category),
            image: data.imageUrl || data.image || '/images/paneer-tikka.jpg',
            desc: data.description || data.desc || '',
            isVeg: data.isVegetarian ?? data.isVeg ?? data.veg ?? true,
            available: data.isAvailable ?? data.available ?? true,
          }
        })
        .filter((item) => item.isArchived !== true)
      setFirestoreItems(list)
    })
    return () => unsub()
  }, [])

  const mergedMenu = firestoreItems

  const dynamicCategories = useMemo(() => {
    const set = new Set(staticCategories)
    firestoreItems.forEach((f) => {
      if (f.category) set.add(f.category)
    })
    return Array.from(set)
  }, [firestoreItems])

  const filteredItems = mergedMenu.filter((item) => {
    if (item.category !== active) return false
    if (active === 'burgers-sandwiches' && subActive !== 'All') {
      return item.subCategory === subActive
    }
    return true
  })

  return (
    <section id="menu" className="max-w-6xl mx-auto px-6 py-20 scroll-mt-20">
      <div className="text-center mb-10">
        <p className="font-mono text-xs uppercase tracking-widest text-gold mb-2">Menu</p>
        <h2 className="font-display text-4xl text-ink">Crafted, Course by Course</h2>
      </div>

      <div className="mb-10 space-y-4">
        <CategoryTabs
          active={active}
          setActive={(cat) => {
            setActive(cat)
            setSubActive('All')
          }}
          categories={dynamicCategories}
        />
        {active === 'burgers-sandwiches' && (
          <div className="flex flex-wrap justify-center gap-2">
            {BURGER_SUBCATEGORIES.map((sub) => (
              <button
                key={sub}
                onClick={() => setSubActive(sub)}
                className={`px-4 py-1.5 rounded-full text-xs font-mono transition-colors border ${
                  subActive === sub
                    ? 'bg-gold text-ink border-gold font-medium'
                    : 'border-ink/15 text-ink/70 hover:bg-cream'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
        <AnimatePresence mode="popLayout">
          {filteredItems.map((item) => (
            <MenuItemCard key={item.id} item={item} onOpen={setSelectedItem} />
          ))}
        </AnimatePresence>
      </div>
      {filteredItems.length === 0 && (
        <p className="text-center text-sm text-muted py-12">
          No dishes added in this category yet.
        </p>
      )}

      <AnimatePresence>
        {selectedItem && (
          <ItemDetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />
        )}
      </AnimatePresence>
    </section>
  )
}
