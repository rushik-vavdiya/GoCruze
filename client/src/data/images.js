// Free Unsplash photos. Swap any URL (or use your own files in /public).
const u = (id, w = 900) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;

// Hero photo in several widths (up to 4K) so every screen downloads a sharp, right-sized file.
const heroId = "1493238792000-8113da705763";
const heroUrl = (w) => `https://images.unsplash.com/photo-${heroId}?auto=format&fit=crop&w=${w}&q=80`;
export const heroImage = heroUrl(1920);
export const heroSrcSet = [640, 1024, 1536, 1920, 2560, 3840].map((w) => `${heroUrl(w)} ${w}w`).join(", ");
// Background photo for the Browse cars banner
const browseId = "1494976388531-d1058494cdd8";
const browseUrl = (w) => `https://images.unsplash.com/photo-${browseId}?auto=format&fit=crop&w=${w}&q=75`;
export const browseImage = browseUrl(1600);
export const browseSrcSet = [800, 1200, 1600, 2400].map((w) => `${browseUrl(w)} ${w}w`).join(", ");
export const ctaImage = u("1568605117036-5fe5e7bab0b7", 1600);
export const aboutImage = u("1581540222194-0def2dda95b8", 1200); // "Why us" section
export const selfDriveImage = u("1449965408869-eaa3f722e40d", 1100);
export const withDriverImage = u("1558222209-134191edfe0d", 1400);
export const stepImages = {
  choose: u("1542362567-b07e54358753", 1000),
  book: u("1554224155-6726b3ff858f", 1000),
  go: u("1485463611174-f302f6a5c1c9", 1000),
};

// "Match the car to the trip" cards

export const carImage = u;

// Destination photos for the home page "Where to next" section
export const destinationImages = {
  coast: u("1507525428034-b723cf961d3e", 1000),
  mountains: u("1464822759023-fed622ff2c3b", 1000),
  heritage: u("1524492412937-b28074a5d7da", 1000),
  highway: u("1469854523086-cc02fe5d8800", 1000),
  lake: u("1476514525535-07fb3b4ae5f1", 1000),
};

// Category photos by slug/name (used when a category has no image saved in the database)
export const categoryImages = {
  hatchback: u("1549317661-bd32c8ce0db2", 1000),
  sedan: u("1555215695-3004980ad54e", 1000),
  suv: u("1519641471654-76ce0107ad1b", 1000),
  muv: u("1533473359331-0135ef1b58bf", 1000),
  electric: u("1560958089-b8a1929cea89", 1000),
  luxury: u("1503376780353-7e6692767b70", 1000),
};

// Every photo on the site is used in one place only. Keep it that way when adding new ones.
export const pageImages = {
  aboutHero: u("1502161254066-6c74afbf07aa", 2000),
  aboutStory: u("1606664515524-ed2f786a0bd6", 1000),
  aboutStoryDetail: u("1517026575980-3e1e2dedeab4", 800),
  locations: u("1465447142348-e9952c393450", 1600),
  faq: u("1603584173870-7f23fdae1b7a", 2000),
  contact: u("1568844293986-8d0400bd4745", 2000),
  documents: u("1606016159991-dfe4f2746ad5", 2000),
  driverApply: u("1449965408869-eaa3f722e40d", 2000),
};
