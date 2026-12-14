const { db, FieldValue } = require('./firebase')

const ITEMS = [
  // Beverages & Desserts
  { name: 'Green Mint Mojito', price: 100, category: 'beverages-desserts', imageUrl: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80' },
  { name: 'Blueberry Mojito', price: 110, category: 'beverages-desserts', imageUrl: 'https://images.unsplash.com/photo-1536935338788-846bb9981813?auto=format&fit=crop&w=600&q=80' },
  { name: 'Strawberry Mojito', price: 110, category: 'beverages-desserts', imageUrl: 'https://images.unsplash.com/photo-1546171753-97d7676e4602?auto=format&fit=crop&w=600&q=80' },
  { name: 'Blue Curacao Mojito', price: 130, category: 'beverages-desserts', imageUrl: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=600&q=80' },
  { name: 'Rose Falooda', price: 200, category: 'beverages-desserts', imageUrl: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=600&q=80' },
  { name: 'Classic Milkshake', price: 120, category: 'beverages-desserts', imageUrl: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=600&q=80' },
  { name: 'Oreo / KitKat Thickshake', price: 200, category: 'beverages-desserts', imageUrl: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=600&q=80' },
  { name: 'Brownie Bliss', price: 140, category: 'beverages-desserts', imageUrl: 'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?auto=format&fit=crop&w=600&q=80' },

  // Burgers & Sandwiches -> Gourmet Burgers
  { name: 'Aloo Tikki Burger', price: 100, category: 'burgers-sandwiches', subCategory: 'Gourmet Burgers', description: 'Crispy potato patty with signature mayo.', imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80' },
  { name: 'Veg Burger', price: 110, category: 'burgers-sandwiches', subCategory: 'Gourmet Burgers', imageUrl: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=600&q=80' },
  { name: 'Veg Cheese Supreme', price: 130, category: 'burgers-sandwiches', subCategory: 'Gourmet Burgers', imageUrl: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=600&q=80' },
  { name: 'Paneer Cheese Burger', price: 150, category: 'burgers-sandwiches', subCategory: 'Gourmet Burgers', imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80' },

  // Burgers & Sandwiches -> Tortilla Rolls
  { name: 'Veg Roll', price: 110, category: 'burgers-sandwiches', subCategory: 'Tortilla Rolls', imageUrl: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=600&q=80' },
  { name: 'Aloo Tikki Roll', price: 120, category: 'burgers-sandwiches', subCategory: 'Tortilla Rolls', imageUrl: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=600&q=80' },
  { name: 'Paneer Roll', price: 150, category: 'burgers-sandwiches', subCategory: 'Tortilla Rolls', imageUrl: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=600&q=80' },

  // Burgers & Sandwiches -> Grilled Sandwiches
  { name: 'Veg Sandwich', price: 100, category: 'burgers-sandwiches', subCategory: 'Grilled Sandwiches', imageUrl: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80' },
  { name: 'Veg Cheese Sandwich', price: 120, category: 'burgers-sandwiches', subCategory: 'Grilled Sandwiches', imageUrl: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80' },
  { name: 'Club Sandwich', price: 140, category: 'burgers-sandwiches', subCategory: 'Grilled Sandwiches', imageUrl: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80' },
  { name: 'Paneer Tikka Sandwich', price: 170, category: 'burgers-sandwiches', subCategory: 'Grilled Sandwiches', imageUrl: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80' },

  // Burgers & Sandwiches -> Artisan Pasta
  { name: 'Alfredo Pasta', price: 200, category: 'burgers-sandwiches', subCategory: 'Artisan Pasta', description: 'Rich and creamy white cheese sauce.', imageUrl: 'https://images.unsplash.com/photo-1645112411341-6c4fd023714a?auto=format&fit=crop&w=600&q=80' },
  { name: 'Arrabbiata Pasta', price: 200, category: 'burgers-sandwiches', subCategory: 'Artisan Pasta', description: 'Fiery, herb-infused Italian red sauce.', imageUrl: 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?auto=format&fit=crop&w=600&q=80' },
  { name: 'Sweet Corn Pasta', price: 200, category: 'burgers-sandwiches', subCategory: 'Artisan Pasta', imageUrl: 'https://images.unsplash.com/photo-1645112411341-6c4fd023714a?auto=format&fit=crop&w=600&q=80' },

  // Pizzas & Garlic Bread
  { name: 'Margherita Pizza', price: 99, category: 'pizzas-garlic-bread', description: 'Classic delight with 100% real mozzarella.', imageUrl: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=600&q=80' },
  { name: 'Fresh Veggie Pizza', price: 140, category: 'pizzas-garlic-bread', imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80' },
  { name: 'Farmhouse Pizza', price: 150, category: 'pizzas-garlic-bread', imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80' },
  { name: 'Paneer Tikka Pizza', price: 200, category: 'pizzas-garlic-bread', imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80' },
  { name: 'Stuffed GB Paneer Cheese', price: 170, category: 'pizzas-garlic-bread', imageUrl: 'https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?auto=format&fit=crop&w=600&q=80' },

  // Chinese Starters
  { name: 'Honey Chilli Potato', price: 100, category: 'chinese-starters', imageUrl: 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&w=600&q=80' },
  { name: 'Gobi Manchurian', price: 100, category: 'chinese-starters', imageUrl: 'https://images.unsplash.com/photo-1645177628172-a94c1f96e6db?auto=format&fit=crop&w=600&q=80' },
  { name: 'Paneer Manchurian', price: 140, category: 'chinese-starters', imageUrl: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=600&q=80' },
  { name: 'Mushroom 65 (Dry)', price: 120, category: 'chinese-starters', imageUrl: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80' },

  // Noodles & Rice
  { name: 'Veg Hakka Noodles', price: 100, category: 'noodles-rice', imageUrl: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=600&q=80' },
  { name: 'Schezwan Fried Rice', price: 120, category: 'noodles-rice', imageUrl: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=600&q=80' },
  { name: 'Paneer Fried Rice', price: 150, category: 'noodles-rice', imageUrl: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=600&q=80' },

  // Soups
  { name: 'Tomato Soup', price: 80, category: 'soups', imageUrl: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=600&q=80' },
  { name: 'Hot & Sour / Manchow Soup', price: 90, category: 'soups', imageUrl: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=600&q=80' },

  // Special Combos
  { name: 'Burger Combo', price: 199, category: 'special-combos', description: 'Veg Burger + French Fries + Minty Mojito.', imageUrl: 'https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?auto=format&fit=crop&w=600&q=80' },
  { name: 'Sandwich Combo', price: 199, category: 'special-combos', description: 'Grilled Veg Sandwich + Fries + Classic Milkshake.', imageUrl: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80' },
  { name: 'Chinese Combo 1', price: 200, category: 'special-combos', description: 'Veg Soup + Gobi Manchurian + Veg Fried Rice / Noodles.', imageUrl: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=600&q=80' },
  { name: 'Chinese Combo 2', price: 240, category: 'special-combos', description: 'Tomato Soup + Mushroom / Babycorn Manchurian + Exotic Rice / Noodles.', imageUrl: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=600&q=80' },
  { name: 'Chinese Combo 3', price: 300, category: 'special-combos', description: 'Broccoli Soup + Paneer Manchurian + Chinatown Noodles / Burnt Garlic Rice.', imageUrl: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=600&q=80' },
]

async function seed() {
  await Promise.all(
    ITEMS.map((item) => {
      const id = item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      return db.collection('menuItems').doc(id).set(
        {
          restaurantId: 'saffron-ember',
          description: '',
          subCategory: '',
          ...item,
          isVegetarian: true,
          isVeg: true,
          isAvailable: true,
          available: true,
          isArchived: false,
          preparationTime: '15 mins',
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      )
    })
  )
  console.log(`Seeded ${ITEMS.length} Sharada Cafe menu items!`)
  process.exit(0)
}

seed().catch((err) => {
  console.error(err)
  process.exit(1)
})
