const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 1024 });
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle2' });
  // Wait a bit for animations
  await new Promise(r => setTimeout(r, 2000));
  await page.screenshot({ path: 'screenshot1.png', fullPage: true });
  await browser.close();
})();
