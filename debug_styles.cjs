const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:3001');
  
  const hasPy32 = await page.evaluate(() => {
    let found = false;
    for (const sheet of document.styleSheets) {
      try {
        for (const rule of sheet.cssRules) {
          if (rule.cssText.includes('.py-32')) {
            found = true;
          }
          if (rule.cssRules) {
            for (const subRule of rule.cssRules) {
              if (subRule.cssText.includes('.py-32')) {
                found = true;
              }
            }
          }
        }
      } catch (e) {}
    }
    return found;
  });
  
  console.log("hasPy32:", hasPy32);
  await browser.close();
})();
