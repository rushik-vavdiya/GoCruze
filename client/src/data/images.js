// Free Unsplash photos. Swap any URL (or use your own files in /public).
const u = (id, w = 900) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;

// Hero photo in several widths (up to 4K) so every screen downloads a sharp, right-sized file.
const heroId = "1503376780353-7e6692767b70";
const heroUrl = (w) => `https://images.unsplash.com/photo-${heroId}?auto=format&fit=crop&w=${w}&q=80`;
export const heroImage = heroUrl(1920);
export const heroSrcSet = [640, 1024, 1536, 1920, 2560, 3840].map((w) => `${heroUrl(w)} ${w}w`).join(", ");
export const ctaImage = u("1568605117036-5fe5e7bab0b7", 1600);
export const aboutImage = u("1519641471654-76ce0107ad1b", 1200);
export const selfDriveImage = u("1449965408869-eaa3f722e40d", 1100);
export const withDriverImage = u("1555215695-3004980ad54e", 1100);
export const stepImages = {
  choose: u("1485291571150-772bcfc10da5", 900),
  book: u("1512941937669-90a1b58e7e9c", 900),
  go: u("1511632765486-a01980e01a18", 900),
};

// "Match the car to the trip" cards

export const carImage = u;
