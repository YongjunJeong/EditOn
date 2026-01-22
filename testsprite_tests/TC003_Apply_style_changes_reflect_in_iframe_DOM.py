import asyncio
from playwright import async_api
from playwright.async_api import expect

async def run_test():
    pw = None
    browser = None
    context = None
    
    try:
        # Start a Playwright session in asynchronous mode
        pw = await async_api.async_playwright().start()
        
        # Launch a Chromium browser in headless mode with custom arguments
        browser = await pw.chromium.launch(
            headless=True,
            args=[
                "--window-size=1280,720",         # Set the browser window size
                "--disable-dev-shm-usage",        # Avoid using /dev/shm which can cause issues in containers
                "--ipc=host",                     # Use host-level IPC for better stability
                "--single-process"                # Run the browser in a single process mode
            ],
        )
        
        # Create a new browser context (like an incognito window)
        context = await browser.new_context()
        context.set_default_timeout(5000)
        
        # Open a new page in the browser context
        page = await context.new_page()
        
        # Navigate to your target URL and wait until the network request is committed
        await page.goto("http://localhost:3000", wait_until="commit", timeout=10000)
        
        # Wait for the main page to reach DOMContentLoaded state (optional for stability)
        try:
            await page.wait_for_load_state("domcontentloaded", timeout=3000)
        except async_api.Error:
            pass
        
        # Iterate through all iframes and wait for them to load as well
        for frame in page.frames:
            try:
                await frame.wait_for_load_state("domcontentloaded", timeout=3000)
            except async_api.Error:
                pass
        
        # Interact with the page elements to simulate user flow
        # -> Select an element inside the iframe to start editing.
        frame = context.pages[-1]
        # Click on the iframe or preview area to select an element inside the iframe.
        elem = frame.locator('xpath=html/body/div[2]/header/div/div/div').nth(0)
        await page.wait_for_timeout(3000); await elem.click(timeout=5000)
        

        # -> Click the 'Load Mock Site' button to load a sample site inside the iframe for element selection.
        frame = context.pages[-1]
        # Click the 'Load Mock Site' button to load a sample site inside the iframe for element selection.
        elem = frame.locator('xpath=html/body/div[2]/main/div/div/div/div[3]/button').nth(0)
        await page.wait_for_timeout(3000); await elem.click(timeout=5000)
        

        # -> Select an element inside the iframe to start editing styles.
        frame = context.pages[-1].frame_locator('html > body > div:nth-of-type(2) > main > div > div > iframe[src="/api/proxy?url=http%3A%2F%2Flocalhost%3A3000%2Ftarget.html&t=1769055911260"]')
        # Click the 'Shop Now' button inside the iframe to select it for editing.
        elem = frame.locator('xpath=html/body/div/header/button').nth(0)
        await page.wait_for_timeout(3000); await elem.click(timeout=5000)
        

        # -> Change the font size style in the sidebar to a new px value and verify APPLY_STYLE message and DOM update.
        frame = context.pages[-1]
        # Change the font size input in the sidebar to 20px.
        elem = frame.locator('xpath=html/body/div[2]/nav/div/div[3]/div/div[2]/div/input').nth(0)
        await page.wait_for_timeout(3000); await elem.fill('20px')
        

        # -> Change another style property (e.g., background color) in the sidebar and check for APPLY_STYLE message and DOM update.
        frame = context.pages[-1]
        # Change the color input in the sidebar to red (#ff0000).
        elem = frame.locator('xpath=html/body/div[2]/nav/div/div[3]/div/div/div/input').nth(0)
        await page.wait_for_timeout(3000); await elem.fill('#ff0000')
        

        # --> Assertions to verify final state
        frame = context.pages[-1]
        try:
            await expect(frame.locator('text=Style applied successfully').first).to_be_visible(timeout=1000)
        except AssertionError:
            raise AssertionError("Test case failed: The test plan execution failed to confirm that styles applied via the sidebar are sent via APPLY_STYLE messages to the AgentScript and reflect correctly in the DOM elements inside the iframe.")
        await asyncio.sleep(5)
    
    finally:
        if context:
            await context.close()
        if browser:
            await browser.close()
        if pw:
            await pw.stop()
            
asyncio.run(run_test())
    