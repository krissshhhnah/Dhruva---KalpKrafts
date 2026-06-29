const puppeteer = require('puppeteer');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 1024 });
  await page.goto('http://localhost:3001');
  
  await new Promise(r => setTimeout(r, 2000));
  
  const layoutData = await page.evaluate(() => {
    const transcript = document.getElementById('transcript');
    const cta = transcript.nextElementSibling;
    
    return {
      transcript: transcript ? transcript.getBoundingClientRect() : null,
      cta: cta ? cta.getBoundingClientRect() : null,
      ctaHtml: cta ? cta.outerHTML : null,
      windowWidth: window.innerWidth,
      documentHeight: document.body.scrollHeight
    };
  });
  
  fs.writeFileSync('layout_debug.json', JSON.stringify(layoutData, null, 2));
  await browser.close();
})();
