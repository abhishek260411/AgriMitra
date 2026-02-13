import { collection, doc, writeBatch } from 'firebase/firestore';
import firebaseConfigured, { db } from './firebase';

export const PRODUCTS = [
  {
    id: 'lemon-1',
    title: 'Fresh Lemon',
    price: 60,
    unit: 'kg',
    location: 'Nashik',
    category: 'Fruits',
    description: 'Fresh organic lemons, perfect for cooking and drinks. Rich in Vitamin C.',
    imageUrl: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=400',
    stock: 50,
    vendorId: 'vendor-1',
    vendorName: 'Ramesh Farms'
  },
  {
    id: 'pomegranate-1',
    title: 'Pomegranate',
    price: 180,
    unit: 'kg',
    location: 'Solapur',
    category: 'Fruits',
    description: 'Sweet and juicy pomegranates, rich in antioxidants.',
    imageUrl: 'https://images.unsplash.com/photo-1553979459-d2229ba7433a?w=400&h=300&fit=crop',
    stock: 30,
    vendorId: 'vendor-2',
    vendorName: 'Suresh Orchards',
  },
  {
    id: 'tomato-1',
    title: 'Fresh Tomatoes',
    price: 35,
    unit: 'kg',
    location: 'Pune',
    category: 'Vegetables',
    description: 'Farm-fresh tomatoes, perfect for cooking.',
    imageUrl: 'https://images.unsplash.com/photo-1546470427-e5ac89cd0b31?w=400&h=300&fit=crop',
    stock: 100,
    vendorId: 'vendor-1',
    vendorName: 'Ramesh Farms',
  },
  {
    id: 'potato-1',
    title: 'Organic Potatoes',
    price: 28,
    unit: 'kg',
    location: 'Indore',
    category: 'Vegetables',
    description: 'Fresh organic potatoes, great for all dishes.',
    imageUrl: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=400&h=300&fit=crop',
    stock: 200,
    vendorId: 'vendor-3',
    vendorName: 'Organic Valley',
  },
  {
    id: 'carrot-1',
    title: 'Fresh Carrots',
    price: 55,
    unit: 'kg',
    location: 'Ooty',
    category: 'Vegetables',
    description: 'Crunchy and sweet carrots, rich in vitamins.',
    imageUrl: 'https://images.unsplash.com/photo-1445282768818-728615cc910a?w=400&h=300&fit=crop',
    stock: 75,
    vendorId: 'vendor-4',
    vendorName: 'Hill Station Farms',
  },
  {
    id: 'orange-1',
    title: 'Nagpur Oranges',
    price: 90,
    unit: 'kg',
    location: 'Nagpur',
    category: 'Fruits',
    description: 'Sweet and juicy Nagpur oranges, famous for their taste.',
    imageUrl: 'https://images.unsplash.com/photo-1547514701-42782101795e?w=400&h=300&fit=crop',
    stock: 60,
    vendorId: 'vendor-5',
    vendorName: 'Citrus Groves',
  },
  {
    id: 'wheat-1',
    title: 'Organic Wheat',
    price: 45,
    unit: 'kg',
    location: 'Punjab',
    category: 'Crops',
    description: 'Premium quality organic wheat, perfect for flour making.',
    imageUrl: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400&h=300&fit=crop',
    stock: 200,
    vendorId: 'vendor-6',
    vendorName: 'Golden Fields',
  },
  {
    id: 'rice-1',
    title: 'Basmati Rice',
    price: 120,
    unit: 'kg',
    location: 'Punjab',
    category: 'Crops',
    description: 'Aromatic basmati rice, long grain and premium quality.',
    imageUrl: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=300&fit=crop',
    stock: 150,
    vendorId: 'vendor-6',
    vendorName: 'Golden Fields',
  },
  {
    id: 'milk-1',
    title: 'Fresh Milk',
    price: 65,
    unit: 'liter',
    location: 'Amul Dairy',
    category: 'Dairy',
    description: 'Fresh cow milk, rich in calcium and proteins.',
    imageUrl: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&h=300&fit=crop',
    stock: 50,
    vendorId: 'vendor-7',
    vendorName: 'Amul Cooperative',
  },
  {
    id: 'paneer-1',
    title: 'Fresh Paneer',
    price: 180,
    unit: 'kg',
    location: 'Dairy Farm',
    category: 'Dairy',
    description: 'Soft and fresh paneer, made from pure milk.',
    imageUrl: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?w=400&h=300&fit=crop',
    stock: 25,
    vendorId: 'vendor-7',
    vendorName: 'Amul Cooperative',
  },
  {
    id: 'tomato-seeds-1',
    title: 'Tomato Seeds',
    price: 25,
    unit: 'packet',
    location: 'Seed Store',
    category: 'Seeds',
    description: 'High quality tomato seeds for farming.',
    imageUrl: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=400&h=300&fit=crop',
    stock: 100,
    vendorId: 'vendor-8',
    vendorName: 'Quality Seeds Co.',
  },
  {
    id: 'corn-seeds-1',
    title: 'Corn Seeds',
    price: 35,
    unit: 'packet',
    location: 'Agri Store',
    category: 'Seeds',
    description: 'Premium corn seeds for high yield farming.',
    imageUrl: 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=400&h=300&fit=crop',
    stock: 80,
    vendorId: 'vendor-8',
    vendorName: 'Quality Seeds Co.',
  },
];

const VENDORS = [
  { id: 'vendor-1', name: 'Ramesh Farms', location: 'Nashik', rating: 4.5 },
  { id: 'vendor-2', name: 'Suresh Orchards', location: 'Solapur', rating: 4.8 },
  { id: 'vendor-3', name: 'Organic Valley', location: 'Indore', rating: 4.3 },
  { id: 'vendor-4', name: 'Hill Station Farms', location: 'Ooty', rating: 4.7 },
  { id: 'vendor-5', name: 'Citrus Groves', location: 'Nagpur', rating: 4.6 },
  { id: 'vendor-6', name: 'Golden Fields', location: 'Punjab', rating: 4.9 },
  { id: 'vendor-7', name: 'Amul Cooperative', location: 'Gujarat', rating: 4.8 },
  { id: 'vendor-8', name: 'Quality Seeds Co.', location: 'Delhi', rating: 4.4 },
];

export async function ensureSeed() {
  try {
    // Skip seeding if using mock Firebase
    if (!firebaseConfigured || !db) {
      console.log('🚀 Using mock data - no seeding required');
      return;
    }

    console.log('🌱 Starting Firebase seeding process...');

    // Force re-seeding for debugging
    console.log('🔄 Force re-seeding database...');

    console.log('🌱 Seeding database...');

    const batch = writeBatch(db);

    // Add products
    PRODUCTS.forEach((product) => {
      const productRef = doc(collection(db!, 'products'), product.id);
      batch.set(productRef, product);
    });

    // Add vendors
    VENDORS.forEach((vendor) => {
      const vendorRef = doc(collection(db!, 'vendors'), vendor.id);
      batch.set(vendorRef, vendor);
    });

    // Mark as seeded
    const seedDoc = doc(db, 'meta', 'seeded');
    batch.set(seedDoc, { seeded: true, timestamp: new Date() });

    await batch.commit();
    console.log('✅ Database seeded successfully');
  } catch (error) {
    console.error('❌ Error seeding database:', error);
  }
}
