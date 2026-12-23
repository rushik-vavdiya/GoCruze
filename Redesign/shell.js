/* The header and footer of every page. Change a link here and it changes everywhere. */
const Shell = {
  header() {
    const kinds = [['suv', 'toyota-fortuner', 'SUV', 7], ['luxury', 'land-rover-range-rover-velar', 'Luxury', 5], ['sedan', 'honda-city', 'Sedan', 3], ['hatchback', 'maruti-suzuki-swift', 'Hatchback', 3], ['muv', 'toyota-innova-crysta', 'MUV', 3], ['electric', 'mg-zs-ev', 'Electric', 1], ['traveller', 'force-traveller-17-seater', 'Traveller', 3]];
    const links = [['locations', 'Locations'], ['convoy', 'Convoy'], ['helicopter', 'Helicopter'], ['drive', 'Drive with us'], ['about', 'About'], ['contact', 'Contact']];
    const here = location.pathname.split('/').pop().replace('.html', '');
    return `<a class="skip" href="#main">Skip to content</a>
<header class="top" id="top"><div class="bar">
  <a class="logo" href="index.html" aria-label="GoCruze home"><span>G</span><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" stroke-width="6"/><g stroke="currentColor" stroke-width="2.4"><path d="M20 5v30M5 20h30M9.4 9.4l21.2 21.2M30.6 9.4 9.4 30.6"/></g><circle cx="20" cy="20" r="3.6" fill="currentColor"/></svg><span>Cruze</span></a>
  <nav class="nav" id="nav" aria-label="Main">
    <div class="has-menu">
      <button type="button" class="menu-btn" aria-expanded="false" aria-controls="carMenu">Cars <svg viewBox="0 0 12 8" width="12" aria-hidden="true"><path d="m1 1 5 5 5-5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg></button>
      <div class="car-menu" id="carMenu">${kinds.map(([k, img, n, c]) => `<a href="cars.html?category=${k}"><img src="assets/fleet/${img}.webp" alt="" loading="lazy" width="900" height="600"><b>${n}</b><span>${c} ${c === 1 ? 'car' : 'cars'}</span></a>`).join('')}<a class="all" href="cars.html"><b>All 25 cars</b></a></div>
    </div>
    ${links.map(([f, n]) => `<a href="${f}.html"${f === here ? ' aria-current="page"' : ''}>${n}</a>`).join('')}
    <a class="only-small" data-auth href="login.html">Sign in</a>
  </nav>
  <a class="signin" data-auth href="login.html">Sign in</a>
  <a class="btn" href="cars.html">Book a car</a>
  <button class="burger" aria-expanded="false" aria-controls="nav" aria-label="Menu"><i></i><i></i></button>
</div></header>`;
  },
  footer() {
    return `<footer class="foot" id="foot">
  <div class="wrap foot-in">
    <div class="foot-lead"><p>Where to next?</p><a class="btn big" href="cars.html">Book a car</a></div>
    <nav aria-label="Rent"><b>Rent</b><a href="cars.html?drive=self">Self drive</a><a href="cars.html?drive=driver">With a driver</a><a href="convoy.html">Wedding convoy</a><a href="helicopter.html">Helicopter</a></nav>
    <nav aria-label="Company"><b>GoCruze</b><a href="about.html">About</a><a href="locations.html">Locations</a><a href="drive.html">Drive with us</a><a href="faq.html">FAQ</a></nav>
    <div class="foot-talk"><b>Talk to us</b><a href="tel:+918000000000">+91 80000 00000</a><a href="mailto:support@example.com">support@example.com</a><span>12 MG Road, Bengaluru,<br>Karnataka 560001</span><span>Open daily, 7 am to 10 pm</span></div>
  </div>
  <div class="mark" aria-hidden="true"><span>G</span><img id="markWheel" src="assets/cars/fortuner-w0.webp" alt=""><span>Cruze</span></div>
  <div class="foot-road" id="footRoad" aria-hidden="true"><div class="kerb"></div><div class="road"><div class="lane"></div></div></div>
  <div class="foot-end"><div class="wrap"><span>© <span id="yr">2026</span> GoCruze. All rights reserved.</span><a href="#top">Back to top</a></div></div>
</footer>`;
  }
};
