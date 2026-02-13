// Script to delete all orders from Firebase
// Run this with: node scripts/clear-orders.js

const { initializeApp } = require('firebase/app');
const { getFirestore, collection, getDocs, deleteDoc, doc } = require('firebase/firestore');

// Firebase configuration - replace with your actual config
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function clearAllOrders() {
  try {
    console.log('🔄 Starting to delete all orders...');
    
    // Get all orders
    const ordersSnapshot = await getDocs(collection(db, 'orders'));
    
    if (ordersSnapshot.empty) {
      console.log('✅ No orders found to delete');
      return;
    }
    
    console.log(`📦 Found ${ordersSnapshot.size} orders to delete`);
    
    // Delete each order
    const deletePromises = [];
    ordersSnapshot.forEach((orderDoc) => {
      console.log(`🗑️ Deleting order: ${orderDoc.id}`);
      deletePromises.push(deleteDoc(doc(db, 'orders', orderDoc.id)));
    });
    
    // Wait for all deletions to complete
    await Promise.all(deletePromises);
    
    console.log('✅ All orders deleted successfully!');
    console.log(`🎉 Deleted ${ordersSnapshot.size} orders from the database`);
    
  } catch (error) {
    console.error('❌ Error deleting orders:', error);
  }
}

// Also clear admin notifications related to orders
async function clearAdminNotifications() {
  try {
    console.log('🔄 Clearing admin notifications...');
    
    const notificationsSnapshot = await getDocs(collection(db, 'admin_notifications'));
    
    if (notificationsSnapshot.empty) {
      console.log('✅ No admin notifications found to delete');
      return;
    }
    
    console.log(`📢 Found ${notificationsSnapshot.size} notifications to delete`);
    
    const deletePromises = [];
    notificationsSnapshot.forEach((notificationDoc) => {
      console.log(`🗑️ Deleting notification: ${notificationDoc.id}`);
      deletePromises.push(deleteDoc(doc(db, 'admin_notifications', notificationDoc.id)));
    });
    
    await Promise.all(deletePromises);
    
    console.log('✅ All admin notifications deleted successfully!');
    
  } catch (error) {
    console.error('❌ Error deleting admin notifications:', error);
  }
}

// Main function
async function main() {
  console.log('🚀 Starting cleanup process...');
  console.log('⚠️  This will delete ALL orders and admin notifications!');
  
  await clearAllOrders();
  await clearAdminNotifications();
  
  console.log('🎉 Cleanup completed!');
  console.log('📱 Your app should now show no orders in the orders tab');
  console.log('👑 Admin dashboard should show no orders or notifications');
  
  process.exit(0);
}

// Run the script
main().catch(console.error);
