const loads = (url) =>
  new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    image.src = url;
  });

// The photographs whose image can be loaded.
export async function photosWithImages(photos) {
  const found = await Promise.all(photos.map((photo) => loads(photo.image)));
  return photos.filter((_, i) => found[i]);
}
