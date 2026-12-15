import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { getFirestore, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp, setDoc } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import { getDownloadURL, getStorage, ref, uploadBytes, deleteObject } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-storage.js';
import { ADMIN_EMAIL, CONTACT_EMAIL, firebaseConfig } from './firebase-config.js';

const $ = (selector) => document.querySelector(selector);
const dialog = $('#admin-dialog');
const configReady = firebaseConfig.apiKey !== 'YOUR_FIREBASE_API_KEY' && firebaseConfig.projectId !== 'YOUR_PROJECT_ID' && ADMIN_EMAIL !== 'YOUR_ADMIN_EMAIL';
$('#year').textContent = new Date().getFullYear();

if (CONTACT_EMAIL) {
  const contactLink = $('#contact-link');
  contactLink.href = `mailto:${CONTACT_EMAIL}`;
  contactLink.innerHTML = 'Send me a message <span>↗</span>';
}

$('#admin-open').addEventListener('click', () => dialog.showModal());
$('#admin-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });

let app;
let auth;
let db;
let storage;
let isAdmin = false;
let stopContentListener;
let stopArtListener;

function setStatus(element, message, isError = false) {
  element.textContent = message;
  element.style.color = isError ? '#ff8e9b' : '';
}

function toast(message) {
  const node = $('#toast');
  node.textContent = message;
  node.classList.add('show');
  window.setTimeout(() => node.classList.remove('show'), 2600);
}

function renderSkills(skills) {
  const list = $('#skill-list');
  list.replaceChildren();
  const items = Array.isArray(skills) && skills.length ? skills : ['Sketching', 'Illustration', 'Creative thinking'];
  for (const skill of items) {
    const chip = document.createElement('span');
    chip.textContent = skill;
    list.append(chip);
  }
}

function renderArtworks(snapshot) {
  const grid = $('#art-grid');
  grid.replaceChildren();
  $('#art-count').textContent = `${snapshot.size} ${snapshot.size === 1 ? 'WORK' : 'WORKS'}`;
  if (snapshot.empty) {
    const empty = document.createElement('div');
    empty.className = 'empty-art';
    empty.innerHTML = '<span class="empty-symbol">✳</span><p>Your artwork gallery<br>will appear here.</p><span>NEW WORK COMING SOON</span>';
    grid.append(empty);
    return;
  }
  snapshot.forEach((artDoc) => {
    const art = artDoc.data();
    const card = document.createElement('article');
    card.className = 'art-card';
    const image = document.createElement('img');
    image.src = art.url;
    image.alt = art.title || 'Artwork by Balaguru';
    image.loading = 'lazy';
    const caption = document.createElement('div');
    caption.className = 'art-caption';
    const title = document.createElement('h3');
    title.textContent = art.title || 'Untitled';
    const category = document.createElement('span');
    category.textContent = art.category || 'Artwork';
    caption.append(title, category);
    card.append(image, caption);
    if (isAdmin) {
      const remove = document.createElement('button');
      remove.className = 'delete-art';
      remove.type = 'button';
      remove.title = 'Delete artwork';
      remove.setAttribute('aria-label', `Delete ${title.textContent}`);
      remove.textContent = '×';
      remove.addEventListener('click', async () => {
        if (!window.confirm(`Delete “${title.textContent}”?`)) return;
        try {
          await deleteObject(ref(storage, art.storagePath));
          await deleteDoc(doc(db, 'artworks', artDoc.id));
          toast('Artwork deleted.');
        } catch (error) {
          console.error('Could not delete artwork:', error);
          toast('Could not delete artwork. Please try again.');
        }
      });
      card.append(remove);
    }
    grid.append(card);
  });
}

function showEditor(user) {
  isAdmin = Boolean(user && user.email && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase());
  $('#login-view').hidden = isAdmin;
  $('#editor-view').hidden = !isAdmin;
  $('#admin-open').textContent = isAdmin ? 'Editor ↗' : 'Admin ↗';
  if (!isAdmin) return;
  $('#signed-in-as').textContent = `Signed in as ${user.email}`;
  if (stopContentListener) stopContentListener();
  if (stopArtListener) stopArtListener();
  stopContentListener = onSnapshot(doc(db, 'site', 'content'), (snapshot) => {
    if (!snapshot.exists()) return;
    const data = snapshot.data();
    $('#bio-text').textContent = data.bio || '';
    renderSkills(data.skills);
    $('#bio-input').value = data.bio || '';
    $('#skills-input').value = Array.isArray(data.skills) ? data.skills.join(', ') : '';
  }, (error) => {
    console.error('Could not load portfolio content:', error);
    setStatus($('#editor-status'), 'Could not load portfolio details. Check Firestore rules.', true);
  });
  stopArtListener = onSnapshot(query(collection(db, 'artworks'), orderBy('createdAt', 'desc')), renderArtworks, (error) => {
    console.error('Could not load artwork:', error);
    setStatus($('#editor-status'), 'Could not load artwork. Check Firestore rules.', true);
  });
}

function startPublicListeners() {
  onSnapshot(doc(db, 'site', 'content'), (snapshot) => {
    if (!snapshot.exists()) return;
    const data = snapshot.data();
    if (data.bio) $('#bio-text').textContent = data.bio;
    if (Array.isArray(data.skills)) renderSkills(data.skills);
  }, (error) => console.error('Could not load portfolio content:', error));
  onSnapshot(query(collection(db, 'artworks'), orderBy('createdAt', 'desc')), renderArtworks, (error) => {
    console.error('Could not load artwork:', error);
  });
  getDownloadURL(ref(storage, 'site/profile')).then((url) => {
    const portrait = $('.portrait-placeholder');
    portrait.style.background = `center / cover no-repeat url("${url}")`;
    portrait.querySelector('.portrait-initials')?.remove();
    portrait.querySelector('.portrait-caption')?.remove();
  }).catch((error) => {
    if (error.code !== 'storage/object-not-found') console.error('Could not load profile image:', error);
  });
}

if (!configReady) {
  setStatus($('#login-status'), 'Firebase is not connected yet. Follow the setup steps in README.md.', true);
  $('#login-form').querySelector('button').disabled = true;
  $('#login-form').querySelector('button').title = 'Complete Firebase setup first';
  renderSkills(['Sketching', 'Illustration', 'Creative thinking']);
} else {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  storage = getStorage(app);
  startPublicListeners();
  onAuthStateChanged(auth, (user) => {
    if (user && user.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      signOut(auth).catch((error) => console.error('Could not end unauthorized session:', error));
      setStatus($('#login-status'), 'This account is not authorized to edit Bala Arts.', true);
      showEditor(null);
      return;
    }
    showEditor(user);
  });
}

$('#login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!configReady) return;
  const status = $('#login-status');
  setStatus(status, 'Signing in…');
  try {
    const credential = await signInWithEmailAndPassword(auth, $('#login-email').value.trim(), $('#login-password').value);
    if (credential.user.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      await signOut(auth);
      setStatus(status, 'This account is not authorized to edit Bala Arts.', true);
      return;
    }
    setStatus(status, 'Welcome back.');
  } catch (error) {
    console.error('Admin sign-in failed:', error);
    setStatus(status, error.code === 'auth/invalid-credential' ? 'Email or password is incorrect.' : 'Sign-in failed. Check Firebase setup and try again.', true);
  }
});

$('#content-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const skills = $('#skills-input').value.split(',').map((skill) => skill.trim()).filter(Boolean).slice(0, 20);
  try {
    await setDoc(doc(db, 'site', 'content'), { bio: $('#bio-input').value.trim(), skills }, { merge: true });
    setStatus($('#editor-status'), 'Changes saved.');
    toast('Portfolio updated.');
  } catch (error) {
    console.error('Could not save portfolio content:', error);
    setStatus($('#editor-status'), 'Could not save changes. Check Firestore rules.', true);
  }
});

async function uploadImage(file, path) {
  if (!file || !file.type.startsWith('image/')) throw new Error('Choose a valid image file.');
  if (file.size > 10 * 1024 * 1024) throw new Error('Images must be smaller than 10 MB.');
  await uploadBytes(ref(storage, path), file, { contentType: file.type });
  return getDownloadURL(ref(storage, path));
}

$('#upload-art').addEventListener('click', async () => {
  const button = $('#upload-art');
  const file = $('#art-file').files[0];
  const title = $('#art-title').value.trim();
  if (!title) return setStatus($('#editor-status'), 'Add a title for this artwork.', true);
  if (!file) return setStatus($('#editor-status'), 'Choose an image to upload.', true);
  button.disabled = true;
  setStatus($('#editor-status'), 'Uploading artwork…');
  const id = crypto.randomUUID();
  const storagePath = `artworks/${id}`;
  try {
    const url = await uploadImage(file, storagePath);
    await setDoc(doc(db, 'artworks', id), { title, url, storagePath, category: 'Original artwork', createdAt: serverTimestamp() });
    $('#art-title').value = '';
    $('#art-file').value = '';
    setStatus($('#editor-status'), 'Artwork added to your gallery.');
  } catch (error) {
    console.error('Artwork upload failed:', error);
    setStatus($('#editor-status'), error.message || 'Upload failed. Check Storage and Firestore rules.', true);
  } finally {
    button.disabled = false;
  }
});

$('#upload-profile').addEventListener('click', async () => {
  const button = $('#upload-profile');
  const file = $('#profile-file').files[0];
  if (!file) return setStatus($('#editor-status'), 'Choose a portrait image first.', true);
  button.disabled = true;
  setStatus($('#editor-status'), 'Updating portrait…');
  try {
    const url = await uploadImage(file, 'site/profile');
    const portrait = $('.portrait-placeholder');
    portrait.style.background = `center / cover no-repeat url("${url}")`;
    portrait.querySelector('.portrait-initials')?.remove();
    portrait.querySelector('.portrait-caption')?.remove();
    $('#profile-file').value = '';
    setStatus($('#editor-status'), 'Profile image updated.');
  } catch (error) {
    console.error('Profile image upload failed:', error);
    setStatus($('#editor-status'), error.message || 'Upload failed. Check Storage rules.', true);
  } finally {
    button.disabled = false;
  }
});

$('#sign-out').addEventListener('click', async () => {
  try {
    await signOut(auth);
    setStatus($('#login-status'), 'You have signed out.');
  } catch (error) {
    console.error('Sign-out failed:', error);
    setStatus($('#editor-status'), 'Could not sign out. Please try again.', true);
  }
});
