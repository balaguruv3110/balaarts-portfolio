# Bala Arts

A responsive black-and-neon-blue portfolio for Balaguru, built with HTML, CSS, and JavaScript. Public visitors can browse the portfolio; only the configured Firebase admin can change the bio and skills or upload artwork and a profile image.

## Firebase setup (required for sign-in and uploads)

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com/) and add a Web app.
2. In **Authentication → Sign-in method**, enable **Email/Password**. In **Users**, create the admin account yourself; there is no public sign-up form.
3. Create a **Firestore Database** and enable **Storage** for the project.
4. Copy the web app settings into `firebase-config.js`. Set `ADMIN_EMAIL` to the same email used by the admin account. The Firebase web config is public; do not put service-account keys or passwords in this repository.
5. Replace `YOUR_ADMIN_EMAIL` in both `firestore.rules` and `storage.rules` with that exact admin email, then publish each rules file from the Firebase console. Do not leave the rules in test mode.
6. Add the GitHub Pages URL (for example, `https://balaguruv3110.github.io/balaarts-portfolio/`) under **Authentication → Settings → Authorized domains**.
7. To show a contact link, set `CONTACT_EMAIL` in `firebase-config.js`.

Until Firebase is configured, the portfolio displays its starter content and the admin panel remains disabled. Firestore and Storage rules allow public viewing but restrict every write to the configured admin email. The editor supports a bio, comma-separated skills, artwork uploads, profile image uploads, and artwork deletion. Image uploads are limited to 10 MB.

## Publish with GitHub Pages

In the repository, open **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save. GitHub will publish the static site at `https://balaguruv3110.github.io/balaarts-portfolio/`.
