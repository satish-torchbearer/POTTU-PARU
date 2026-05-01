import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage } from '../firebase/config';

/**
 * Upload a file to Firebase Storage.
 * @param {File} file - The file to upload
 * @param {string} folder - Storage folder path (e.g. 'banners', 'menu-items')
 * @param {function} onProgress - Optional progress callback (0-100)
 * @returns {Promise<string>} Download URL
 */
export const uploadToFirebase = (file, folder = 'uploads', onProgress = null) => {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('No file provided'));

    const timestamp = Date.now();
    const safeName = file.name.replace(/[^a-zA-Z0-9.]/g, '_');
    const path = `${folder}/${timestamp}_${safeName}`;
    const storageRef = ref(storage, path);

    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        const progress = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
        if (onProgress) onProgress(progress);
      },
      (error) => {
        console.error('Upload error:', error);
        reject(error);
      },
      async () => {
        try {
          const url = await getDownloadURL(uploadTask.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(err);
        }
      }
    );
  });
};

/**
 * Delete a file from Firebase Storage by its download URL.
 * @param {string} url - The Firebase Storage download URL
 */
export const deleteFromFirebase = async (url) => {
  if (!url || !url.includes('firebasestorage')) return;
  try {
    const fileRef = ref(storage, url);
    await deleteObject(fileRef);
  } catch (err) {
    console.warn('Failed to delete from storage:', err.message);
  }
};
