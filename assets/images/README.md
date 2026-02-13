# Images Folder

This folder contains the background images for the Agrimitra app.

## Required Images:

### 1. farmer-silhouette.jpg
- **Usage:** Login page background
- **Description:** Farmer silhouette with tools at sunset
- **Recommended size:** 800x1200px or higher
- **Format:** JPG/JPEG

### 2. wheat-field.jpg  
- **Usage:** Currently unused (reserved for future use)
- **Description:** Golden wheat field landscape
- **Recommended size:** 800x1200px or higher
- **Format:** JPG/JPEG

### 3. wheat-stalk.jpg
- **Usage:** Signup page background  
- **Description:** Close-up wheat stalk at sunset
- **Recommended size:** 800x1200px or higher
- **Format:** JPG/JPEG

## Instructions:

### **IMPORTANT: Currently using URLs for images**
The app is currently using image URLs to avoid bundle errors. To use local images:

1. **Save your uploaded images** to this folder with the exact filenames above
2. **Replace the empty placeholder files** with your actual images (JPG format)
3. **Update the code** to use `require()` instead of `{ uri: '...' }`
4. **Restart the Expo development server** after adding images:
   ```bash
   npx expo start --clear
   ```

### **Current Status:**
- ✅ **Login Page:** Using farmer silhouette URL (working)
- ✅ **Signup Page:** Using wheat stalk URL (working)
- 🔄 **To Switch to Local:** Add real images and update source code

## Image Guidelines:

- **Aspect Ratio:** Portrait orientation (9:16 or similar)
- **Resolution:** High resolution for crisp display on all devices
- **File Size:** Optimize for mobile (under 2MB per image recommended)
- **Format:** JPG preferred for photographs

## Current Usage:

- ✅ **Login Page:** `farmer-silhouette.jpg` - Farmer silhouette at sunset
- ✅ **Signup Page:** `wheat-stalk.jpg` - Wheat stalk close-up at sunset
- 🔄 **Reserved:** `wheat-field.jpg` - Golden wheat field (for future features)
- 🔄 **Reserved:** `auth-background.jpg` - Alternative auth background (optional)

## Authentication Flow Images:

### Login Screen (`app/(auth)/login.tsx`)
- **Image:** `farmer-silhouette.jpg` (Image 1 from your uploads)
- **Theme:** Professional farmer with tools representing dedication
- **Usage:** Main login/sign-in page background

### Signup Screen (`app/(auth)/signup.tsx`)  
- **Image:** `wheat-stalk.jpg` (Image 3 from your uploads)
- **Theme:** Growth and new beginnings for account creation
- **Usage:** Create account page background

### Future Use
- **Image:** `wheat-field.jpg` (Image 2 from your uploads)
- **Theme:** Abundant harvest representing success
- **Potential Usage:** Dashboard, success pages, or profile backgrounds
