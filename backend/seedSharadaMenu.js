const { db, FieldValue } = require('./firebase')

const SHARADA_ITEMS = [
  // Starters
  { name: 'Honey Chilli Potato', price: 100, category: 'starters', description: 'Crispy fries tossed in sweet & spicy sauce.', imageUrl: 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&w=600&q=80', isVegetarian: true },
  { name: 'Gobi Manchurian', price: 100, category: 'starters', description: 'Crispy cauliflower florets in tangy Indo-Chinese sauce.', imageUrl: 'https://images.unsplash.com/photo-1645177628172-a94c1f96e6db?auto=format&fit=crop&w=600&q=80', isVegetarian: true },
  { name: 'Paneer Manchurian', price: 140, category: 'starters', description: 'Soft paneer cubes tossed in savory Manchurian glaze.', imageUrl: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=600&q=80', isVegetarian: true },
  { name: 'Mushroom 65 (Dry)', price: 120, category: 'starters', description: 'Spiced crispy fried mushrooms with curry leaves.', imageUrl: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80', isVegetarian: true },
  { name: 'Stuffed Garlic Bread (Paneer Cheese)', price: 170, category: 'starters', description: 'Oven-baked stuffed garlic bread with paneer & melted cheese.', imageUrl: 'https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?auto=format&fit=crop&w=600&q=80', isVegetarian: true },

  // Veg Mains (Burgers, Pizzas, Pasta, Noodles & Rice)
  { name: 'Aloo Tikki Burger', price: 100, category: 'veg-mains', description: 'Crispy aloo patty with signature mayo.', imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80', isVegetarian: true },
  { name: 'Paneer Cheese Burger', price: 150, category: 'veg-mains', description: 'Grilled paneer patty with melted cheese and fresh veggies.', imageUrl: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=600&q=80', isVegetarian: true },
  { name: 'Margherita Pizza', price: 99, category: 'veg-mains', description: 'Classic delight with 100% real mozzarella & signature tomato sauce.', imageUrl: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=600&q=80', isVegetarian: true },
  { name: 'Paneer Tikka Pizza', price: 200, category: 'veg-mains', description: 'Tandoori spiced paneer tikka chunks with grilled onions & peppers.', imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80', isVegetarian: true },
  { name: 'Alfredo Pasta', price: 200, category: 'veg-mains', description: 'Rich and creamy white cheese sauce pasta.', imageUrl: 'https://images.unsplash.com/photo-1645112411341-6c4fd023714a?auto=format&fit=crop&w=600&q=80', isVegetarian: true },
  { name: 'Veg Hakka Noodles', price: 100, category: 'veg-mains', description: 'Wok-tossed noodles with crisp seasonal vegetables.', imageUrl: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=600&q=80', isVegetarian: true },
  { name: 'Schezwan Fried Rice', price: 120, category: 'veg-mains', description: 'Fiery wok-tossed rice with Schezwan spices.', imageUrl: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=600&q=80', isVegetarian: true },

  // Juices & Beverages
  { name: 'Green Mint Mojito', price: 100, category: 'juices', description: 'Ice-cold refreshing mint & lime mojito.', imageUrl: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80', isVegetarian: true },
  { name: 'Blueberry Mojito', price: 110, category: 'juices', description: 'Chilled blueberry fizz with fresh mint.', imageUrl: 'https://images.unsplash.com/photo-1536935338788-846bb9981813?auto=format&fit=crop&w=600&q=80', isVegetarian: true },
  { name: 'Oreo / KitKat Thickshake', price: 200, category: 'juices', description: 'Thick, creamy chocolate cookie shake.', imageUrl: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=600&q=80', isVegetarian: true },

  // Desserts
  { name: 'Rose Falooda', price: 200, category: 'desserts', description: 'Traditional layered falooda with rose syrup, sabja & ice cream.', imageUrl: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=600&q=80', isVegetarian: true },
  { name: 'Brownie Bliss', price: 140, category: 'desserts', description: 'Warm chocolate brownie topped with vanilla ice cream.', imageUrl: 'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?auto=format&fit=crop&w=600&q=80', isVegetarian: true },

  // Special Combos
  { name: 'Burger Combo', price: 199, category: 'special-combos', description: 'Classic Veg Burger + Salted French Fries + Minty Mojito.', imageUrl: 'https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?auto=format&fit=crop&w=600&q=80', isVegetarian: true },
  { name: 'Sandwich Combo', price: 199, category: 'special-combos', description: 'Grilled Veg Sandwich + Crispy Fries + Classic Milkshake.', imageUrl: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80', isVegetarian: true },
  { name: 'Chinese Combo 1', price: 200, category: 'special-combos', description: 'Veg Soup + Gobi Manchurian + Veg Fried Rice / Noodles.', imageUrl: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=600&q=80', isVegetarian: true },
]

async function seed() {
  for (const item of SHARADA_ITEMS) {
    const id = item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    await db.collection('menuItems').doc(id).set(
      {
        restaurantId: 'saffron-ember',
        ...item,
        isVeg: item.isVegetarian,
        isAvailable: true,
        available: true,
        isArchived: false,
        preparationTime: '15 mins',
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    )
  }
  console.log(`Seeded ${SHARADA_ITEMS.length} Sharada Cafe menu items!`)
  process.exit(0)
}

seed().catch((err) => {
  console.error(err)
  process.exit(1)
})
