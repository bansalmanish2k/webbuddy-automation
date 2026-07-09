const { Builder, By, Key, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const express = require('express');
const path = require('path');

const app = express();
const PORT = 8060;

// 1. Configure Chrome to bypass security, auto-allow mic, and start fullscreen
let options = new chrome.Options();
options.addArguments("--use-fake-ui-for-media-stream"); // Automatically clicks "Allow" on mic/camera prompts
options.addArguments("--start-fullscreen");             // Starts directly in F11 mode
options.addArguments("--disable-web-security");         // Disables X-Frame-Options (Replaces the need for the extension)

// Initialize Selenium WebDriver instance globally
let browser = new Builder()
    .forBrowser('chrome')
    .setChromeOptions(options)
    .build();

// Middleware setup
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend assets from the 'public' folder
app.use("/", express.static(path.join(__dirname, 'public')));

// --- Express API Routes ---

app.post('/comment', function(req, res) {
    console.log("Comment Route Triggered:", req.body);
    openwebsite(req.body.name);
    res.json({ success: true });
});

app.post('/play', function(req, res) {
    console.log("Play Route Triggered:", req.body);
    playsong(req.body.platform, req.body.song);
    res.json({ success: true });
});

app.post('/sendto', function(req, res) {
    console.log("SendTo Route Triggered:", req.body);
    sendmeassageto(req.body.username);
    res.json({ success: true });
});

app.post('/send', function(req, res) {
    console.log("Send Route Triggered:", req.body);
    sendmessage(req.body.msg);
    res.json({ success: true });
});

// --- Automation Functions ---

async function playsong(platform, song) {
    try {
        if (platform === "youtube") {
            console.log(`Executing YouTube Search for: ${song}`);
            
            // 1. Open a new tab to keep the WebBuddy voice dashboard alive in the background
            await browser.switchTo().newWindow('tab');
            
            // 2. Navigate directly to the search results (Faster & more reliable than clicking a search bar)
            let searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(song)}`;
            await browser.get(searchUrl);
            
            // 3. Wait for the first video title to render and click it
            // Using a modern, stable YouTube CSS selector
            let firstVideo = await browser.wait(until.elementLocated(By.css("ytd-video-renderer a#video-title")), 10000);
            await firstVideo.click();
            
            // Optional: You could switch the focus back to the Jarvis dashboard here if you wanted to!
        }
        
        if (platform === "saavn") {
            await browser.switchTo().newWindow('tab');
            await browser.get(`https://www.jiosaavn.com/search/${encodeURIComponent(song)}`);
            
            let firstResult = await browser.wait(until.elementLocated(By.css(".art img")), 10000);
            await firstResult.click();
        }
    } catch (err) {
        console.error("Error executing play-song automation:", err.message);
    }
}

async function openwebsite(name) {
    try {
        console.log(`Googling: ${name}`);
        await browser.switchTo().newWindow('tab');
        
        // Navigate directly to a Google search
        await browser.get(`https://www.google.com/search?q=${encodeURIComponent(name)}`);
        
        // Find the first organic search result link and click it
        let firstResult = await browser.wait(until.elementLocated(By.css(".LC20lb")), 5000);
        await firstResult.click();
        
    } catch (err) {
        console.error("Error executing website automation:", err.message);
    }
}

async function sendmeassageto(username) {
    try {
        // WhatsApp Web requires a fresh tab to load its QR code / session
        await browser.switchTo().newWindow('tab');
        await browser.get('https://web.whatsapp.com/');
        
        // Wait for the user search bar to appear (meaning the user is logged in)
        let searchBar = await browser.wait(until.elementLocated(By.css("div[title='Search input textbox']")), 15000);
        await searchBar.click();
        await searchBar.sendKeys(username + Key.ENTER);
    } catch (err) {
        console.error("Error executing send-to automation:", err.message);
    }
}

async function sendmessage(msg) {
    try {
        // Assuming we are already on the WhatsApp tab and a chat is open
        let messageBox = await browser.wait(until.elementLocated(By.css("div[title='Type a message']")), 5000);
        await messageBox.sendKeys(msg + Key.ENTER);
    } catch (err) {
        console.error("Error executing send-message automation:", err.message);
    }
}

// --- App Entrypoint ---

async function main() {
    try {
        // Connect directly to our local Express app without navigating the extension store
        await browser.get(`http://localhost:${PORT}`);
        await browser.wait(until.elementLocated(By.css("#jarvis")), 5000);
        
        // Emulate the initial click to activate audio context
        let jarvisBtn = await browser.findElement(By.css("#jarvis"));
        await jarvisBtn.click();
        
        let frames = await browser.findElements(By.css("iframe"));
        if (frames.length > 0) {
            await browser.switchTo().frame(frames[0]);
        }
    } catch (err) {
        console.error("Initialization failed:", err.message);
    }
}

// Start Server and Launch Browser
app.listen(PORT, () => {
    console.log(`WebBuddy Server running on http://localhost:${PORT}`);
    main();
});