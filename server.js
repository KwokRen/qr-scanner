const express = require('express');
const puppeteer = require('puppeteer');
const cors = require('cors');

const app = express();
// Use the PORT from environment variables, or 3000 for local development
const port = process.env.PORT || 3000;

// --- Middleware ---
// Enable CORS for all origins
app.use(cors());
// Enable the express server to parse JSON bodies in requests
app.use(express.json());

// --- Static Login Configuration ---
const loginDetails = {
    usernameSelector: '#id_username',
    username: 'kwokben.ren@braze.com',
    passwordSelector: '#id_password',
    password: 'YellowSunshines23',
    loginButtonSelector: '.btn.waves-effect.waves-light',
    loginButtonIndex: 2 
};

// --- API Endpoint ---
// This endpoint now accepts POST requests
app.post('/scrape', async (req, res) => {
    // Get the dynamic URL and selector from the request body
    const { url, selector } = req.body;

    // Validate that the required data was sent
    if (!url || !selector) {
        return res.status(400).json({ error: 'Request body must contain both a "url" and a "selector"' });
    }

    console.log('\n--- New Scraping Request Received ---');
    console.log(`[INFO] Target URL: ${url}`);
    console.log(`[INFO] Target Selector: ${selector}`);
    
    let browser;
    try {
        console.log('[INFO] Launching Puppeteer browser...');
        const browser = await puppeteer.launch({
        'args' : [
            '--no-sandbox',
            '--disable-setuid-sandbox'
        ]
        })
        const page = await browser.newPage();

        console.log(`[INFO] Navigating to login page: ${url}`);
        await page.goto(url, { waitUntil: 'networkidle2' });

        // --- Login Process ---
        console.log(`[INFO] Typing username...`);
        await page.waitForSelector(loginDetails.usernameSelector);
        await page.type(loginDetails.usernameSelector, loginDetails.username);

        console.log(`[INFO] Typing password...`);
        await page.waitForSelector(loginDetails.passwordSelector);
        await page.type(loginDetails.passwordSelector, loginDetails.password);
        
        console.log(`[INFO] Clicking the login button...`);
        const loginButtons = await page.$$(loginDetails.loginButtonSelector);
        if (loginButtons.length > loginDetails.loginButtonIndex) {
            await Promise.all([
                page.waitForNavigation({ waitUntil: 'networkidle2' }),
                loginButtons[loginDetails.loginButtonIndex].click(),
            ]);
            console.log('[SUCCESS] Login successful.');
        } else {
            throw new Error(`Could not find login button with selector "${loginDetails.loginButtonSelector}"`);
        }

        // --- Extracting Content ---
        console.log(`[INFO] Waiting for target element: "${selector}"`);
        await page.waitForSelector(selector);
        const content = await page.$eval(selector, el => el.textContent.trim());
        
        console.log('✅ --- SCRAPING COMPLETE --- ✅');
        res.status(200).json({ scrapedText: content });

    } catch (error) {
        console.error('\n[CRITICAL ERROR] An error occurred:', error.message);
        res.status(500).json({ error: error.message });
    } finally {
        if (browser) {
            await browser.close();
            console.log('\n[INFO] Browser closed.');
        }
    }
});

// Start the server
app.listen(port, () => {
    console.log(`Server listening at http://localhost:${port}`);
});