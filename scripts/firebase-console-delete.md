# Delete All Orders - Firebase Console Method

## Option 1: Using Firebase Console (Recommended)

1. **Go to Firebase Console**: https://console.firebase.google.com/
2. **Select your project**: `grenoo` (or your project name)
3. **Navigate to Firestore Database**
4. **Delete Orders Collection**:
   - Click on the `orders` collection
   - Select all documents (use Ctrl+A or Cmd+A)
   - Click the delete button (trash icon)
   - Confirm deletion

5. **Delete Admin Notifications** (optional):
   - Click on the `admin_notifications` collection
   - Select all documents
   - Delete them

## Option 2: Using Node.js Script

1. **Install dependencies**:
   ```bash
   npm install firebase
   ```

2. **Run the script**:
   ```bash
   node scripts/clear-orders.js
   ```

## Option 3: Manual Firebase CLI

1. **Install Firebase CLI**:
   ```bash
   npm install -g firebase-tools
   ```

2. **Login to Firebase**:
   ```bash
   firebase login
   ```

3. **Delete collection**:
   ```bash
   firebase firestore:delete --project grenoo --recursive orders
   firebase firestore:delete --project grenoo --recursive admin_notifications
   ```

## What Gets Deleted

- ✅ All customer orders
- ✅ All admin notifications
- ✅ Order history and tracking data
- ✅ Status updates and timestamps

## After Deletion

- 📱 Orders tab will show "No orders yet"
- 👑 Admin dashboard will show 0 orders
- 🔔 No admin notifications
- 📊 Statistics will reset to 0

## Safety Note

⚠️ **This action cannot be undone!** Make sure you want to delete all orders before proceeding.
