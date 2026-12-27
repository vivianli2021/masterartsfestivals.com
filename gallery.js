// Shared by the Home, Programs, and Photos pages. Loads photos from Supabase.
// A photo's folder decides where it shows. The Admin Login page sets the folder on upload.
const PHOTO_FOLDERS = {
  team: 'home-team/',      // Home page, next to the team description
  diagrams: 'diagrams/',   // Home page, "Our Rocket" (kept out of the gallery)
  outreach: 'outreach/',   // Programs page
};

const isDiagram = photo => photo.path.startsWith(PHOTO_FOLDERS.diagrams);
const isOutreach = photo => photo.path.startsWith(PHOTO_FOLDERS.outreach);
// Gallery photos captioned "Team Photo..." count as team photos too.
const isTeamPhoto = photo => photo.path.startsWith(PHOTO_FOLDERS.team) ||
  (!photo.path.includes('/') && /^team photo/i.test(photo.caption || ''));

// Newest first: by date taken, or by upload date when no date was given.
async function fetchPhotos() {
  if (!db) return [];
  const { data: photos, error } = await db
    .from('photos')
    .select('id, path, caption, taken_on, created_at');
  if (error) { console.error('Could not load photos:', error); return []; }

  const sortDate = photo => photo.taken_on || photo.created_at.slice(0, 10);
  return photos.sort((a, b) =>
    sortDate(b).localeCompare(sortDate(a)) ||
    b.created_at.localeCompare(a.created_at) ||
    b.id - a.id);
}

/* ---------- Full-screen viewer ---------- */

const lightbox = document.createElement('div');
lightbox.className = 'lightbox';
lightbox.setAttribute('role', 'dialog');
lightbox.setAttribute('aria-modal', 'true');
lightbox.setAttribute('aria-label', 'Photo viewer');
lightbox.append(document.createElement('img'), document.createElement('p'));
document.body.appendChild(lightbox);

function openLightbox(photo, alt) {
  const img = lightbox.querySelector('img');
  img.src = photoUrl(photo.path);
  img.alt = photo.caption || alt;
  lightbox.querySelector('p').textContent =
    [photo.caption, formatDate(photo.taken_on)].filter(Boolean).join(' \u00b7 ');
  lightbox.classList.add('open');
}

lightbox.addEventListener('click', () => lightbox.classList.remove('open'));
document.addEventListener('keydown', e => { if (e.key === 'Escape') lightbox.classList.remove('open'); });

/* ---------- Photo cards ---------- */

// Fills a grid with photo cards and hides its "coming soon" message. Does nothing if empty.
function showPhotoGrid(grid, emptyMessage, photos, alt) {
  if (!photos.length) return;
  emptyMessage.hidden = true;

  photos.forEach(photo => {
    const date = formatDate(photo.taken_on);
    const item = document.createElement('figure');
    item.className = 'gallery-item';
    item.tabIndex = 0;

    const img = document.createElement('img');
    img.src = photoUrl(photo.path);
    img.alt = photo.caption || alt;
    img.loading = 'lazy';
    item.appendChild(img);

    if (photo.caption || date) {
      const caption = document.createElement('figcaption');
      caption.textContent = photo.caption || '';
      if (date) {
        const small = document.createElement('small');
        small.textContent = date;
        caption.appendChild(small);
      }
      item.appendChild(caption);
    }

    const open = () => openLightbox(photo, alt);
    item.addEventListener('click', open);
    item.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
    grid.appendChild(item);
  });
}
