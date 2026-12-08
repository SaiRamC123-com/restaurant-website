import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'
import { menu as staticMenu, categories as staticCategories } from '../data/menu.js'
import CategoryTabs from './CategoryTabs.jsx'
import MenuItemCard from './MenuItemCard.jsx'
import ItemDetailModal from './ItemDetailModal.jsx'

const normalizeCategory = (cat) => {
  if (!cat) return 'starters'
  const slug = String(cat).trim().toLowerCase().replace(/\s+/g, '-')
  if (staticCategories.includes(slug)) return slug
  return slug
}

export default function MenuGrid() {
  const [active, setActive] = useState(staticCategories[0])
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

  const mergedMenu = useMemo(() => {
    const byId = new Map(staticMenu.map((m) => [String(m.id), { ...m, available: true }]))
    firestoreItems.forEach((f) => byId.set(String(f.id), f))
    return Array.from(byId.values())
  }, [firestoreItems])

  const dynamicCategories = useMemo(() => {
    const set = new Set(staticCategories)
    firestoreItems.forEach((f) => {
      if (f.category) set.add(f.category)
    })
    return Array.from(set)
  }, [firestoreItems])

  const filteredItems = mergedMenu.filter((item) => item.category === active)

  return (
    <section id="menu" className="max-w-6xl mx-auto px-6 py-20 scroll-mt-20">
      <div className="text-center mb-10">
        <p className="font-mono text-xs uppercase tracking-widest text-gold mb-2">Menu</p>
        <h2 className="font-display text-4xl text-ink">Crafted, Course by Course</h2>
      </div>

      <div className="mb-10">
        <CategoryTabs active={active} setActive={setActive} categories={dynamicCategories} />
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
