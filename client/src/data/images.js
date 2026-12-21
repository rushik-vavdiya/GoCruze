// Free Unsplash photos. Swap any URL (or use your own files in /public).
const u = (id, w = 900) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;

export const heroImage = u("1568605117036-5fe5e7bab0b7", 1600).replace("q=75", "q=70");
export const ctaImage = u("1580273916550-e323be2ae537", 1600);
export const aboutImage = u("1485291571150-772bcfc10da5", 1000);
export const carImage = u;
