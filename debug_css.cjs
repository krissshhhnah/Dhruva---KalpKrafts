const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 1024 });
  await page.goto('http://localhost:3001');
  
  const css = await page.evaluate(() => {
    const section = document.querySelector('section:last-of-type');
    const container = section.querySelector('div');
    const computedSection = window.getComputedStyle(section);
    const computedContainer = window.getComputedStyle(container);
    return {
      section: {
        paddingTop: computedSection.paddingTop,
        paddingBottom: computedSection.paddingBottom,
        position: computedSection.position,
        display: computedSection.display
      },
      container: {
        maxWidth: computedContainer.maxWidth,
        margin: computedContainer.margin,
        textAlign: computedContainer.textAlign,
        display: computedContainer.display
      }
    };
  });
  
  console.log(JSON.stringify(css, null, 2));
  await browser.close();
})();
